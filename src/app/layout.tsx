import type { Metadata } from "next";
import "./globals.css";
import "@fontsource-variable/noto-sans-kr";
import { Header } from "@/components/shared/header";
import { Suspense } from "react";
import { BetaTracker } from "@/components/shared/beta-tracker";

export const metadata: Metadata = {
  title: "TubeToPost",
  description: "유튜브 자막을 한국어 블로그 초안으로 바꾸는 풀스택 포트폴리오. 로그인 없이 데모와 기술 사례를 볼 수 있습니다.",
  verification: process.env.GOOGLE_SITE_VERIFICATION ? { google: process.env.GOOGLE_SITE_VERIFICATION } : undefined,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="ko"
      className="h-full antialiased"
    >
      <body className="min-h-full flex flex-col">
        <Header />
        <Suspense fallback={null}><BetaTracker /></Suspense>
        {children}
      </body>
    </html>
  );
}
