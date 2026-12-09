// 게시판 목록의 검색·필터·정렬·페이지 조건을 주소(URL 쿼리)와 주고받는 규칙입니다.
// 화면(서버·클라이언트)과 DB 조회가 함께 쓰므로 server-only를 붙이지 않습니다.

export const CATEGORIES = ["자유", "등반"] as const;
export type Category = (typeof CATEGORIES)[number];
export const DEFAULT_CATEGORY: Category = "자유";

export const SEARCH_FIELDS = [
  { value: "all", label: "제목+내용" },
  { value: "title", label: "제목" },
  { value: "content", label: "내용" },
] as const;
export type SearchField = (typeof SEARCH_FIELDS)[number]["value"];

export const SORTS = [
  { value: "latest", label: "최신순" },
  { value: "oldest", label: "오래된순" },
  { value: "title", label: "제목순" },
] as const;
export type Sort = (typeof SORTS)[number]["value"];

export const QUERY_MAX = 100;
export const PAGE_SIZE_DEFAULT = 10;
export const PAGE_SIZE_MAX = 50;
export const PAGE_SIZE_OPTIONS = [10, 20, 30, 50];
/** skip 값이 DB 정수 범위를 넘지 않도록 페이지 번호에 거는 상한입니다. */
const PAGE_MAX = 1_000_000;

export type BoardQuery = {
  q: string;
  field: SearchField;
  category: Category | undefined;
  sort: Sort;
  page: number;
  pageSize: number;
};

type RawParams = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

function toInt(value: string | undefined) {
  if (value === undefined || !/^\d+$/.test(value.trim())) return undefined;
  return Number(value.trim());
}

/** 주소의 쿼리 값을 검사해서, 잘못된 값은 기본값으로 바꿔 돌려줍니다. */
export function parseBoardQuery(raw: RawParams): BoardQuery {
  const q = (first(raw.q) ?? "").trim().slice(0, QUERY_MAX);

  const field = SEARCH_FIELDS.find((f) => f.value === first(raw.field))?.value ?? "all";
  const category = CATEGORIES.find((c) => c === first(raw.category));
  const sort = SORTS.find((s) => s.value === first(raw.sort))?.value ?? "latest";

  // 정수가 아니거나 0 이하이면 기본값(페이지 1, 개수 10), 너무 크면 상한으로 맞춥니다.
  const pageNumber = toInt(first(raw.page));
  const page = pageNumber && pageNumber >= 1 ? Math.min(pageNumber, PAGE_MAX) : 1;
  const sizeNumber = toInt(first(raw.page_size));
  const pageSize =
    sizeNumber && sizeNumber >= 1 ? Math.min(sizeNumber, PAGE_SIZE_MAX) : PAGE_SIZE_DEFAULT;

  return { q, field, category, sort, page, pageSize };
}

/** 글쓰기 폼에서 받은 카테고리 값을 검사합니다. 올바르지 않으면 undefined입니다. */
export function parseCategory(value: unknown): Category | undefined {
  return CATEGORIES.find((c) => c === value);
}

/** 검색어나 카테고리처럼 결과를 걸러 내는 조건이 있는지 알려 줍니다. */
export function hasBoardFilter(query: Pick<BoardQuery, "q" | "category">) {
  return query.q !== "" || query.category !== undefined;
}

/** 조건을 주소로 만듭니다. 기본값인 조건은 주소에 쓰지 않습니다. */
export function buildBoardHref(query: BoardQuery) {
  const params = new URLSearchParams();
  if (query.q) {
    params.set("q", query.q);
    if (query.field !== "all") params.set("field", query.field);
  }
  if (query.category) params.set("category", query.category);
  if (query.sort !== "latest") params.set("sort", query.sort);
  if (query.pageSize !== PAGE_SIZE_DEFAULT) params.set("page_size", String(query.pageSize));
  if (query.page > 1) params.set("page", String(query.page));

  const search = params.toString();
  return search ? `/?${search}` : "/";
}
