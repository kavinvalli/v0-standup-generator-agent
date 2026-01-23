import { redirect } from "next/navigation";

export default function SignUpPage() {
  // With GitHub OAuth, sign-up and sign-in are the same flow
  redirect("/auth/login");
}
