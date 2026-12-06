"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getCurrentMember } from "@/lib/auth";
import {
  createPostRecord,
  deleteOwnPost,
  parsePostId,
  parsePostInput,
  updateOwnPost,
} from "@/lib/posts";

export type PostFormState = { error?: string; title?: string; content?: string } | undefined;

export async function createPost(
  _prev: PostFormState,
  formData: FormData,
): Promise<PostFormState> {
  // 화면에서 버튼을 숨기는 것만으로는 부족해서, 저장할 때 서버에서 다시 로그인 여부를 확인합니다.
  const member = await getCurrentMember();
  if (!member) redirect("/login?next=/posts/new");

  const { title, content, error } = parsePostInput(formData);
  if (error) return { error, title, content };

  await createPostRecord(member.id, title, content);

  revalidatePath("/");
  redirect("/");
}

export async function updatePost(
  postId: number,
  _prev: PostFormState,
  formData: FormData,
): Promise<PostFormState> {
  const id = parsePostId(postId);
  if (!id) return { error: "잘못된 게시물입니다." };

  const member = await getCurrentMember();
  if (!member) redirect(`/login?next=/posts/${id}/edit`);

  const { title, content, error } = parsePostInput(formData);
  if (error) return { error, title, content };

  const updated = await updateOwnPost(id, member.id, title, content);
  if (!updated) {
    return { error: "본인이 쓴 글만 수정할 수 있습니다. (글이 이미 삭제되었을 수도 있어요)", title, content };
  }

  revalidatePath("/");
  redirect("/");
}

export async function deletePost(postId: number) {
  const id = parsePostId(postId);
  const member = await getCurrentMember();
  if (!member) redirect("/login");

  // 작성자 조건을 함께 걸어 지우므로, 남의 글은 지워지지 않습니다.
  if (id) await deleteOwnPost(id, member.id);

  revalidatePath("/");
  redirect("/");
}
