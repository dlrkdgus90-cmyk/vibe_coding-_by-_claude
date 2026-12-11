"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getCurrentMember } from "@/lib/auth";
import { deleteBlobs, parseAttachments, parseUploadedUrls } from "@/lib/blob";
import type { Category } from "@/lib/board-query";
import { createCommentRecord, deleteCommentRecord, parseCommentInput } from "@/lib/comments";
import { setPostLikeRecord } from "@/lib/likes";
import { extractImageUrls } from "@/lib/post-content";
import { createReportRecord, parseReportInput } from "@/lib/reports";
import {
  createPostRecord,
  deletePostWithFiles,
  filterUnreferencedUrls,
  parsePostId,
  parsePostInput,
  updateOwnPost,
} from "@/lib/posts";

export type PostFormState = { error?: string; title?: string; category?: Category } | undefined;

/** 폼 값(카테고리·제목·본문·첨부파일)을 한 번에 검사합니다. */
function readPostForm(formData: FormData) {
  const { category, title, content, error } = parsePostInput(formData);
  const { attachments, error: attachmentError } = parseAttachments(formData.get("attachments"));
  return { category, title, content, attachments, error: error ?? attachmentError };
}

/**
 * 이번 글쓰기 중에 올렸지만 최종 본문·첨부파일에 남지 않은 파일을 Blob에서 지웁니다.
 * (올린 뒤 에디터에서 빼거나 첨부를 취소한 파일)
 */
async function discardUnusedUploads(formData: FormData, content: string, keepUrls: string[]) {
  const keep = new Set([...extractImageUrls(content), ...keepUrls]);
  const unused = parseUploadedUrls(formData.get("uploaded")).filter((url) => !keep.has(url));
  await deleteBlobs(await filterUnreferencedUrls(unused));
}

export async function createPost(
  _prev: PostFormState,
  formData: FormData,
): Promise<PostFormState> {
  // 화면에서 버튼을 숨기는 것만으로는 부족해서, 저장할 때 서버에서 다시 로그인 여부를 확인합니다.
  const member = await getCurrentMember();
  if (!member) redirect("/login?next=/posts/new");

  const { category, title, content, attachments, error } = readPostForm(formData);
  if (error) return { error, title, category };

  const id = await createPostRecord(member.id, category, title, content, attachments);
  await discardUnusedUploads(formData, content, attachments.map((a) => a.url));

  revalidatePath("/");
  redirect(`/posts/${id}`);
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

  const { category, title, content, attachments, error } = readPostForm(formData);
  if (error) return { error, title, category };

  const result = await updateOwnPost(id, member.id, category, title, content, attachments);
  if (!result) {
    return {
      error: "본인이 쓴 글만 수정할 수 있습니다. (글이 이미 삭제되었을 수도 있어요)",
      title,
      category,
    };
  }

  // 본문에서 빠진 이미지와 지운 첨부파일을 Blob에서도 지웁니다. (실패해도 수정은 끝난 상태입니다)
  await deleteBlobs(await filterUnreferencedUrls(result.removedUrls));
  await discardUnusedUploads(formData, content, attachments.map((a) => a.url));

  revalidatePath("/");
  revalidatePath(`/posts/${id}`);
  redirect(`/posts/${id}`);
}

export async function deletePost(postId: number) {
  const id = parsePostId(postId);
  const member = await getCurrentMember();
  if (!member) redirect("/login");

  // 작성자 본인이거나 관리자일 때만 지워집니다. 글에 쓰인 이미지와 첨부파일도 Blob에서 함께 지웁니다.
  if (id) await deletePostWithFiles(id, member);

  revalidatePath("/");
  if (id) revalidatePath(`/posts/${id}`);
  redirect("/");
}

export type CommentFormState =
  | { error?: string; content?: string; submittedAt?: number }
  | undefined;

export async function createComment(
  postId: number,
  _prev: CommentFormState,
  formData: FormData,
): Promise<CommentFormState> {
  const id = parsePostId(postId);
  if (!id) return { error: "잘못된 게시물입니다." };

  // 댓글도 저장 직전에 서버에서 로그인 여부를 다시 확인합니다.
  const member = await getCurrentMember();
  if (!member) redirect("/login");

  const { content, error } = parseCommentInput(formData);
  if (error) return { error, content, submittedAt: Date.now() };

  const saved = await createCommentRecord(id, member.id, content);
  if (!saved) {
    return { error: "글이 삭제되어 댓글을 달 수 없습니다.", content, submittedAt: Date.now() };
  }

  revalidatePath("/");
  revalidatePath(`/posts/${id}`);
  // 성공하면 입력칸을 비웁니다.
  return { submittedAt: Date.now() };
}

export async function deleteComment(commentId: number) {
  const id = parsePostId(commentId);
  const member = await getCurrentMember();
  if (!member) redirect("/login");

  // 작성자 본인이거나 관리자일 때만 지워집니다. (관리자인지는 서버에서 DB의 role로 다시 확인한 값입니다)
  if (id) await deleteCommentRecord(id, member);

  revalidatePath("/");
  revalidatePath("/posts/[id]", "page");
}

/**
 * 좋아요를 누르거나 취소합니다. 화면이 원하는 상태(liked)를 그대로 보내므로, 두 번 와도 결과가 같습니다.
 * 본인 글에도 누를 수 있습니다.
 */
export async function setPostLike(postId: number, liked: boolean) {
  const id = parsePostId(postId);
  const member = await getCurrentMember();
  if (!member) redirect("/login");

  // 브라우저에서 온 값이므로 true/false가 아니면 무시합니다.
  if (!id || typeof liked !== "boolean") return;
  await setPostLikeRecord(id, member.id, liked);

  revalidatePath("/");
  revalidatePath(`/posts/${id}`);
}

export type ReportFormState =
  | { status: "error"; error: string; reason?: string; detail?: string }
  | { status: "created" | "duplicate" }
  | undefined;

/**
 * 게시물을 신고합니다. 로그인한 회원이 남의 공개 글에만 신고할 수 있고, 같은 글은 한 번만 신고됩니다.
 * 이미 신고한 글이면 "duplicate"를 돌려주어 화면에 "이미 접수된 신고입니다"를 보여 줍니다.
 */
export async function reportPost(
  postId: number,
  _prev: ReportFormState,
  formData: FormData,
): Promise<ReportFormState> {
  const id = parsePostId(postId);
  if (!id) return { status: "error", error: "잘못된 게시물입니다." };

  const member = await getCurrentMember();
  if (!member) redirect(`/login?next=/posts/${id}`);

  const { reason, detail, error } = parseReportInput(formData);
  if (error || !reason) {
    return { status: "error", error: error ?? "신고 사유를 골라 주세요.", reason: reason ?? undefined, detail };
  }

  const result = await createReportRecord(id, member.id, reason, detail);
  if (result === "not_found") return { status: "error", error: "글이 삭제되었거나 숨김 처리되어 신고할 수 없습니다." };
  if (result === "own_post") return { status: "error", error: "본인 글은 신고할 수 없습니다." };

  revalidatePath(`/posts/${id}`);
  revalidatePath("/admin/reports");
  return { status: result };
}
