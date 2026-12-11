import "server-only";
import { getPrisma } from "./prisma";
import { visiblePost } from "./posts";

export const COMMENT_MAX = 500;

/** 폼에서 받은 댓글 내용을 검사합니다. 문제가 있으면 error에 이유를 담습니다. */
export function parseCommentInput(formData: FormData) {
  const content = String(formData.get("content") ?? "").trim();

  let error: string | undefined;
  if (!content) error = "댓글 내용을 입력해 주세요.";
  else if (content.length > COMMENT_MAX) error = `댓글은 ${COMMENT_MAX}자 이하로 써 주세요.`;

  return { content, error };
}

/** 댓글을 저장합니다. 글이 이미 삭제되었으면 false를 돌려줍니다. */
export async function createCommentRecord(postId: number, memberId: number, content: string) {
  const prisma = getPrisma();
  const post = await prisma.post.findFirst({
    where: { id: BigInt(postId), ...visiblePost },
    select: { id: true },
  });
  if (!post) return false;

  await prisma.comment.create({
    data: { postId: post.id, memberId: BigInt(memberId), content },
  });
  return true;
}

/**
 * 본인 댓글이거나 관리자일 때만 삭제합니다.
 * 관리자가 아니면 작성자 조건을 같이 걸어서, 남의 댓글은 0건 삭제됩니다.
 */
export async function deleteCommentRecord(commentId: number, actor: { id: number; isAdmin: boolean }) {
  const { count } = await getPrisma().comment.deleteMany({
    where: {
      id: BigInt(commentId),
      post: visiblePost,
      ...(actor.isAdmin ? {} : { memberId: BigInt(actor.id) }),
    },
  });
  return count > 0;
}
