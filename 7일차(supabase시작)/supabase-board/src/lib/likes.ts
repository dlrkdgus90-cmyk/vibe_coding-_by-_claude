import "server-only";
import { getPrisma } from "./prisma";
import { visiblePost } from "./posts";

/** 글의 좋아요 수와, 지금 회원이 눌렀는지를 함께 돌려줍니다. */
export async function getPostLikeState(postId: number, memberId: number) {
  const prisma = getPrisma();
  const [count, mine] = await Promise.all([
    prisma.postLike.count({ where: { postId: BigInt(postId) } }),
    prisma.postLike.findUnique({
      where: { postId_memberId: { postId: BigInt(postId), memberId: BigInt(memberId) } },
      select: { postId: true },
    }),
  ]);
  return { count, liked: mine !== null };
}

/**
 * 좋아요를 누르거나(liked = true) 취소합니다(liked = false). 본인 글에도 누를 수 있습니다.
 *
 * "반대로 바꾸기"가 아니라 "이 상태로 맞추기"라서, 같은 요청이 두 번 와도 결과가 같습니다.
 * 한 트랜잭션에서 지금 상태(post_likes)를 먼저 바꾸고, 실제로 바뀌었을 때만 기록(post_like_events)을 한 줄 남깁니다.
 * 숨기거나 지운 글이면 아무것도 하지 않고 false를 돌려줍니다.
 */
export async function setPostLikeRecord(postId: number, memberId: number, liked: boolean) {
  const postKey = BigInt(postId);
  const memberKey = BigInt(memberId);

  return getPrisma().$transaction(async (tx) => {
    const post = await tx.post.findFirst({
      where: { id: postKey, ...visiblePost },
      select: { id: true },
    });
    if (!post) return false;

    // skipDuplicates(ON CONFLICT DO NOTHING) 덕분에 이미 눌려 있으면 오류 없이 0건이 됩니다.
    const { count } = liked
      ? await tx.postLike.createMany({
          data: { postId: postKey, memberId: memberKey },
          skipDuplicates: true,
        })
      : await tx.postLike.deleteMany({ where: { postId: postKey, memberId: memberKey } });

    if (count > 0) {
      await tx.postLikeEvent.create({
        data: { postId: postKey, memberId: memberKey, action: liked ? "like" : "unlike" },
      });
    }
    return true;
  });
}
