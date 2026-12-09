import { forbiddenResponse, getAdminMember, getAdminPosts } from "@/lib/admin";
import { parseAdminQuery } from "@/lib/admin-query";

/**
 * 관리자용 글 목록입니다. 숨긴 글과 지워진 글까지 포함해서 조회합니다.
 * GET /api/admin/posts?q=검색어&status=all|active|hidden|deleted&page=1&page_size=20
 */
export async function GET(request: Request) {
  if (!(await getAdminMember())) return forbiddenResponse();

  const params = Object.fromEntries(new URL(request.url).searchParams);
  return Response.json(await getAdminPosts(parseAdminQuery(params)));
}
