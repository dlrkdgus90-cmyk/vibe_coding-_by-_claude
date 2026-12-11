import "server-only";
import { Prisma } from "@prisma/client";
import { getPrisma } from "./prisma";
import { setPostHidden, visiblePost } from "./posts";
import {
  REPORT_DETAIL_MAX,
  REPORT_PAGE_SIZE,
  parseReportReason,
  type ReportQuery,
  type ReportReason,
} from "./report-rules";

/** 폼에서 받은 신고 사유와 상세 설명을 검사합니다. 문제가 있으면 error에 이유를 담습니다. */
export function parseReportInput(formData: FormData) {
  const reason = parseReportReason(formData.get("reason"));
  const detail = String(formData.get("detail") ?? "").replace(/\r\n?/g, "\n").trim();

  let error: string | undefined;
  if (!reason) error = "신고 사유를 골라 주세요.";
  else if (detail.length > REPORT_DETAIL_MAX) error = `상세 설명은 ${REPORT_DETAIL_MAX}자 이하로 써 주세요.`;

  return { reason, detail, error };
}

/** 이 회원이 이 글을 이미 신고했는지 확인합니다. (처리가 끝난 신고도 포함합니다) */
export async function hasReported(postId: number, memberId: number) {
  const report = await getPrisma().postReport.findUnique({
    where: { postId_reporterId: { postId: BigInt(postId), reporterId: BigInt(memberId) } },
    select: { id: true },
  });
  return report !== null;
}

/**
 * 신고를 접수합니다. (status는 기본값 pending)
 * - "not_found": 없거나, 지워졌거나, 이미 숨긴 글 (공개 글만 신고할 수 있습니다)
 * - "own_post": 본인 글
 * - "duplicate": 이미 신고한 글 (DB의 UNIQUE 제약이 최종적으로 막습니다)
 */
export async function createReportRecord(
  postId: number,
  reporterId: number,
  reason: ReportReason,
  detail: string,
) {
  const prisma = getPrisma();
  const post = await prisma.post.findFirst({
    where: { id: BigInt(postId), ...visiblePost },
    select: { id: true, memberId: true },
  });
  if (!post) return "not_found" as const;
  if (post.memberId === BigInt(reporterId)) return "own_post" as const;

  // 같은 사람이 동시에 두 번 보내도 UNIQUE 제약 덕분에 하나만 저장됩니다.
  // skipDuplicates(ON CONFLICT DO NOTHING)는 중복일 때 오류 대신 0건을 돌려줍니다.
  const { count } = await prisma.postReport.createMany({
    data: { postId: post.id, reporterId: BigInt(reporterId), reason, detail: detail || null },
    skipDuplicates: true,
  });
  return count > 0 ? ("created" as const) : ("duplicate" as const);
}

/**
 * 관리자가 신고를 처리합니다.
 * - resolve: 글을 숨기고(이미 숨겨져 있으면 그대로) 이 글의 대기 중인 신고를 모두 "처리 완료"로 바꿉니다.
 *            숨김은 관리자 화면의 숨기기와 같은 setPostHidden을 쓰므로 숨김 기록에도 이 신고 번호와 함께 남습니다.
 * - dismiss: 이 신고만 "반려"로 바꿉니다. 글은 그대로 둡니다.
 * 대기 중이 아닌(이미 처리한) 신고이거나 없는 신고면 false입니다.
 */
export async function handleReport(reportId: number, adminId: number, action: "resolve" | "dismiss") {
  return getPrisma().$transaction(async (tx) => {
    const report = await tx.postReport.findFirst({
      where: { id: BigInt(reportId), status: "pending", deletedAt: null },
      select: { id: true, postId: true },
    });
    if (!report) return false;

    const handled = { handledBy: BigInt(adminId), handledAt: new Date() };

    if (action === "dismiss") {
      // 동시에 두 관리자가 처리해도 한 번만 바뀌도록, 아직 대기 중일 때만 갱신합니다.
      const { count } = await tx.postReport.updateMany({
        where: { id: report.id, status: "pending" },
        data: { status: "dismissed", ...handled },
      });
      return count > 0;
    }

    const { count } = await tx.postReport.updateMany({
      where: { postId: report.postId, status: "pending", deletedAt: null },
      data: { status: "resolved", ...handled },
    });
    if (count === 0) return false;

    await setPostHidden(Number(report.postId), true, adminId, { reportId, tx });
    return true;
  });
}

