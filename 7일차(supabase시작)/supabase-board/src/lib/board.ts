import "server-only";
import { Prisma } from "@prisma/client";
import { PAGE_SIZE, type BoardQuery, type Sort } from "./board-query";
import { getPrisma } from "./prisma";
import { visiblePost } from "./posts";

/**
 * 검색어·카테고리 조건을 SQL로 만듭니다.
 *
 * Prisma의 `contains`는 검색어 속 `%`, `_`를 LIKE 와일드카드로 그대로 넘기기 때문에
 * ("%"만 검색해도 모든 글이 나옵니다) 와일드카드가 없는 `strpos`로 부분 일치를 찾습니다.
 * 값은 모두 `Prisma.sql`로 바인딩되므로 SQL 주입은 일어나지 않습니다.
 */
function buildWhere({ q, field, category }: BoardQuery) {
  // 지워진(soft delete) 글과 관리자가 숨긴 글은 게시판에 나오지 않습니다.
  const conditions: Prisma.Sql[] = [Prisma.sql`deleted_at IS NULL AND hidden_at IS NULL`];

  if (category) conditions.push(Prisma.sql`category = ${category}`);

  if (q) {
    // lower()로 영문 대소문자를 구분하지 않고 찾습니다.
    const inTitle = Prisma.sql`strpos(lower(title), lower(${q}::text)) > 0`;
    const inContent = Prisma.sql`strpos(lower(content), lower(${q}::text)) > 0`;
    if (field === "title") conditions.push(inTitle);
    else if (field === "content") conditions.push(inContent);
    else conditions.push(Prisma.sql`(${inTitle} OR ${inContent})`);
  }

  return Prisma.sql`WHERE ${Prisma.join(conditions, " AND ")}`;
}

/** 마지막에 id를 붙여, 페이지를 넘겨도 같은 순서가 유지되게 합니다. */
function buildOrderBy(sort: Sort) {
  switch (sort) {
    case "oldest":
      return Prisma.sql`ORDER BY id ASC`;
    case "title":
      return Prisma.sql`ORDER BY title ASC, id DESC`;
    default:
      return Prisma.sql`ORDER BY id DESC`;
  }
}

/**
 * 게시판 목록에 필요한 것을 한 번에 조회합니다.
 * 현재 페이지의 게시물 제목·좋아요 수 목록과, 같은 조건의 전체 개수를 동시에 조회해서 총 페이지 수를 계산합니다.
 * (내용·댓글은 상세 화면에서 봅니다)
 */
export async function getBoard(query: BoardQuery) {
  const prisma = getPrisma();
  const where = buildWhere(query);
  const orderBy = buildOrderBy(query.sort);

  const fetchPosts = (page: number) =>
    prisma.$queryRaw<{ id: bigint; title: string; like_count: number }[]>`
      SELECT
        id,
        title,
        (SELECT count(*)::int FROM public.post_likes l WHERE l.post_id = posts.id) AS like_count
      FROM public.posts
      ${where}
      ${orderBy}
      LIMIT ${PAGE_SIZE} OFFSET ${(page - 1) * PAGE_SIZE}
    `;

  const [rows, countRows, commentCount] = await Promise.all([
    fetchPosts(query.page),
    prisma.$queryRaw<{ total: number }[]>`SELECT count(*)::int AS total FROM public.posts ${where}`,
    prisma.comment.count({ where: { post: visiblePost } }),
  ]);

  const total = countRows[0]?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  // 주소에 마지막 페이지보다 큰 번호가 있으면 마지막 페이지를 보여 줍니다.
  const page = Math.min(query.page, totalPages);
  const posts = page === query.page ? rows : await fetchPosts(page);

  return {
    total,
    commentCount,
    totalPages,
    page,
    // bigint는 화면으로 넘길 수 없어서 number로 바꿉니다.
    posts: posts.map((post) => ({ id: Number(post.id), title: post.title, likeCount: post.like_count })),
  };
}
