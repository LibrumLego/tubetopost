import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import type { JobSummary } from "@/types/jobs";
import { JOB_STATUS_LABELS, formatRelativeTime, getJobFailureMessage, isInProgress, youtubeThumbnail } from "@/lib/jobs/display";

function statusVariant(status: JobSummary["status"]): "default" | "secondary" | "destructive" {
  if (status === "done") return "default";
  if (status === "failed") return "destructive";
  return "secondary";
}

export function JobCard({ job, post = null }: { job: JobSummary; post?: { slug: string; is_public: boolean } | null }) {
  const inProgress = isInProgress(job.status);
  const postDeleted = job.status === "done" && !job.post_id;
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-lg border p-3 sm:flex-nowrap sm:gap-4">
      <Link
        href={job.status === "done" && job.post_id ? `/app/posts/${job.post_id}/edit` : `/app/jobs/${job.id}`}
        className="flex items-center gap-4 flex-1 min-w-0"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={youtubeThumbnail(job.video_id)}
          alt=""
          width={120}
          height={68}
          className="h-[68px] w-[120px] shrink-0 rounded object-cover bg-muted"
          loading="lazy"
        />
        <div className="min-w-0 flex-1">
          <div className="truncate text-sm font-medium">{job.video_title ?? "제목을 불러오는 중…"}</div>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            <Badge variant={postDeleted ? "secondary" : statusVariant(job.status)}>{postDeleted ? "글 삭제됨" : JOB_STATUS_LABELS[job.status]}</Badge>
            {job.status === "done" && job.post_id && post && (
              <Badge variant={post.is_public ? "outline" : "secondary"}>{post.is_public ? "공개 중" : "비공개"}</Badge>
            )}
            <span>{formatRelativeTime(job.created_at)}</span>
          </div>
          {job.error && (
            <div className="mt-1 truncate text-xs text-destructive">{getJobFailureMessage(job.error)}</div>
          )}
        </div>
      </Link>
      <div className="flex shrink-0 items-center gap-2">
        {job.status === "done" && job.post_id && post?.is_public && (
          <Link href={`/post/${post.slug}`} className={buttonVariants({ size: "sm", variant: "ghost" })}>
            공개 글
          </Link>
        )}
        {job.status === "done" && job.post_id && (
          <Link href={`/app/posts/${job.post_id}/edit`} className={buttonVariants({ size: "sm", variant: "outline" })}>
            편집하기
          </Link>
        )}
        {inProgress && (
          <Link href={`/app/jobs/${job.id}`} className={buttonVariants({ size: "sm", variant: "outline" })}>
            진행 상황
          </Link>
        )}
      </div>
    </div>
  );
}
