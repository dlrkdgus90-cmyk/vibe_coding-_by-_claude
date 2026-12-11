// 신고 사유·상태와, 관리자 신고 목록의 조회 조건(status, page)을 주소와 주고받는 규칙입니다.
// 신고 폼(브라우저)과 서버, DB 조회가 함께 쓰므로 server-only를 붙이지 않습니다.

import { first, toInt } from "./board-query";

/** 신고 사유입니다. value는 DB의 CHECK 제약(prisma/add-post-reports.sql)과 같아야 합니다. */
export const REPORT_REASONS = [
  { value: "spam", label: "스팸·광고" },
  { value: "abuse", label: "욕설·괴롭힘" },
  { value: "adult", label: "음란물" },
  { value: "illegal", label: "불법 정보" },
  { value: "other", label: "기타" },
] as const;
export type ReportReason = (typeof REPORT_REASONS)[number]["value"];

/** 상세 설명의 최대 길이입니다. DB에도 같은 CHECK 제약이 있습니다. */
export const REPORT_DETAIL_MAX = 300;

/** 신고 상태입니다. pending(대기) → resolved(처리 완료) 또는 dismissed(반려) */
export const REPORT_STATUSES = [
  { value: "pending", label: "대기" },
  { value: "resolved", label: "처리 완료" },
  { value: "dismissed", label: "반려" },
] as const;
export type ReportStatus = (typeof REPORT_STATUSES)[number]["value"];

export function parseReportReason(value: unknown): ReportReason | null {
  return REPORT_REASONS.find((r) => r.value === value)?.value ?? null;
}

export function reportReasonLabel(value: string) {
  return REPORT_REASONS.find((r) => r.value === value)?.label ?? value;
}

export function reportStatusLabel(value: string) {
  return REPORT_STATUSES.find((s) => s.value === value)?.label ?? value;
}

// ---------- 관리자 신고 목록의 조회 조건 ----------

export const REPORT_FILTERS = [{ value: "all", label: "전체" }, ...REPORT_STATUSES] as const;
export type ReportFilter = (typeof REPORT_FILTERS)[number]["value"];

export const REPORT_PAGE_SIZE = 20;
/** skip 값이 DB 정수 범위를 넘지 않도록 페이지 번호에 거는 상한입니다. */
const PAGE_MAX = 1_000_000;

export type ReportQuery = { status: ReportFilter; page: number };

type RawParams = Record<string, string | string[] | undefined>;

/** 주소의 쿼리 값을 검사합니다. 상태를 고르지 않으면 처리할 일이 남은 "대기"를 먼저 보여 줍니다. */
export function parseReportQuery(raw: RawParams): ReportQuery {
  const status = REPORT_FILTERS.find((s) => s.value === first(raw.status))?.value ?? "pending";
  const pageNumber = toInt(first(raw.page));
  const page = pageNumber && pageNumber >= 1 ? Math.min(pageNumber, PAGE_MAX) : 1;
  return { status, page };
}

/** 조건을 주소로 만듭니다. 기본값인 조건은 주소에 쓰지 않습니다. */
export function buildReportHref(query: ReportQuery) {
  const params = new URLSearchParams();
  if (query.status !== "pending") params.set("status", query.status);
  if (query.page > 1) params.set("page", String(query.page));
  const search = params.toString();
  return search ? `/admin/reports?${search}` : "/admin/reports";
}

/** 숨김 기록 목록의 페이지 번호를 읽습니다. */
export function parsePageParam(raw: RawParams) {
  const pageNumber = toInt(first(raw.page));
  return pageNumber && pageNumber >= 1 ? Math.min(pageNumber, PAGE_MAX) : 1;
}
