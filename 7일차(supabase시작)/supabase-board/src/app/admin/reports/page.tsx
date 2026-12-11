import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import styles from "@/app/admin/page.module.css";
import { AdminNav } from "@/components/admin-nav";
import { AdminReportActions } from "@/components/admin-report-actions";
import { BoardPagination } from "@/components/board-pagination";
import { getAdminMember } from "@/lib/admin";
import {
  REPORT_FILTERS,
  buildReportHref,
  parseReportQuery,
  reportReasonLabel,
  reportStatusLabel,
} from "@/lib/report-rules";
import { countPendingReports, getAdminReports } from "@/lib/reports";

export const metadata: Metadata = { title: "신고 관리 | 바이브코딩 게시판" };

const dateFormat = new Intl.DateTimeFormat("ko-KR", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Seoul",
});

export default function AdminReportsPage({ searchParams }: PageProps<"/admin/reports">) {
  return (
    <main className={styles.main}>
      <h1 className={styles.heading}>관리자</h1>
      <AdminNav current="/admin/reports" />
      <Suspense fallback={<p className={styles.summary}>불러오는 중…</p>}>
        <AdminReports searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function AdminReports({ searchParams }: Pick<PageProps<"/admin/reports">, "searchParams">) {
  await connection();
  // 관리자가 아니면(비로그인 포함) 메인으로 보냅니다.
  if (!(await getAdminMember())) redirect("/");

  const query = parseReportQuery(await searchParams);
  const [{ total, totalPages, page, reports }, pendingCount] = await Promise.all([
    getAdminReports(query),
    countPendingReports(),
  ]);

  return (
    <>
      <p className={styles.summary}>
        {`처리를 기다리는 신고 ${pendingCount}건`}
        {query.status !== "pending" && ` · 이 조건의 신고 ${total}건`}
        {totalPages > 1 && ` · ${page}/${totalPages} 페이지`}
      </p>

      <nav className={styles.filters} aria-label="신고 상태">
        {REPORT_FILTERS.map((filter) => (
          <Link
            key={filter.value}
            href={buildReportHref({ status: filter.value, page: 1 })}
            className={filter.value === query.status ? `${styles.filter} ${styles.filterOn}` : styles.filter}
            aria-current={filter.value === query.status ? "page" : undefined}
          >
            {filter.label}
          </Link>
        ))}
      </nav>

      {reports.length === 0 ? (
        <p className={styles.empty}>조건에 맞는 신고가 없습니다.</p>
      ) : (
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>번호</th>
                <th>게시물</th>
                <th>사유</th>
                <th>신고자</th>
                <th>신고일</th>
                <th>상태</th>
                <th>관리</th>
              </tr>
            </thead>
            <tbody>
              {reports.map((report) => (
                <tr key={report.id}>
                  <td>{report.id}</td>
                  <td className={styles.titleCell}>
                    {report.post.deletedAt ? (
                      <span className={styles.deletedTitle}>{report.post.title}</span>
                    ) : report.post.hiddenAt ? (
                      <span className={styles.hiddenTitle}>{`${report.post.title} (숨김)`}</span>
                    ) : (
                      <Link className={styles.link} href={`/posts/${report.post.id}`}>
                        {report.post.title}
                      </Link>
                    )}
                    {report.status === "pending" && report.pendingOnPost > 1 && (
                      <span className={styles.note}>{`이 글의 대기 신고 ${report.pendingOnPost}건`}</span>
                    )}
                  </td>
                  <td className={styles.reasonCell}>
                    <strong>{reportReasonLabel(report.reason)}</strong>
                    {report.detail && <span className={styles.detailText}>{report.detail}</span>}
                  </td>
                  <td>{report.reporterNickname}</td>
                  <td>
                    <time dateTime={report.createdAt.toISOString()}>{dateFormat.format(report.createdAt)}</time>
                  </td>
                  <td>
                    <span className={`${styles.badge} ${styles[report.status]}`}>
                      {reportStatusLabel(report.status)}
                    </span>
                    {report.handledAt && (
                      <span className={styles.note}>
                        {`${report.handlerNickname ?? "?"} · ${dateFormat.format(report.handledAt)}`}
                      </span>
                    )}
                  </td>
                  <td>{report.status === "pending" && <AdminReportActions reportId={report.id} />}</td>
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
          hrefOf={(n) => buildReportHref({ ...query, page: n })}
        />
      )}
    </>
  );
}
