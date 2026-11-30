import Link from "next/link";
import { Suspense } from "react";
import { BetaWindow } from "@/components/shared/beta-window";

export const metadata = { title: "이용 안내 | TubeToPost" };

export default function BetaPage() {
  return (
    <main className="mx-auto w-full max-w-2xl space-y-8 px-4 py-14">
      <h1 className="text-3xl font-bold">이용 안내</h1>
      <p className="leading-relaxed text-muted-foreground">TubeToPost는 자막이 있는 유튜브 영상을 읽고 편집할 수 있는 한국어 블로그 초안으로 바꿔주는 무료 서비스입니다. 현재 운영 비용을 안전하게 유지하기 위해 계정별 월 한도와 서비스 전체 일일 한도를 두고 운영합니다.</p>
      <div className="flex flex-wrap items-center gap-4">
        <Link href="/login" className="inline-block font-medium underline underline-offset-4">무료로 변환 시작하기 →</Link>
        <Link href="/demo" className="inline-block text-sm text-muted-foreground underline underline-offset-4 hover:text-foreground">로그인 없이 예시 체험</Link>
      </div>
      <Suspense fallback={null}><BetaWindow /></Suspense>
      <section className="space-y-3 leading-relaxed">
        <h2 className="text-xl font-semibold">변환 기준과 한도</h2>
        <p>자막이 있는 20분 이하 유튜브 영상을 지원합니다. 일반 계정에는 월 완료 횟수 제한이 적용되며, 현재 남은 한도는 로그인 후 앱에서 바로 확인할 수 있습니다. 실패한 변환은 월 완료 횟수에서 차감하지 않습니다.</p>
        <p>서비스 전체 일일 한도에 도달하면 다음 날 오전 9시(한국 시간)에 자동 초기화됩니다. AI가 만든 초안은 사실 정확성을 보장하지 않으므로, 공개 전 원본 자막과 대조해 확인해 주세요.</p>
        <p>변환 결과는 기본 비공개로 저장됩니다. 작성자가 직접 공개를 켜면 누구나 링크로 읽을 수 있고 검색에 노출될 수 있습니다.</p>
      </section>
      <section className="space-y-3 leading-relaxed">
        <h2 className="text-xl font-semibold">설계와 기술 구현</h2>
        <p>비동기 작업 처리, 저장 충돌 방지, 권한과 비용 제어 등 서비스 구현 과정은 별도 안내 페이지에 정리해 두었습니다.</p>
        <Link href="/project" className="inline-block font-medium underline underline-offset-4">설계와 운영 경험 보기 →</Link>
      </section>
      <section className="space-y-3 leading-relaxed">
        <h2 className="text-xl font-semibold">개선을 위한 사용 측정</h2>
        <p>랜딩·로그인·앱·공개 글 화면의 조회와 유입 경로를 날짜별로 합산합니다. 이 측정에는 IP 주소, 방문자 식별자, 전체 방문 주소와 검색어를 저장하지 않으며, 외부 광고·분석 서비스로 전송하지 않습니다. 같은 브라우저 탭에서 같은 날짜의 화면 종류는 한 번만 집계하도록 기기 내 세션 저장소를 사용합니다. 브라우저의 추적 거부 설정(DNT)이 켜져 있으면 이 조회 집계를 보내지 않습니다.</p>
        <p>가입 계정, 변환 작업·완료·실패와 공급자 사용량으로 서비스 품질과 비용을 확인합니다. 조회 집계는 고유 방문자 수가 아닙니다.</p>
      </section>
      <Link href="/" className="inline-block underline underline-offset-4">홈으로</Link>
    </main>
  );
}
