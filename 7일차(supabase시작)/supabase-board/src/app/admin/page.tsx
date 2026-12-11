import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { AdminFilterForm } from "@/components/admin-filter-form";
import { AdminNav } from "@/components/admin-nav";
import { AdminPostActions } from "@/components/admin-post-actions";
import { BoardPagination } from "@/components/board-pagination";
import { getAdminMember, getAdminPosts } from "@/lib/admin";
import { buildAdminHref, parseAdminQuery } from "@/lib/admin-query";
import styles from "./page.module.css";

export const metadata: Metadata = { title: "관리자 | 바이브코딩 게시판" };

const dateFormat = new Intl.DateTimeFormat("ko-KR", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Seoul",
});

export default function AdminPage({ searchParams }: PageProps<"/admin">) {
  return (
    <main className={styles.main}>
      <h1 className={styles.heading}>관리자</h1>
      <AdminNav current="/admin" />
      <Suspense fallback={<p className={styles.summary}>불러오는 중…</p>}>
        <AdminPosts searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function AdminPosts({ searchParams }: Pick<PageProps<"/admin">, "searchParams">) {
  // 접속할 때마다 로그인 상태와 DB를 확인합니다.
  await connection();
  // 관리자가 아니면(비로그인 포함) 메인으로 보냅니다. 화면에서 링크를 숨기는 것과 별개로 서버에서 막습니다.
  if (!(await getAdminMember())) redirect("/");

  const query = parseAdminQuery(await searchParams);
  const { total, totalPages, page, posts } = await getAdminPosts(query);

  return (
    <>
      <p className={styles.summary}>
        {`글 ${total}개`}
        {totalPages > 1 && ` · ${page}/${totalPages} 페이지`}
      </p>
      <AdminFilterForm key={buildAdminHref({ ...query, page: 1 })} query={query} />

      {posts.length === 0 ? (
        <p className={styles.empty}>조건에 맞는 글이 없습니다.</p>
      ) : (
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>번호</th>
                <th>제목</th>
                <th>카테고리</th>
                <th>작성자</th>
                <th>작성일</th>
                <th>상태</th>
                <th>관리</th>
              </tr>
            </thead>
            <tbody>
              {posts.map((post) => (
                <tr key={post.id}>
                  <td>{post.id}</td>
                  <td className={styles.titleCell}>
                    {post.deletedAt ? (
                      // 지워진 글은 상세 화면이 없으므로 링크 없이 보여 줍니다.
                      <span className={styles.deletedTitle}>{post.title}</span>
                    ) : post.hiddenAt ? (
                      // 숨긴 글은 글 주소로도 열리지 않으므로 링크 없이 보여 줍니다.
                      <span className={styles.hiddenTitle}>{post.title}</span>
                    ) : (
                      <Link className={styles.link} href={`/posts/${post.id}`}>
                        {post.title}
                      </Link>
                    )}
                  </td>
                  <td>{post.category}</td>
                  <td>{post.authorNickname}</td>
                  <td>
                    <time dateTime={post.createdAt.toISOString()}>
                      {dateFormat.format(post.createdAt)}
                    </time>
                  </td>
                  <td>
                    {post.deletedAt ? (
                      <span className={`${styles.badge} ${styles.deleted}`} title={dateFormat.format(post.deletedAt)}>
                        삭제됨
                      </span>
                    ) : post.hiddenAt ? (
                      <span className={`${styles.badge} ${styles.hidden}`} title={dateFormat.format(post.hiddenAt)}>
                        숨김
                      </span>
                    ) : (
                      <span className={`${styles.badge} ${styles.active}`}>공개</span>
                    )}
                  </td>
                  <td>
                    {/* 지워진 글은 되돌릴 수 없으므로 버튼이 없습니다. */}
                    {!post.deletedAt && <AdminPostActions postId={post.id} hidden={post.hiddenAt !== null} />}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {totalPages > 1 && (
        <BoardPagination
          page={page}
          totalPages={totalPages}
          hrefOf={(n) => buildAdminHref({ ...query, page: n })}
        />
      )}
    </>
  );
}
