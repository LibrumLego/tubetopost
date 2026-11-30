"use client";

import { useActionState } from "react";
import { sendMagicLink, signInWithGoogle } from "@/lib/auth-actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function LoginForm() {
  const [google, googleAction, googlePending] = useActionState(signInWithGoogle, { error: null });
  return (
    <div className="space-y-4">
      <form action={googleAction} className="space-y-2">
        <Button type="submit" size="lg" variant="outline" className="w-full bg-white text-gray-900 hover:bg-gray-50 dark:bg-white dark:hover:bg-gray-100" disabled={googlePending}>
          <svg viewBox="0 0 48 48" aria-hidden="true" className="size-5">
            <path fill="#4285F4" d="M43.6 24.5c0-1.4-.1-2.8-.4-4.1H24v7.8h11a9.4 9.4 0 0 1-4.1 6.2v5.1h6.6c3.9-3.6 6.1-8.8 6.1-15z"/>
            <path fill="#34A853" d="M24 44c5.5 0 10.1-1.8 13.5-4.5l-6.6-5.1c-1.8 1.2-4.1 1.9-6.9 1.9-5.3 0-9.8-3.6-11.4-8.4H5.8v5.3A20 20 0 0 0 24 44z"/>
            <path fill="#FBBC05" d="M12.6 27.9a12 12 0 0 1 0-7.8v-5.3H5.8a20 20 0 0 0 0 18.4z"/>
            <path fill="#EA4335" d="M24 11.7c3 0 5.6 1 7.6 3l5.8-5.8A19.2 19.2 0 0 0 24 4 20 20 0 0 0 5.8 14.8l6.8 5.3c1.6-4.8 6.1-8.4 11.4-8.4z"/>
          </svg>
          {googlePending ? "Google로 이동 중…" : "Google로 계속하기"}
        </Button>
        {google.error && <p role="alert" className="text-sm text-destructive">{google.error}</p>}
      </form>
      <div className="flex items-center gap-3 text-xs text-muted-foreground">
        <span className="flex-1 border-t" />또는 이메일로 로그인<span className="flex-1 border-t" />
      </div>
      <EmailLoginForm />
    </div>
  );
}

function EmailLoginForm() {
  const [state, action, pending] = useActionState(sendMagicLink, { error: null });
  return (
    <form action={action} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="email">이메일</Label>
        <Input id="email" name="email" type="email" autoComplete="email" placeholder="you@example.com" required maxLength={254} disabled={pending} aria-invalid={Boolean(state.error)} aria-describedby={state.error ? "login-error" : undefined} />
      </div>
      {state.error && <p id="login-error" role="alert" className="text-sm text-destructive">{state.error}</p>}
      <Button type="submit" variant="secondary" className="w-full" disabled={pending}>{pending ? "메일 보내는 중…" : "로그인 링크 받기"}</Button>
    </form>
  );
}
