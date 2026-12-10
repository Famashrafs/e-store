import { connectToDatabase, disconnectFromDatabase } from "../db/connect";
import { UserModel } from "../models/userModel";

/**
 * Promotes an existing account to admin. Run it with the email of the account
 * you sign in with:
 *
 *   npm run admin:grant -- you@example.com
 *
 * It never creates an account, so a typo cannot quietly make a new admin.
 */
async function main(): Promise<void> {
  const email = (process.argv[2] ?? "").trim().toLowerCase();

  if (email === "") {
    console.error("Usage: npm run admin:grant -- <email>");
    process.exitCode = 1;
    return;
  }

  await connectToDatabase();

  const user = await UserModel.findOneAndUpdate(
    { email },
    { $set: { role: "admin" } },
    { new: true }
  ).exec();

  if (!user) {
    console.error(`No account uses ${email}. Sign up first, then run this again.`);
    process.exitCode = 1;
  } else {
    console.log(`${user.email} is now an admin`);
  }

  await disconnectFromDatabase();
}

void main();
