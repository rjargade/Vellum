import NextAuth, { type DefaultSession } from "next-auth";
import Google from "next-auth/providers/google";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users, googleTokens } from "@/db/schema";
import { encryptToken } from "@/lib/crypto";
import { initializeUserDefaults } from "@/db/user-init";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
    } & DefaultSession["user"];
  }
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  trustHost: true,
  providers: [
    Google({
      clientId: process.env.AUTH_GOOGLE_ID,
      clientSecret: process.env.AUTH_GOOGLE_SECRET,
      authorization: {
        params: {
          scope: "openid email profile https://www.googleapis.com/auth/drive.file",
          access_type: "offline",
          prompt: "consent",
          response_type: "code",
        },
      },
    }),
  ],
  session: {
    strategy: "jwt",
    maxAge: 30 * 24 * 60 * 60, // 30 days
  },
  pages: {
    signIn: "/login",
  },
  callbacks: {
    async jwt({ token, account, user }) {
      if (account && user) {
        const googleSub = account.providerAccountId;
        const email = user.email || token.email;

        if (!googleSub || !email) {
          throw new Error("Missing Google sub or email during authentication");
        }

        // Upsert user in database
        let internalUserId: string;

        const [existingUser] = await db
          .select({ id: users.id })
          .from(users)
          .where(eq(users.googleSub, googleSub))
          .limit(1);

        if (existingUser) {
          internalUserId = existingUser.id;
          // Update profile details
          await db
            .update(users)
            .set({
              email,
              name: user.name || undefined,
              image: user.image || undefined,
            })
            .where(eq(users.id, internalUserId));
        } else {
          // Check by email in case of account linking
          const [userByEmail] = await db
            .select({ id: users.id })
            .from(users)
            .where(eq(users.email, email))
            .limit(1);

          if (userByEmail) {
            internalUserId = userByEmail.id;
            await db
              .update(users)
              .set({
                googleSub,
                name: user.name || undefined,
                image: user.image || undefined,
              })
              .where(eq(users.id, internalUserId));
          } else {
            // Insert new user
            const [newUser] = await db
              .insert(users)
              .values({
                googleSub,
                email,
                name: user.name || null,
                image: user.image || null,
              })
              .returning({ id: users.id });
            internalUserId = newUser.id;
          }
        }

        // Save encrypted refresh token if present
        if (account.refresh_token) {
          const encrypted = encryptToken(account.refresh_token);
          await db
            .insert(googleTokens)
            .values({
              userId: internalUserId,
              refreshTokenEnc: encrypted,
              updatedAt: new Date(),
            })
            .onConflictDoUpdate({
              target: googleTokens.userId,
              set: {
                refreshTokenEnc: encrypted,
                updatedAt: new Date(),
              },
            });
        }

        // Initialize user defaults (Cash account + standard categories)
        await initializeUserDefaults(internalUserId);

        token.userId = internalUserId;
      }

      return token;
    },
    async session({ session, token }) {
      if (token?.userId) {
        session.user.id = token.userId as string;
      }
      return session;
    },
  },
});
