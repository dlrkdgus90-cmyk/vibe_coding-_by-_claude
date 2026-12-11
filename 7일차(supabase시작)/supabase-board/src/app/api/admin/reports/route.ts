import { forbiddenResponse, getAdminMember } from "@/lib/admin";
import { parseReportQuery } from "@/lib/report-rules";
import { getAdminReports } from "@/lib/reports";

/**
 * 관리자용 신고 목록입니다.
 * GET /api/admin/reports?status=pending|resolved|dismissed|all&page=1  (status 기본값은 pending)
 */
export async function GET(request: Request) {
  if (!(await getAdminMember())) return forbiddenResponse();

  const params = Object.fromEntries(new URL(request.url).searchParams);
  return Response.json(await getAdminReports(parseReportQuery(params)));
}
