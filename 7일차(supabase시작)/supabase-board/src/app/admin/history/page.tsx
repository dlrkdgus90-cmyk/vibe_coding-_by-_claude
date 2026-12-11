import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import styles from "@/app/admin/page.module.css";
import { AdminNav } from "@/components/admin-nav";
import { BoardPagination } from "@/components/board-pagination";
import { getAdminMember } from "@/lib/admin";
import { parsePageParam, reportReasonLabel } from "@/lib/report-rules";
import { getHideEvents } from "@/lib/reports";

export const metadata: Metadata = { title: "숨김 기록 | 바이브코딩 게시판" };

const dateFormat = new Intl.DateTimeFormat("ko-KR", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Seoul",
});

const hrefOf = (page: number) => (page > 1 ? `/admin/history?page=${page}` : "/admin/history");

export default function AdminHistoryPage({ searchParams }: PageProps<"/admin/history">) {
  return (
    <main className={styles.main}>
      <h1 className={styles.heading}>관리자</h1>
      <AdminNav current="/admin/history" />
      <Suspense fallback={<p className={styles.summary}>불러오는 중…</p>}>
        <HideHistory searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

/** 글을 숨기거나 숨김을 푼 기록입니다. 신고로 숨긴 기록에는 신고 번호와 사유가 함께 보입니다. */
async function HideHistory({ searchParams }: Pick<PageProps<"/admin/history">, "searchParams">) {
  await connection();
  if (!(await getAdminMember())) redirect("/");

  const { total, totalPages, page, events } = await getHideEvents(parsePageParam(await searchParams));

  return (
    <>
      <p className={styles.summary}>
        {`기록 ${total}건`}
        {totalPages > 1 && ` · ${page}/${totalPages} 페이지`}
      </p>

      {events.length === 0 ? (
        <p className={styles.empty}>아직 숨김 기록이 없습니다.</p>
      ) : (
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>일시</th>
                <th>게시물</th>
                <th>조치</th>
                <th>계기</th>
                <th>처리자</th>
              </tr>
            </thead>
            <tbody>
              {events.map((event) => (
                <tr key={event.id}>
                  <td>
                    <time dateTime={event.createdAt.toISOString()}>{dateFormat.format(event.createdAt)}</time>
                  </td>
                  <td className={styles.titleCell}>
                    {event.post.deletedAt ? (
                      <span className={styles.deletedTitle}>{event.post.title}</span>
                    ) : event.post.hiddenAt ? (
                      <span className={styles.hiddenTitle}>{event.post.title}</span>
                    ) : (
                      <Link className={styles.link} href={`/posts/${event.post.id}`}>
                        {event.post.title}
                      </Link>
                    )}
                    <span className={styles.note}>{`글 번호 ${event.post.id}`}</span>
                  </td>
                  <td>
                    {event.action === "hide" ? (
                      <span className={`${styles.badge} ${styles.hidden}`}>숨김</span>
                    ) : (
                      <span className={`${styles.badge} ${styles.active}`}>숨김 해제</span>
                    )}
                  </td>
                  <td className={styles.reasonCell}>
                    {event.report ? (
                      <>
                        <strong>{`신고 #${event.report.id} · ${reportReasonLabel(event.report.reason)}`}</strong>
                        {event.report.detail && <span className={styles.detailText}>{event.report.detail}</span>}
                      </>
                    ) : (
                      <span className={styles.note}>관리자 직접 조치</span>
                    )}
                  </td>
                  <td>{event.adminNickname}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {totalPages > 1 && <BoardPagination page={page} totalPages={totalPages} hrefOf={hrefOf} />}
    </>
  );
}
