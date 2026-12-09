"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getAdminMember } from "@/lib/admin";
import { deletePostWithFiles, parsePostId, setPostHidden } from "@/lib/posts";

/** 버튼을 숨기는 것만으로는 부족해서, 실행할 때마다 서버에서 관리자인지 다시 확인합니다. */
async function requireAdmin() {
  const admin = await getAdminMember();
  if (!admin) redirect("/");
  return admin;
}

/** 게시판과 해당 글, 관리자 목록 화면을 새로 그리게 합니다. */
function refresh(postId: number) {
  revalidatePath("/");
  revalidatePath(`/posts/${postId}`);
  revalidatePath("/admin");
}

async function changeHidden(postId: number, hidden: boolean) {
  await requireAdmin();
  const id = parsePostId(postId);
  if (!id) return;

  await setPostHidden(id, hidden);
  refresh(id);
}

/** 글을 숨깁니다. 게시판과 글 주소에서 보이지 않고, 관리자 목록에는 남습니다. */
export async function hidePost(postId: number) {
  await changeHidden(postId, true);
}

/** 숨김을 풀어 글을 다시 공개합니다. */
export async function unhidePost(postId: number) {
  await changeHidden(postId, false);
}

/** 관리자 목록에서 글을 삭제합니다. (Soft Delete + Blob 파일 삭제, 복구할 수 없습니다) */
export async function deletePostAsAdmin(postId: number) {
  const admin = await requireAdmin();
  const id = parsePostId(postId);
  if (!id) return;

  await deletePostWithFiles(id, admin);
  refresh(id);
}
