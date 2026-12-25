import "../src/lib/load-env";
import { db } from "../src/db";
import { staff } from "../src/db/schema";
import { hashPassword } from "../src/lib/password";

// Usage: npm run staff:add -- you@sadis.example "a long password"
const [email, pw] = process.argv.slice(2);
if (!email || !pw || pw.length < 12) throw new Error("Usage: npm run staff:add -- email \"password of 12+ characters\"");
const passwordHash = hashPassword(pw);
await db.insert(staff).values({ email: email.toLowerCase(), passwordHash }).onConflictDoUpdate({ target: staff.email, set: { passwordHash } });
console.log("saved", email);
process.exit(0);
