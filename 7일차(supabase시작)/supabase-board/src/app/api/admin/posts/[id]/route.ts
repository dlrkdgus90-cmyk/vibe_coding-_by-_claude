import { revalidatePath } from "next/cache";
import { forbiddenResponse, getAdminMember } from "@/lib/admin";
import { deletePostWithFiles, parsePostId, setPostHidden } from "@/lib/posts";

/**
 * 관리자가 글을 숨기거나 숨김을 풉니다. 본문은 { "hidden": true } 또는 { "hidden": false } 입니다.
 * PATCH /api/admin/posts/:id
 */
export async function PATCH(request: Request, ctx: RouteContext<"/api/admin/posts/[id]">) {
  const admin = await getAdminMember();
  if (!admin) return forbiddenResponse();

  const id = parsePostId((await ctx.params).id);
  if (!id) return Response.json({ error: "잘못된 게시물입니다." }, { status: 400 });

  const body: unknown = await request.json().catch(() => null);
  const hidden = (body as { hidden?: unknown } | null)?.hidden;
  if (typeof hidden !== "boolean") {
    return Response.json({ error: "hidden에 true 또는 false를 보내 주세요." }, { status: 400 });
  }

  if (!(await setPostHidden(id, hidden, admin.id))) {
    return Response.json(
      { error: "없거나 삭제된 글이거나, 이미 그 상태입니다." },
      { status: 404 },
    );
  }

  revalidatePath("/");
  revalidatePath(`/posts/${id}`);
  revalidatePath("/admin");
  return Response.json({ ok: true, hidden });
}

/**
 * 관리자가 글을 삭제합니다. (Soft Delete) 글에 쓰인 이미지·첨부파일은 Blob에서도 지웁니다.
 * DELETE /api/admin/posts/:id
 */
export async function DELETE(_request: Request, ctx: RouteContext<"/api/admin/posts/[id]">) {
  const admin = await getAdminMember();
  if (!admin) return forbiddenResponse();

  const id = parsePostId((await ctx.params).id);
  if (!id) return Response.json({ error: "잘못된 게시물입니다." }, { status: 400 });

  const deleted = await deletePostWithFiles(id, admin);
  if (!deleted) {
    return Response.json({ error: "없거나 이미 삭제된 글입니다." }, { status: 404 });
  }

  revalidatePath("/");
  revalidatePath(`/posts/${id}`);
  revalidatePath("/admin");
  return Response.json({ ok: true });
}
