import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { Author } from "@/components/author";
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
  const { memberCount, postCount, commentCount, posts } = await getBoard();

  return (
    <>
      <p className={styles.summary}>
        {`회원 ${memberCount}명 · 게시물 ${postCount}개 · 댓글 ${commentCount}개`}
      </p>
      <ul className={styles.posts}>
        {posts.map((post) => (
          <li key={post.id}>
            <Link className={styles.cardLink} href={`/posts/${post.id}`}>
              <article className={`${styles.card} ${styles.listCard}`}>
                <div className={styles.listBody}>
                  <h2 className={styles.title}>{post.title}</h2>
                  <p className={styles.meta}>
                    <Author {...post.author} />
                    <time dateTime={post.createdAt.toISOString()}>
                      {dateFormat.format(post.createdAt)}
                    </time>
                  </p>
                  {post.excerpt && <p className={styles.excerpt}>{post.excerpt}</p>}
                  <p className={styles.counts}>
                    <span>{`💬 ${post.commentCount}`}</span>
                    {post.attachmentCount > 0 && (
                      <span aria-label={`첨부파일 ${post.attachmentCount}개`}>
                        {`📎 ${post.attachmentCount}`}
                      </span>
                    )}
                  </p>
                </div>
                {post.thumbnail && (
                  // Blob 이미지는 이미 압축된 원본이라 next/image 변환 없이 그대로 보여 줍니다.
                  // eslint-disable-next-line @next/next/no-img-element
                  <img className={styles.thumbnail} src={post.thumbnail} alt="" loading="lazy" />
                )}
              </article>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
