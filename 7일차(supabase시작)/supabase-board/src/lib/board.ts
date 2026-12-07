import "server-only";
import { excerpt, extractImageUrls } from "./post-content";
import { getPrisma } from "./prisma";

/** 홈 화면에 필요한 요약 개수와 게시물 목록을 조회합니다. */
export async function getBoard() {
  const prisma = getPrisma();

  const [memberCount, postCount, commentCount, posts] = await Promise.all([
    prisma.member.count(),
    prisma.post.count(),
    prisma.comment.count(),
    prisma.post.findMany({
      // 새로 쓴 글이 맨 위에 오도록 최신순으로 보여 줍니다.
      orderBy: { id: "desc" },
      select: {
        id: true,
        title: true,
        content: true,
        createdAt: true,
        member: { select: { nickname: true, role: true } },
        _count: { select: { comments: true, attachments: true } },
      },
    }),
  ]);

  return {
    memberCount,
    postCount,
    commentCount,
    // bigint는 화면으로 넘길 수 없어서 number로 바꿉니다.
    posts: posts.map((post) => ({
      id: Number(post.id),
      title: post.title,
      excerpt: excerpt(post.content),
      // 목록에는 본문의 첫 이미지를 썸네일로 보여 줍니다.
      thumbnail: extractImageUrls(post.content)[0] ?? null,
      createdAt: post.createdAt,
      author: { nickname: post.member.nickname, isAdmin: post.member.role === "admin" },
      commentCount: post._count.comments,
      attachmentCount: post._count.attachments,
    })),
  };
}
