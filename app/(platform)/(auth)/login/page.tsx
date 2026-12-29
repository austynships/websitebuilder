import type { Metadata } from "next";
import { Suspense } from "react";
import { LoginForm } from "@/components/auth/forms";

export const metadata: Metadata = { title: "Log in" };

export default function LoginPage() {
  // useSearchParams (the ?next= value) needs a Suspense boundary.
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}
