import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { CommentForm } from "@/components/comment-form";
import commentStyles from "@/components/comment.module.css";
import { DeleteCommentButton } from "@/components/delete-comment-button";
import { DeletePostButton } from "@/components/delete-post-button";
import { getCurrentMember } from "@/lib/auth";
import { getBoard } from "@/lib/board";
import styles from "./page.module.css";

const dateFormat = new Intl.DateTimeFormat("ko-KR", {
  dateStyle: "long",
  timeStyle: "short",
  timeZone: "Asia/Seoul",
});

export default function Home() {
  return (
    <main className={styles.main}>
      <h1 className={styles.heading}>바이브코딩 게시판</h1>
      <Suspense fallback={<p className={styles.summary}>불러오는 중…</p>}>
        <Board />
      </Suspense>
    </main>
  );
}

async function Board() {
  // 빌드할 때가 아니라 사용자가 접속할 때마다 DB를 조회하게 합니다.
  await connection();
  const [{ memberCount, postCount, commentCount, posts }, member] = await Promise.all([
    getBoard(),
    getCurrentMember(),
  ]);

  return (
    <>
      <p className={styles.summary}>
        {`회원 ${memberCount}명 · 게시물 ${postCount}개 · 댓글 ${commentCount}개`}
      </p>
      <ul className={styles.posts}>
        {posts.map((post) => (
          <li key={post.id}>
            <article className={styles.card}>
              <h2 className={styles.title}>{post.title}</h2>
              <p className={styles.meta}>
                <Author {...post.author} />
                <time dateTime={post.createdAt.toISOString()}>
                  {dateFormat.format(post.createdAt)}
                </time>
              </p>
              <p className={styles.content}>{post.content}</p>
              {/* 본인 글에만 수정·삭제 버튼을 보여 줍니다. (실제 권한 확인은 서버에서 다시 합니다) */}
              {member?.id === post.authorId && (
                <div className={styles.ownerActions}>
                  <Link className={styles.ownerButton} href={`/posts/${post.id}/edit`}>
                    수정
                  </Link>
                  <DeletePostButton postId={post.id} className={styles.ownerButton} />
                </div>
              )}
              <h3 className={styles.commentHeading}>
                {`댓글 ${post.comments.length}개`}
              </h3>
              <ul className={styles.comments}>
                {post.comments.map((comment) => (
                  <li key={comment.id} className={styles.comment}>
                    <Author {...comment.author} />
                    <span>{comment.content}</span>
                    {member?.id === comment.authorId && (
                      <DeleteCommentButton commentId={comment.id} />
                    )}
                  </li>
                ))}
              </ul>
              {member ? (
                <CommentForm postId={post.id} />
              ) : (
                <p className={commentStyles.hint}>
                  <Link href="/login">로그인</Link>하면 댓글을 쓸 수 있어요.
                </p>
              )}
            </article>
          </li>
        ))}
      </ul>
    </>
  );
}

function Author({ nickname, isAdmin }: { nickname: string; isAdmin: boolean }) {
  return (
    <span className={styles.author}>
      {nickname}
      {isAdmin && <span className={styles.badge}>관리자</span>}
    </span>
  );
}
