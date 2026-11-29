import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="flex flex-1 items-center justify-center px-4 py-16">
      <div className="max-w-md space-y-4 text-center">
        <p className="text-sm font-medium text-accent-brand">404</p>
        <h1 className="text-2xl font-bold tracking-tight">페이지를 찾을 수 없습니다</h1>
        <p className="break-keep text-sm leading-relaxed text-muted-foreground">
          요청하신 페이지가 삭제되었거나 비공개 상태일 수 있습니다.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
          <Link href="/" className={buttonVariants()}>
            홈으로 이동
          </Link>
          <Link href="/demo" className={buttonVariants({ variant: "outline" })}>
            데모 체험하기
          </Link>
        </div>
      </div>
    </main>
  );
}