type ReportRow = {
  id: bigint;
  reason: string;
  detail: string | null;
  status: string;
  created_at: Date;
  handled_at: Date | null;
  post_id: bigint;
  post_title: string;
  post_hidden_at: Date | null;
  post_deleted_at: Date | null;
  reporter_nickname: string;
  handler_nickname: string | null;
  /** 같은 글에 들어온 대기 중인 신고 수입니다. (여러 사람이 신고한 글을 알아보기 쉽게) */
  pending_on_post: number;
};

/** 관리자 신고 목록입니다. 최근 신고부터 보여 주고, 마지막 페이지보다 큰 번호면 마지막 페이지를 돌려줍니다. */
export async function getAdminReports(query: ReportQuery) {
  const prisma = getPrisma();
  const where =
    query.status === "all"
      ? Prisma.sql`WHERE r.deleted_at IS NULL`
      : Prisma.sql`WHERE r.deleted_at IS NULL AND r.status = ${query.status}`;

  const fetchReports = (page: number) =>
    prisma.$queryRaw<ReportRow[]>`
      SELECT r.id, r.reason, r.detail, r.status, r.created_at, r.handled_at,
             p.id AS post_id, p.title AS post_title, p.hidden_at AS post_hidden_at, p.deleted_at AS post_deleted_at,
             reporter.nickname AS reporter_nickname, handler.nickname AS handler_nickname,
             (SELECT count(*)::int FROM public.post_reports x
               WHERE x.post_id = r.post_id AND x.status = 'pending' AND x.deleted_at IS NULL) AS pending_on_post
      FROM public.post_reports r
      JOIN public.posts p ON p.id = r.post_id
      JOIN public.members reporter ON reporter.id = r.reporter_id
      LEFT JOIN public.members handler ON handler.id = r.handled_by
      ${where}
      ORDER BY r.id DESC
      LIMIT ${REPORT_PAGE_SIZE} OFFSET ${(page - 1) * REPORT_PAGE_SIZE}
    `;

  const [rows, countRows] = await Promise.all([
    fetchReports(query.page),
    prisma.$queryRaw<{ total: number }[]>`SELECT count(*)::int AS total FROM public.post_reports r ${where}`,
  ]);

  const total = countRows[0]?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / REPORT_PAGE_SIZE));
  const page = Math.min(query.page, totalPages);
  const reports = page === query.page ? rows : await fetchReports(page);

  return {
    total,
    totalPages,
    page,
    status: query.status,
    // bigint는 화면·JSON으로 넘길 수 없어서 number로 바꿉니다.
    reports: reports.map((r) => ({
      id: Number(r.id),
      reason: r.reason,
      detail: r.detail,
      status: r.status,
      createdAt: r.created_at,
      handledAt: r.handled_at,
      handlerNickname: r.handler_nickname,
      reporterNickname: r.reporter_nickname,
      pendingOnPost: r.pending_on_post,
      post: {
        id: Number(r.post_id),
        title: r.post_title,
        hiddenAt: r.post_hidden_at,
        deletedAt: r.post_deleted_at,
      },
    })),
  };
}

/** 대기 중인 신고 수입니다. (관리자 메뉴에 표시) */
export async function countPendingReports() {
  return getPrisma().postReport.count({ where: { status: "pending", deletedAt: null } });
}

export const HIDE_EVENT_PAGE_SIZE = 20;

/** 숨김 기록(히스토리)을 최근 것부터 돌려줍니다. 신고로 숨긴 기록에는 그 신고의 사유가 함께 담깁니다. */
export async function getHideEvents(requestedPage: number) {
  const prisma = getPrisma();
  const total = await prisma.postHideEvent.count();
  const totalPages = Math.max(1, Math.ceil(total / HIDE_EVENT_PAGE_SIZE));
  const page = Math.min(requestedPage, totalPages);

  const events = await prisma.postHideEvent.findMany({
    orderBy: { id: "desc" },
    skip: (page - 1) * HIDE_EVENT_PAGE_SIZE,
    take: HIDE_EVENT_PAGE_SIZE,
    select: {
      id: true,
      action: true,
      createdAt: true,
      post: { select: { id: true, title: true, hiddenAt: true, deletedAt: true } },
      admin: { select: { nickname: true } },
      report: { select: { id: true, reason: true, detail: true } },
    },
  });

  return {
    total,
    totalPages,
    page,
    events: events.map((e) => ({
      id: Number(e.id),
      action: e.action,
      createdAt: e.createdAt,
      adminNickname: e.admin.nickname,
      post: {
        id: Number(e.post.id),
        title: e.post.title,
        hiddenAt: e.post.hiddenAt,
        deletedAt: e.post.deletedAt,
      },
      report: e.report
        ? { id: Number(e.report.id), reason: e.report.reason, detail: e.report.detail }
        : null,
    })),
  };
}
