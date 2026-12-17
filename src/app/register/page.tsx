import { redirect } from "next/navigation";

import { auth } from "@/src/auth";

import AuthForm from "@/src/components/auth/AuthForm";

export default async function RegisterPage() {
  const session = await auth();

  if (session?.user?.id) {
    redirect("/");
  }

  return <AuthForm mode="register" />;
}
