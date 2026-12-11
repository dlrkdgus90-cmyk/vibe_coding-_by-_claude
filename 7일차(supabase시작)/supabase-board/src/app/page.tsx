import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { getBoard } from "@/lib/board";
import {
  SEARCH_FIELDS,
  buildBoardHref,
  hasBoardFilter,
  parseBoardQuery,
  type BoardQuery,
} from "@/lib/board-query";
import { BoardPagination } from "@/components/board-pagination";
import { BoardSearchForm } from "@/components/board-search-form";
import { WeatherBar } from "@/components/weather-bar";
import styles from "./page.module.css";

export default function Home({ searchParams }: PageProps<"/">) {
  return (
    <main className={styles.main}>
      <h1 className={styles.heading}>바이브코딩 게시판</h1>
      <Suspense fallback={<p className={styles.summary}>날씨 불러오는 중…</p>}>
        <WeatherBar />
      </Suspense>
      <Suspense fallback={<p className={styles.summary}>불러오는 중…</p>}>
        <Board searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

/** 지금 걸려 있는 검색 조건을 글로 풀어 보여 줍니다. (결과가 없을 때 안내용) */
function describeFilter({ q, field, category }: BoardQuery) {
  const parts: string[] = [];
  if (q) {
    const fieldLabel = SEARCH_FIELDS.find((f) => f.value === field)?.label;
    parts.push(`검색어 “${q}” (${fieldLabel})`);
  }
  if (category) parts.push(`카테고리 ${category}`);
  return parts.join(" · ");
}

async function Board({ searchParams }: Pick<PageProps<"/">, "searchParams">) {
  // 빌드할 때가 아니라 사용자가 접속할 때마다 DB를 조회하게 합니다.
  await connection();
  // 검색·필터·정렬·페이지 조건은 모두 주소(?q=…&category=…)에서 읽습니다.
  const query = parseBoardQuery(await searchParams);
  const { total, commentCount, totalPages, page, posts } = await getBoard(query);
  const filtered = hasBoardFilter(query);

  return (
    <>
      <p className={styles.summary}>
        {filtered ? `검색 결과 ${total}개` : `게시물 ${total}개 · 댓글 ${commentCount}개`}
        {totalPages > 1 && ` · ${page}/${totalPages} 페이지`}
      </p>
      {/* 목록에는 제목만 보여 주고, 내용과 댓글은 제목을 눌러 들어간 상세 화면에서 봅니다. */}
      {posts.length === 0 ? (
        <div className={styles.emptyBox}>
          {filtered ? (
            <>
              <p className={styles.emptyTitle}>조건에 맞는 게시물이 없습니다.</p>
              <p className={styles.emptyDetail}>{describeFilter(query)}</p>
              <Link className={styles.resetButton} href="/">
                조건 초기화
              </Link>
            </>
          ) : (
            <p className={styles.emptyTitle}>아직 게시물이 없습니다.</p>
          )}
        </div>
      ) : (
        <ul className={styles.titleList}>
          {posts.map((post) => (
            <li key={post.id}>
              <Link className={styles.titleLink} href={`/posts/${post.id}`}>
                <span>{post.title}</span>
                {post.likeCount > 0 && (
                  <span className={styles.likeCount} aria-label={`좋아요 ${post.likeCount}개`}>
                    {`♥ ${post.likeCount}`}
                  </span>
                )}
              </Link>
            </li>
          ))}
        </ul>
      )}
      {totalPages > 1 && (
        <BoardPagination
          page={page}
          totalPages={totalPages}
          hrefOf={(n) => buildBoardHref({ ...query, page: n })}
        />
      )}
      {/* 검색창은 목록 아래에 둡니다. 주소의 조건이 바뀔 때마다 입력칸이 주소의 값으로 새로 채워지도록 key를 줍니다. ("조건 초기화" 포함) */}
      <BoardSearchForm key={buildBoardHref({ ...query, page: 1 })} query={query} />
    </>
  );
}
