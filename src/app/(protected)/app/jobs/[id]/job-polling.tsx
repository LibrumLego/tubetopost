"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button, buttonVariants } from "@/components/ui/button";
import type { JobStatus } from "@/types/jobs";
import { JOB_STATUS_LABELS, getJobFailureMessage, isInProgress, youtubeThumbnail } from "@/lib/jobs/display";

interface JobDetail {
  retry_count?: number;
  id: string;
  status: JobStatus;
  video_id: string;
  video_title: string | null;
  video_thumbnail_url: string | null;
  post_id: string | null;
  created_at: string;
  error: { code: string; message: string | null } | null;
  progress: { step: JobStatus; percent: number | null };
}

const STATUS_MESSAGES: Record<JobStatus, string> = {
  queued: "순서를 기다리고 있어요",
  transcribing: "자막을 추출하는 중이에요",
  generating: "AI가 글을 작성하고 있어요",
  finalizing: "마무리하고 있어요",
  done: "완료되었어요",
  failed: "변환에 실패했어요",
};

export function JobPolling({ initialJob }: { initialJob: JobDetail }) {
  const [job, setJob] = useState(initialJob);
  const router = useRouter();
  const [retrying, setRetrying] = useState(false);
  const [retryError, setRetryError] = useState<string | null>(null);
  async function retry() {
    setRetrying(true); setRetryError(null);
    try {
      const response = await fetch(`/api/jobs/${job.id}/retry`, { method: "POST" });
      const result = await response.json();
      if (!response.ok) { setRetryError(result.error?.message ?? "재시도하지 못했습니다."); return; }
      const refreshed = await fetch(`/api/jobs/${job.id}`, { cache: "no-store" });
      if (!refreshed.ok) throw new Error();
      setJob((await refreshed.json()).job);
    } catch { setRetryError("재시도 결과를 확인하지 못했습니다. 화면을 새로고침해 주세요."); }
    finally { setRetrying(false); }
  }

  useEffect(() => {
    if (!isInProgress(job.status)) {
      if (job.status === "done" && job.post_id) {
        router.replace(`/app/posts/${job.post_id}/edit`);
      }
      return;
    }
    let cancelled = false;
    const interval = setInterval(async () => {
      if (cancelled) return;
      try {
        const res = await fetch(`/api/jobs/${job.id}`, { cache: "no-store" });
        if (cancelled) return;
        if (res.status === 401) {
          cancelled = true;
          clearInterval(interval);
          router.replace("/login");
          return;
        }
        if (res.status === 404) {
          cancelled = true;
          clearInterval(interval);
          router.replace("/app");
          return;
        }
        if (!res.ok) return;
        const data = await res.json();
        setJob(data.job);
      } catch {
        // Transient fetch errors are retried on the next tick.
      }
    }, 2000);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [job.id, job.status, job.post_id, router]);

  const percent = job.progress?.percent ?? (job.status === "failed" ? 100 : 0);
  const thumbnail = job.video_thumbnail_url ?? youtubeThumbnail(job.video_id);
  const failureMessage = getJobFailureMessage(job.error);

  return (
    <div className="mx-auto max-w-2xl space-y-6 p-4 sm:p-8">
      <Link href="/app" className="text-sm text-muted-foreground hover:underline">← 작업 목록으로</Link>

      <div className="overflow-hidden rounded-lg border">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={thumbnail} alt="" className="aspect-video w-full bg-muted object-cover" />
        <div className="p-4 sm:p-6">
          <h1 className="text-lg font-semibold">{job.video_title ?? "영상 정보를 불러오는 중…"}</h1>
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between text-sm">
          <span className="font-medium">{STATUS_MESSAGES[job.status]}</span>
          <span className="text-muted-foreground">{JOB_STATUS_LABELS[job.status]}</span>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-muted">
          <div
            className={`h-full transition-all duration-500 ${job.status === "failed" ? "bg-destructive" : "bg-primary"}`}
            style={{ width: `${percent}%` }}
            aria-hidden
          />
        </div>
        <p aria-live="polite" className="sr-only">{STATUS_MESSAGES[job.status]}</p>
      </div>

      {job.status === "done" && !job.post_id && (
        <div className="rounded-lg border bg-muted/30 p-4 space-y-3">
          <p className="text-sm text-muted-foreground">이 작업으로 만든 글이 삭제되었습니다.</p>
          <Link href="/app" className={buttonVariants({ variant: "outline", size: "sm" })}>
            작업 목록으로
          </Link>
        </div>
      )}

      {job.status === "failed" && (
        <div className="rounded-lg border border-destructive/40 bg-destructive/5 p-4">
          <p className="text-sm text-destructive">{failureMessage}</p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <Button size="sm" onClick={retry} disabled={retrying || (job.retry_count ?? 0) >= 3}>{retrying ? "재시도 요청 중…" : "다시 시도"}</Button>
            <Link href="/app" className={buttonVariants({ variant: "outline", size: "sm" })}>
              작업 목록으로
            </Link>
          </div>
          {retryError && <p role="alert" className="mt-2 text-sm text-destructive">{retryError}</p>}
        </div>
      )}
    </div>
  );
}
