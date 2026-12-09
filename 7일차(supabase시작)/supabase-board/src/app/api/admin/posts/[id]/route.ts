import { revalidatePath } from "next/cache";
import { forbiddenResponse, getAdminMember } from "@/lib/admin";
import { deletePostWithFiles, parsePostId } from "@/lib/posts";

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
