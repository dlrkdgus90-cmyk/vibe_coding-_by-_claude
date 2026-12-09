import "server-only";
import { Prisma } from "@prisma/client";
import { getCurrentMember } from "./auth";
import type { AdminQuery } from "./admin-query";
import { getPrisma } from "./prisma";

/** 지금 로그인한 회원이 관리자일 때만 회원 정보를 돌려줍니다. (아니면 null) */
export async function getAdminMember() {
  const member = await getCurrentMember();
  return member?.isAdmin ? member : null;
}

/** 관리자가 아닌 요청(비로그인 포함)에 돌려주는 403 응답입니다. */
export function forbiddenResponse() {
  return Response.json({ error: "관리자만 사용할 수 있습니다." }, { status: 403 });
}

/**
 * 관리자 목록의 조건을 SQL로 만듭니다.
 * 검색은 게시판과 같이 와일드카드가 없는 strpos로 제목·내용의 부분 일치를 찾습니다.
 * 값은 모두 Prisma.sql로 바인딩되므로 SQL 주입은 일어나지 않습니다.
 */
function buildAdminWhere({ q, status }: Pick<AdminQuery, "q" | "status">) {
  const conditions: Prisma.Sql[] = [];

  // 공개 중: 숨기지도 지우지도 않은 글 / 숨김: 관리자가 숨긴 글(지워진 글 제외) / 삭제됨: 지워진 글
  if (status === "active") conditions.push(Prisma.sql`p.deleted_at IS NULL AND p.hidden_at IS NULL`);
  if (status === "hidden") conditions.push(Prisma.sql`p.deleted_at IS NULL AND p.hidden_at IS NOT NULL`);
  if (status === "deleted") conditions.push(Prisma.sql`p.deleted_at IS NOT NULL`);

  if (q) {
    conditions.push(
      Prisma.sql`(strpos(lower(p.title), lower(${q}::text)) > 0 OR strpos(lower(p.content), lower(${q}::text)) > 0)`,
    );
  }

  return conditions.length > 0
    ? Prisma.sql`WHERE ${Prisma.join(conditions, " AND ")}`
    : Prisma.empty;
}

type AdminPostRow = {
  id: bigint;
  title: string;
  category: string;
  created_at: Date;
  deleted_at: Date | null;
  hidden_at: Date | null;
  author_id: bigint;
  author_nickname: string;
};

/**
 * 관리자 글 목록을 조회합니다. 숨긴 글과 지워진 글도 status 조건에 따라 포함됩니다.
 * 주소에 마지막 페이지보다 큰 번호가 있으면 마지막 페이지를 돌려줍니다.
 */
export async function getAdminPosts(query: AdminQuery) {
  const prisma = getPrisma();
  const where = buildAdminWhere(query);

  const fetchPosts = (page: number) =>
    prisma.$queryRaw<AdminPostRow[]>`
      SELECT p.id, p.title, p.category, p.created_at, p.deleted_at, p.hidden_at,
             m.id AS author_id, m.nickname AS author_nickname
      FROM public.posts p
      JOIN public.members m ON m.id = p.member_id
      ${where}
      ORDER BY p.id DESC
      LIMIT ${query.pageSize} OFFSET ${(page - 1) * query.pageSize}
    `;

  const [rows, countRows] = await Promise.all([
    fetchPosts(query.page),
    prisma.$queryRaw<{ total: number }[]>`
      SELECT count(*)::int AS total FROM public.posts p ${where}
    `,
  ]);

  const total = countRows[0]?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / query.pageSize));
  const page = Math.min(query.page, totalPages);
  const posts = page === query.page ? rows : await fetchPosts(page);

  return {
    total,
    totalPages,
    page,
    pageSize: query.pageSize,
    status: query.status,
    q: query.q,
    // bigint는 화면·JSON으로 넘길 수 없어서 number로 바꿉니다.
    posts: posts.map((post) => ({
      id: Number(post.id),
      title: post.title,
      category: post.category,
      authorId: Number(post.author_id),
      authorNickname: post.author_nickname,
      createdAt: post.created_at,
      deletedAt: post.deleted_at,
      hiddenAt: post.hidden_at,
    })),
  };
}
