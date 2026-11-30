import { createPublicClient } from "@/lib/supabase/public";

export async function BetaWindow() {
  const db = await createPublicClient();
  const { data, error } = await db.rpc("beta_public_status");
  if (error || !data) return <p role="status">서비스 운영 상태를 확인할 수 없습니다. 잠시 후 다시 확인해 주세요.</p>;

  const dailyRuns = Math.floor((data.daily_credits ?? 0) / 2);

  if (data.always_on) {
    const isAvailable = data.open && data.available !== false;
    return (
      <aside className="rounded-lg border bg-muted/30 p-4 text-sm leading-relaxed" aria-label="서비스 운영 상태">
        <p className="font-semibold">
          {!data.open
            ? "신규 변환이 일시 중단되었습니다"
            : isAvailable
              ? "무료 변환 운영 중"
              : "오늘의 무료 변환 한도에 도달했습니다"}
        </p>
        <p>
          {isAvailable
            ? `서비스 전체 하루 약 ${dailyRuns}건까지 무료 변환을 지원하며, 매일 오전 9시(한국 시간)에 초기화됩니다.`
            : "매일 오전 9시(한국 시간)에 일일 한도가 초기화됩니다. 기존 결과 확인과 편집은 계속 이용할 수 있습니다."}
        </p>
      </aside>
    );
  }

  const ends = new Intl.DateTimeFormat("ko-KR", { timeZone: "Asia/Seoul", month: "long", day: "numeric", hour: "numeric", minute: "2-digit", hour12: false }).format(new Date(data.ends_at));
  return (
    <aside className="rounded-lg border bg-muted/30 p-4 text-sm leading-relaxed" aria-label="서비스 운영 일정">
      <p className="font-semibold">{data.open ? "공개 테스트 진행 중" : "공개 테스트 신규 변환이 종료되었습니다"}</p>
      <p>신규 변환 종료: {ends} (한국 시간)</p>
      <p>서비스 전체 하루 약 {dailyRuns}건 · 테스트 전체 약 {Math.floor((data.total_credits ?? 0) / 2)}건 한정입니다. 실패 시 처리 가능한 건수가 줄어들 수 있습니다.</p>
      <p>종료 후에도 로그인해 기존 결과를 확인하고 편집할 수 있습니다.</p>
    </aside>
  );
}
