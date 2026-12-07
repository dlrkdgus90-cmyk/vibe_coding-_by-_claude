import "server-only";
import { getPrisma } from "./prisma";

/** 홈 화면에 필요한 요약 개수와 게시물 제목 목록을 조회합니다. (내용·댓글은 상세 화면에서 봅니다) */
export async function getBoard() {
  const prisma = getPrisma();

  const [memberCount, postCount, commentCount, posts] = await Promise.all([
    prisma.member.count(),
    prisma.post.count(),
    prisma.comment.count(),
    prisma.post.findMany({
      // 새로 쓴 글이 맨 위에 오도록 최신순으로 보여 줍니다.
      orderBy: { id: "desc" },
      select: { id: true, title: true },
    }),
  ]);

  return {
    memberCount,
    postCount,
    commentCount,
    // bigint는 화면으로 넘길 수 없어서 number로 바꿉니다.
    posts: posts.map((post) => ({ id: Number(post.id), title: post.title })),
  };
}
