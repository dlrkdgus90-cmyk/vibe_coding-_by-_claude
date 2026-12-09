import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { getBoard } from "@/lib/board";
import { WeatherBar } from "@/components/weather-bar";
import styles from "./page.module.css";

export default function Home() {
  return (
    <main className={styles.main}>
      <h1 className={styles.heading}>바이브코딩 게시판</h1>
      <Suspense fallback={<p className={styles.summary}>날씨 불러오는 중…</p>}>
        <WeatherBar />
      </Suspense>
      <Suspense fallback={<p className={styles.summary}>불러오는 중…</p>}>
        <Board />
      </Suspense>
    </main>
  );
}

async function Board() {
  // 빌드할 때가 아니라 사용자가 접속할 때마다 DB를 조회하게 합니다.
  await connection();
  const { postCount, commentCount, posts } = await getBoard();

  return (
    <>
      <p className={styles.summary}>
        {`게시물 ${postCount}개 · 댓글 ${commentCount}개`}
      </p>
      {/* 목록에는 제목만 보여 주고, 내용과 댓글은 제목을 눌러 들어간 상세 화면에서 봅니다. */}
      <ul className={styles.titleList}>
        {posts.length === 0 && <li className={styles.empty}>아직 게시물이 없습니다.</li>}
        {posts.map((post) => (
          <li key={post.id}>
            <Link className={styles.titleLink} href={`/posts/${post.id}`}>
              {post.title}
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
