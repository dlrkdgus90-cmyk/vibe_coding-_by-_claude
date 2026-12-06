import "server-only";
import { getPrisma } from "./prisma";

const authorSelect = { select: { nickname: true, role: true } } as const;

/** 홈 화면에 필요한 요약 개수와 게시물·댓글 목록을 조회합니다. */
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
        memberId: true,
        title: true,
        content: true,
        createdAt: true,
        member: authorSelect,
        comments: {
          orderBy: { id: "asc" },
          select: { id: true, memberId: true, content: true, member: authorSelect },
        },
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
      content: post.content,
      createdAt: post.createdAt,
      authorId: Number(post.memberId),
      author: toAuthor(post.member),
      comments: post.comments.map((comment) => ({
        id: Number(comment.id),
        content: comment.content,
        authorId: Number(comment.memberId),
        author: toAuthor(comment.member),
      })),
    })),
  };
}

function toAuthor(member: { nickname: string; role: string }) {
  return { nickname: member.nickname, isAdmin: member.role === "admin" };
}
