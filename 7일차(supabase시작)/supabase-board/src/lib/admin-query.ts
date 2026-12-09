// 관리자 글 목록의 조회 조건(q, status, page, page_size)을 주소(URL 쿼리)와 주고받는 규칙입니다.
// 화면과 API, DB 조회가 함께 쓰므로 server-only를 붙이지 않습니다.

import { QUERY_MAX, first, toInt } from "./board-query";

export const ADMIN_STATUSES = [
  { value: "all", label: "전체" },
  { value: "active", label: "공개 중" },
  { value: "hidden", label: "숨김" },
  { value: "deleted", label: "삭제됨" },
] as const;
export type AdminStatus = (typeof ADMIN_STATUSES)[number]["value"];

export const ADMIN_PAGE_SIZES = [10, 20, 50, 100] as const;
export const ADMIN_DEFAULT_PAGE_SIZE = 20;
const ADMIN_PAGE_SIZE_MAX = 100;
/** skip 값이 DB 정수 범위를 넘지 않도록 페이지 번호에 거는 상한입니다. */
const PAGE_MAX = 1_000_000;

export type AdminQuery = {
  q: string;
  status: AdminStatus;
  page: number;
  pageSize: number;
};

type RawParams = Record<string, string | string[] | undefined>;

/** 주소의 쿼리 값을 검사해서, 잘못된 값은 기본값으로 바꿔 돌려줍니다. */
export function parseAdminQuery(raw: RawParams): AdminQuery {
  const q = (first(raw.q) ?? "").trim().slice(0, QUERY_MAX);
  const status = ADMIN_STATUSES.find((s) => s.value === first(raw.status))?.value ?? "all";

  const pageNumber = toInt(first(raw.page));
  const page = pageNumber && pageNumber >= 1 ? Math.min(pageNumber, PAGE_MAX) : 1;

  // 1~100 사이 정수만 받고, 그 밖의 값은 기본값(20)으로 돌립니다.
  const sizeNumber = toInt(first(raw.page_size));
  const pageSize =
    sizeNumber && sizeNumber >= 1 && sizeNumber <= ADMIN_PAGE_SIZE_MAX
      ? sizeNumber
      : ADMIN_DEFAULT_PAGE_SIZE;

  return { q, status, page, pageSize };
}

/** 조건을 주소로 만듭니다. 기본값인 조건은 주소에 쓰지 않습니다. */
export function buildAdminHref(query: AdminQuery) {
  const params = new URLSearchParams();
  if (query.q) params.set("q", query.q);
  if (query.status !== "all") params.set("status", query.status);
  if (query.pageSize !== ADMIN_DEFAULT_PAGE_SIZE) params.set("page_size", String(query.pageSize));
  if (query.page > 1) params.set("page", String(query.page));

  const search = params.toString();
  return search ? `/admin?${search}` : "/admin";
}
