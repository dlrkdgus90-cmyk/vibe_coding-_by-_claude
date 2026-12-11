import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import styles from "@/app/page.module.css";
import { Author } from "@/components/author";
import { CommentForm } from "@/components/comment-form";
import { DeleteCommentButton } from "@/components/delete-comment-button";
import { DeletePostButton } from "@/components/delete-post-button";
import { LikeButton } from "@/components/like-button";
import { PostBody } from "@/components/post-body";
import { ReportButton } from "@/components/report-button";
import { getCurrentMember } from "@/lib/auth";
import { getPostLikeState } from "@/lib/likes";
import { getPostDetail, parsePostId } from "@/lib/posts";
import { hasReported } from "@/lib/reports";
import { formatBytes } from "@/lib/upload-rules";

export const metadata: Metadata = { title: "게시물 | 바이브코딩 게시판" };

const dateFormat = new Intl.DateTimeFormat("ko-KR", {
  dateStyle: "long",
  timeStyle: "short",
  timeZone: "Asia/Seoul",
});

export default function PostPage({ params }: PageProps<"/posts/[id]">) {
  return (
    <main className={styles.main}>
      <p>
        <Link className={styles.backLink} href="/">
          ← 목록으로
        </Link>
      </p>
      <Suspense fallback={<p className={styles.summary}>불러오는 중…</p>}>
        <PostSection params={params} />
      </Suspense>
    </main>
  );
}

async function PostSection({ params }: Pick<PageProps<"/posts/[id]">, "params">) {
  const id = parsePostId((await params).id);
  if (!id) notFound();

  // 글은 로그인한 회원만 볼 수 있습니다. 글을 조회하기 전에 먼저 확인해서, 비로그인에게는 글이 있는지조차 알려 주지 않습니다.
  const member = await getCurrentMember();
  if (!member) redirect(`/login?next=/posts/${id}`);

  const [post, like, reported] = await Promise.all([
    getPostDetail(id),
    getPostLikeState(id, member.id),
    hasReported(id, member.id),
  ]);
  if (!post) notFound();

  return (
    <article className={`${styles.card} ${styles.detail}`}>
      <h1 className={styles.detailTitle}>{post.title}</h1>
      <p className={styles.meta}>
        <Author {...post.author} />
        <time dateTime={post.createdAt.toISOString()}>{dateFormat.format(post.createdAt)}</time>
      </p>

      <PostBody content={post.content} />

      {/* 본인 글을 포함해, 로그인한 회원은 누구나 누를 수 있습니다. */}
      <LikeButton postId={post.id} liked={like.liked} count={like.count} />

      {/* 신고는 남의 글에만 할 수 있습니다. 이미 신고한 글이면 "이미 접수된 신고입니다"가 보입니다. (실제 확인은 서버에서 다시 합니다) */}
      {member.id !== post.authorId && <ReportButton postId={post.id} reported={reported} />}

      {post.attachments.length > 0 && (
        <section className={styles.attachments} aria-label="첨부파일">
          <h2 className={styles.commentHeading}>{`📎 첨부파일 ${post.attachments.length}개`}</h2>
          <ul className={styles.attachmentList}>
            {post.attachments.map((file) => (
              <li key={file.id}>
                {/* ?download=1을 붙이면 Blob이 브라우저에서 열지 않고 내려받게 해 줍니다. */}
                <a className={styles.attachmentLink} href={`${file.url}?download=1`} download={file.name}>
                  {file.name}
                </a>
                <span className={styles.attachmentSize}>{formatBytes(file.size)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* 수정은 본인 글에만, 삭제는 본인 글이거나 관리자일 때 버튼을 보여 줍니다. (실제 권한 확인은 서버에서 다시 합니다) */}
      {(member.id === post.authorId || member.isAdmin) && (
        <div className={styles.ownerActions}>
          {member.id === post.authorId && (
            <Link className={styles.ownerButton} href={`/posts/${post.id}/edit`}>
              수정
            </Link>
          )}
          <DeletePostButton postId={post.id} className={styles.ownerButton} />
        </div>
      )}

      <h2 className={styles.commentHeading}>{`댓글 ${post.comments.length}개`}</h2>
      <ul className={styles.comments}>
        {post.comments.map((comment) => (
          <li key={comment.id} className={styles.comment}>
            <Author {...comment.author} />
            <span>{comment.content}</span>
            {/* 댓글 삭제 버튼도 본인 댓글이거나 관리자일 때 보여 줍니다. (실제 권한 확인은 서버에서 다시 합니다) */}
            {(member.id === comment.authorId || member.isAdmin) && (
              <DeleteCommentButton commentId={comment.id} />
            )}
          </li>
        ))}
      </ul>
      <CommentForm postId={post.id} />
    </article>
  );
}
