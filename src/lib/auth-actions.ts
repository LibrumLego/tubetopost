"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

function getAuthCallback() {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || !process.env.NEXT_PUBLIC_APP_URL) {
    throw new Error("Missing auth configuration");
  }
  const callback = new URL("/auth/callback", process.env.NEXT_PUBLIC_APP_URL);
  if (!["http:", "https:"].includes(callback.protocol)) throw new Error("Invalid app URL");
  return callback;
}

export async function signInWithGoogle(_state: { error: string | null }): Promise<{ error: string | null }> {
  void _state;
  const failure = { error: "Google 로그인을 시작하지 못했습니다. 잠시 후 다시 시도해 주세요." };
  let destination: URL;
  try {
    const callback = getAuthCallback();
    const project = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL!);
    const supabase = await createClient();
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: callback.toString() },
    });
    if (error || !data.url) return failure;
    destination = new URL(data.url);
    const localHttp = destination.protocol === "http:" && ["localhost", "127.0.0.1", "[::1]"].includes(destination.hostname);
    if (destination.origin !== project.origin || destination.username || destination.password ||
        (destination.protocol !== "https:" && !localHttp)) return failure;
  } catch {
    return failure;
  }
  redirect(destination.toString());
}

export async function sendMagicLink(_state: { error: string | null }, formData: FormData): Promise<{ error: string | null }> {
  const value = formData.get("email");
  const email = typeof value === "string" ? value.trim().toLowerCase() : "";
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { error: "올바른 이메일 주소를 입력해 주세요." };
  }
  try {
    const callback = getAuthCallback();
    const supabase = await createClient();
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: callback.toString(), shouldCreateUser: true },
    });
    if (error) {
      return { error: error.status === 429 ? "너무 많은 요청입니다. 1분 후 다시 시도해 주세요." : "메일 발송에 실패했습니다. 잠시 후 다시 시도해 주세요." };
    }
  } catch {
    return { error: "메일 발송에 실패했습니다. 잠시 후 다시 시도해 주세요." };
  }
  redirect(`/auth/check-email?email=${encodeURIComponent(email)}`);
}

export async function signOut() {
  const supabase = await createClient();
  const { error } = await supabase.auth.signOut();
  if (error) throw new Error("로그아웃하지 못했습니다. 다시 시도해 주세요.");
  redirect("/");
}
