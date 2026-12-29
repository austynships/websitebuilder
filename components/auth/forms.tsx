"use client";

import Link from "next/link";
import { useActionState, useId } from "react";
import { useSearchParams } from "next/navigation";
import { requestPasswordReset, resendConfirmation, signIn, signUp, updatePassword } from "@/lib/auth/actions";
import { initialAuthState } from "@/lib/auth/schema";
import { FormMessage, inputClass, SentPanel, SubmitButton } from "./ui";

const linkClass = "font-semibold text-[#d14f00] hover:underline focus-visible:outline-2 focus-visible:outline-[#FF6301] rounded";

function ResendButton({ email }: { email: string }) {
  const [state, action] = useActionState(resendConfirmation, initialAuthState);
  return (
    <form action={action} className="mt-4">
      <input type="hidden" name="email" value={email} />
      {state.status === "sent" ? (
        <p role="status" className="text-sm font-medium text-emerald-700">{state.message}</p>
      ) : (
        <button type="submit" className={`${linkClass} text-sm`}>
          Send the confirmation email again
        </button>
      )}
      {state.status === "error" && <p role="alert" className="mt-1 text-sm text-red-700">{state.message}</p>}
    </form>
  );
}

export function LoginForm() {
  const [state, action] = useActionState(signIn, initialAuthState);
  const next = useSearchParams().get("next") ?? "";
  const id = useId();
  return (
    <div>
      <h1 className="crd-display text-3xl font-extrabold">Welcome back</h1>
      <p className="mt-2 text-[#011B52]/65">Log in to manage your sites.</p>
      <form action={action} className="mt-8 space-y-5">
        <input type="hidden" name="next" value={next} />
        <div>
          <label htmlFor={`${id}-email`} className="text-sm font-semibold">Email</label>
          <input id={`${id}-email`} name="email" type="email" autoComplete="email" required defaultValue={state.email} aria-describedby={`${id}-msg`} aria-invalid={state.status === "error" || undefined} className={inputClass} />
        </div>
        <div>
          <div className="flex items-center justify-between">
            <label htmlFor={`${id}-password`} className="text-sm font-semibold">Password</label>
            <Link href="/forgot-password" className={`${linkClass} text-sm`}>Forgot password?</Link>
          </div>
          <input id={`${id}-password`} name="password" type="password" autoComplete="current-password" required maxLength={72} aria-describedby={`${id}-msg`} aria-invalid={state.status === "error" || undefined} className={inputClass} />
        </div>
        <FormMessage id={`${id}-msg`} status={state.status} message={state.message} />
        <SubmitButton pendingText="Logging in…">Log in</SubmitButton>
      </form>
      {/* Outside the login form: the resend button is a form of its own. */}
      {state.status === "unconfirmed" && (
        <div role="alert" className="mt-5 rounded-2xl bg-amber-50 p-4 text-sm text-amber-900 ring-1 ring-amber-200">
          {state.message}
          <ResendButton email={state.email ?? ""} />
        </div>
      )}
      <p className="mt-8 text-center text-sm text-[#011B52]/65">
        New to ClickRockets? <Link href="/signup" className={linkClass}>Create an account</Link>
      </p>
    </div>
  );
}

export function SignupForm() {
  const [state, action] = useActionState(signUp, initialAuthState);
  const id = useId();
  if (state.status === "sent") {
    return (
      <SentPanel title="Check your inbox">
        <p>
          We sent a confirmation link to <strong className="text-[#011B52]">{state.email}</strong>. Click it to activate your account.
        </p>
        <ResendButton email={state.email ?? ""} />
      </SentPanel>
    );
  }
  return (
    <div>
      <h1 className="crd-display text-3xl font-extrabold">Create your account</h1>
      <p className="mt-2 text-[#011B52]/65">Start building your business website for free.</p>
      <form action={action} className="mt-8 space-y-5">
        <div>
          <label htmlFor={`${id}-email`} className="text-sm font-semibold">Email</label>
          <input id={`${id}-email`} name="email" type="email" autoComplete="email" required defaultValue={state.email} aria-describedby={`${id}-msg`} className={inputClass} />
        </div>
        <div>
          <label htmlFor={`${id}-password`} className="text-sm font-semibold">Password</label>
          <input id={`${id}-password`} name="password" type="password" autoComplete="new-password" required minLength={8} maxLength={72} aria-describedby={`${id}-hint ${id}-msg`} className={inputClass} />
          <p id={`${id}-hint`} className="mt-1.5 text-xs text-[#011B52]/55">At least 8 characters.</p>
        </div>
        <FormMessage id={`${id}-msg`} status={state.status} message={state.message} />
        <SubmitButton pendingText="Creating account…">Create account</SubmitButton>
      </form>
      <p className="mt-8 text-center text-sm text-[#011B52]/65">
        Already have an account? <Link href="/login" className={linkClass}>Log in</Link>
      </p>
    </div>
  );
}

export function ForgotPasswordForm() {
  const [state, action] = useActionState(requestPasswordReset, initialAuthState);
  const id = useId();
  if (state.status === "sent") {
    return (
      <SentPanel title="Check your inbox">
        <p>{state.message}</p>
        <p className="mt-6">
          <Link href="/login" className={linkClass}>Back to log in</Link>
        </p>
      </SentPanel>
    );
  }
  return (
    <div>
      <h1 className="crd-display text-3xl font-extrabold">Reset your password</h1>
      <p className="mt-2 text-[#011B52]/65">Enter your email and we&apos;ll send you a link to choose a new password.</p>
      <form action={action} className="mt-8 space-y-5">
        <div>
          <label htmlFor={`${id}-email`} className="text-sm font-semibold">Email</label>
          <input id={`${id}-email`} name="email" type="email" autoComplete="email" required defaultValue={state.email} aria-describedby={`${id}-msg`} className={inputClass} />
        </div>
        <FormMessage id={`${id}-msg`} status={state.status} message={state.message} />
        <SubmitButton pendingText="Sending…">Send reset link</SubmitButton>
      </form>
      <p className="mt-8 text-center text-sm text-[#011B52]/65">
        Remembered it? <Link href="/login" className={linkClass}>Log in</Link>
      </p>
    </div>
  );
}

export function ResetPasswordForm() {
  const [state, action] = useActionState(updatePassword, initialAuthState);
  const id = useId();
  return (
    <div>
      <h1 className="crd-display text-3xl font-extrabold">Choose a new password</h1>
      <p className="mt-2 text-[#011B52]/65">You&apos;ll stay logged in after saving it.</p>
      <form action={action} className="mt-8 space-y-5">
        <div>
          <label htmlFor={`${id}-password`} className="text-sm font-semibold">New password</label>
          <input id={`${id}-password`} name="password" type="password" autoComplete="new-password" required minLength={8} maxLength={72} aria-describedby={`${id}-msg`} className={inputClass} />
        </div>
        <div>
          <label htmlFor={`${id}-confirm`} className="text-sm font-semibold">Confirm new password</label>
          <input id={`${id}-confirm`} name="confirm" type="password" autoComplete="new-password" required minLength={8} maxLength={72} aria-describedby={`${id}-msg`} className={inputClass} />
        </div>
        <FormMessage id={`${id}-msg`} status={state.status} message={state.message} />
        {state.message.includes("expired") && (
          <p className="text-sm"><Link href="/forgot-password" className={linkClass}>Request a new link</Link></p>
        )}
        <SubmitButton pendingText="Saving…">Save password</SubmitButton>
      </form>
    </div>
  );
}
