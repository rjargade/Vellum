#!/usr/bin/env node
const crypto = require("crypto");

console.log("\n=======================================================");
console.log(" SpendWise Production Secrets Generator");
console.log("=======================================================\n");

const authSecret = crypto.randomBytes(32).toString("base64");
const tokenEncryptionKey = crypto.randomBytes(32).toString("base64");
const cronSecret = crypto.randomBytes(24).toString("hex");

console.log("# Paste these into your Vercel Project Environment Variables:\n");
console.log(`AUTH_SECRET="${authSecret}"`);
console.log(`TOKEN_ENCRYPTION_KEY="${tokenEncryptionKey}"`);
console.log(`CRON_SECRET="${cronSecret}"`);
console.log(`AUTH_TRUST_HOST="true"`);
console.log("\n=======================================================\n");
