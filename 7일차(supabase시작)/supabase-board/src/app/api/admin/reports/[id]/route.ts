import { revalidatePath } from "next/cache";
import { forbiddenResponse, getAdminMember } from "@/lib/admin";
import { parsePostId } from "@/lib/posts";
import { handleReport } from "@/lib/reports";

/**
 * 관리자가 신고를 처리합니다. 본문은 { "action": "resolve" } 또는 { "action": "dismiss" } 입니다.
 * resolve는 글을 숨기고(숨김 기록에 신고 번호와 함께 남습니다) 그 글의 대기 중인 신고를 모두 처리 완료로 바꿉니다.
 * PATCH /api/admin/reports/:id
 */
export async function PATCH(request: Request, ctx: RouteContext<"/api/admin/reports/[id]">) {
  const admin = await getAdminMember();
  if (!admin) return forbiddenResponse();

  const id = parsePostId((await ctx.params).id);
  if (!id) return Response.json({ error: "잘못된 신고 번호입니다." }, { status: 400 });

  const body: unknown = await request.json().catch(() => null);
  const action = (body as { action?: unknown } | null)?.action;
  if (action !== "resolve" && action !== "dismiss") {
    return Response.json({ error: 'action에 "resolve" 또는 "dismiss"를 보내 주세요.' }, { status: 400 });
  }

  if (!(await handleReport(id, admin.id, action))) {
    return Response.json({ error: "없는 신고이거나 이미 처리한 신고입니다." }, { status: 404 });
  }

  revalidatePath("/");
  revalidatePath("/posts/[id]", "page");
  revalidatePath("/admin");
  revalidatePath("/admin/reports");
  revalidatePath("/admin/history");
  return Response.json({ ok: true, status: action === "resolve" ? "resolved" : "dismissed" });
}
