import type { JobStatus } from "@/types/jobs";

export const JOB_STATUS_LABELS: Record<JobStatus, string> = {
  queued: "대기 중",
  transcribing: "자막 추출 중",
  generating: "글 작성 중",
  finalizing: "마무리 중",
  done: "완료",
  failed: "실패",
};

export const JOB_FAILURE_MESSAGES: Record<string, string> = {
  JOB_TIMEOUT: "작업 응답이 없어 중단했습니다. 다시 시도할 수 있습니다.",
  COST_LIMIT: "이 작업의 생성 비용 한도에 도달했습니다.",
  SERVICE_LIMIT: "무료 베타의 전체 처리 한도에 도달했습니다. 나중에 다시 시도해 주세요.",
  SERVICE_BUSY: "다른 변환을 처리 중입니다. 잠시 후 다시 시도해 주세요.",
  SOURCE_TOO_SHORT: "자막 내용이 너무 짧아 근거 있는 글을 만들기 어렵습니다. 다른 영상을 시도해 주세요.",
  DURATION_UNAVAILABLE: "영상 길이를 확인하지 못했습니다. 잠시 후 다시 시도해 주세요.",
  TRANSCRIPT_PROVIDER_LIMITED: "자막 공급자의 요청 속도 또는 사용량 제한에 도달했어요. 잠시 후 다시 시도해 주세요.",
  VIDEO_TOO_LONG: "자막이 20분 구간 또는 처리 가능한 분량을 초과했어요. 더 짧은 영상을 시도해 주세요.",
  NO_TRANSCRIPT: "자막을 가져오지 못했어요. 자막이 있어도 YouTube에서 자동 추출을 제한할 수 있습니다. 다른 영상을 시도해 주세요.",
  GENERATION_FAILED: "AI 생성에 일시적인 문제가 생겼어요. 잠시 후 다시 시도해 주세요.",
  INTERNAL: "일시적인 오류가 발생했어요. 잠시 후 다시 시도해 주세요.",
};

export function getJobFailureMessage(error: { code: string; message: string | null } | null): string | null {
  if (!error) return null;
  return JOB_FAILURE_MESSAGES[error.code] ?? error.message ?? JOB_FAILURE_MESSAGES.INTERNAL;
}

export function isInProgress(status: JobStatus): boolean {
  return status === "queued" || status === "transcribing" || status === "generating" || status === "finalizing";
}

export function formatRelativeTime(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const minute = 60 * 1000;
  const hour = 60 * minute;
  const day = 24 * hour;
  if (diff < minute) return "방금 전";
  if (diff < hour) return `${Math.floor(diff / minute)}분 전`;
  if (diff < day) return `${Math.floor(diff / hour)}시간 전`;
  if (diff < 7 * day) return `${Math.floor(diff / day)}일 전`;
  return new Date(iso).toLocaleDateString("ko-KR", { timeZone: "Asia/Seoul" });
}

export function youtubeThumbnail(videoId: string): string {
  return `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;
}
