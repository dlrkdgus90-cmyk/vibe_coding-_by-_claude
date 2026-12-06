import "server-only";
import { getPrisma } from "./prisma";

export const TITLE_MAX = 100;
export const CONTENT_MAX = 5000;

/** 폼에서 받은 제목·내용을 검사합니다. 문제가 있으면 error에 이유를 담습니다. */
export function parsePostInput(formData: FormData) {
  const title = String(formData.get("title") ?? "").trim();
  const content = String(formData.get("content") ?? "").trim();

  let error: string | undefined;
  if (!title || !content) error = "제목과 내용을 모두 입력해 주세요.";
  else if (title.length > TITLE_MAX) error = `제목은 ${TITLE_MAX}자 이하로 써 주세요.`;
  else if (content.length > CONTENT_MAX) error = `내용은 ${CONTENT_MAX}자 이하로 써 주세요.`;

  return { title, content, error };
}

export async function createPostRecord(memberId: number, title: string, content: string) {
  await getPrisma().post.create({
    data: { memberId: BigInt(memberId), title, content },
  });
}

/**
 * 수정 화면에 보여 줄 게시물을 조회합니다.
 * 없는 글이면 "not_found", 다른 사람 글이면 "forbidden"을 돌려줍니다.
 */
export async function getPostForEdit(postId: number, memberId: number) {
  const post = await getPrisma().post.findUnique({
    where: { id: BigInt(postId) },
    select: { id: true, memberId: true, title: true, content: true },
  });

  if (!post) return { status: "not_found" as const };
  if (post.memberId !== BigInt(memberId)) return { status: "forbidden" as const };

  return {
    status: "ok" as const,
    post: { id: Number(post.id), title: post.title, content: post.content },
  };
}

/**
 * 본인 글일 때만 수정합니다. (작성자 조건을 같이 걸어서, 남의 글은 0건 수정됩니다)
 * 실제로 수정했으면 true를 돌려줍니다.
 */
export async function updateOwnPost(
  postId: number,
  memberId: number,
  title: string,
  content: string,
) {
  const { count } = await getPrisma().post.updateMany({
    where: { id: BigInt(postId), memberId: BigInt(memberId) },
    data: { title, content, updatedAt: new Date() },
  });
  return count > 0;
}

/** 본인 글일 때만 삭제합니다. 글에 달린 댓글도 DB 설정에 따라 함께 지워집니다. */
export async function deleteOwnPost(postId: number, memberId: number) {
  const { count } = await getPrisma().post.deleteMany({
    where: { id: BigInt(postId), memberId: BigInt(memberId) },
  });
  return count > 0;
}

/** 주소에 들어온 글 번호가 올바른 양의 정수인지 확인합니다. */
export function parsePostId(value: unknown) {
  const id = Number(value);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}
