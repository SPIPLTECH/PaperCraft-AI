import { redirect } from "next/navigation";
// Reset is now done with an emailed code on the Forgot password page.
export default function P() { redirect("/forgot-password"); }
