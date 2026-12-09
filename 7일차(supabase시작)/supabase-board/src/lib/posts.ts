import "server-only";
import { getPrisma } from "./prisma";
import { DEFAULT_CATEGORY, parseCategory, type Category } from "./board-query";
import { extractImageUrls } from "./post-content";
import { CONTENT_MAX, type AttachmentInput } from "./upload-rules";

export const TITLE_MAX = 100;
export { CONTENT_MAX };

const attachmentSelect = {
  id: true,
  url: true,
  pathname: true,
  name: true,
  contentType: true,
  size: true,
} as const;

/** 폼에서 받은 카테고리·제목·내용을 검사합니다. 문제가 있으면 error에 이유를 담습니다. */
export function parsePostInput(formData: FormData) {
  const rawCategory = String(formData.get("category") ?? "");
  const category = parseCategory(rawCategory);
  const title = String(formData.get("title") ?? "").trim();
  // 윈도우 줄바꿈(\r\n)과 옛 맥 줄바꿈(\r)을 \n으로 통일한 뒤, 끝의 빈 줄을 정리합니다.
  const content = String(formData.get("content") ?? "")
    .replace(/\r\n?/g, "\n")
    .replace(/[ \t]+$/gm, "")
    .replace(/^\n+|\n+$/g, "");

  let error: string | undefined;
  if (!category) error = "카테고리를 선택해 주세요.";
  else if (!title || !content.trim()) error = "제목과 내용을 모두 입력해 주세요.";
  else if (title.length > TITLE_MAX) error = `제목은 ${TITLE_MAX}자 이하로 써 주세요.`;
  else if (content.length > CONTENT_MAX) error = `내용은 ${CONTENT_MAX}자 이하로 써 주세요.`;

  // 검사에 실패해도 폼에 고른 값을 되돌려 줄 수 있게, 올바르지 않은 값은 기본값으로 채웁니다.
  return { category: category ?? DEFAULT_CATEGORY, title, content, error };
}

/** 글과 첨부파일을 함께 저장하고 새 글 번호를 돌려줍니다. */
export async function createPostRecord(
  memberId: number,
  category: Category,
  title: string,
  content: string,
  attachments: AttachmentInput[],
) {
  const post = await getPrisma().post.create({
    data: {
      memberId: BigInt(memberId),
      category,
      title,
      content,
      attachments: { create: attachments },
    },
    select: { id: true },
  });
  return Number(post.id);
}

/** 상세 화면에 보여 줄 글을 조회합니다. 없으면 null입니다. */
export async function getPostDetail(postId: number) {
  const post = await getPrisma().post.findUnique({
    where: { id: BigInt(postId) },
    select: {
      id: true,
      memberId: true,
      title: true,
      content: true,
      createdAt: true,
      updatedAt: true,
      member: { select: { nickname: true, role: true } },
      attachments: { orderBy: { id: "asc" }, select: attachmentSelect },
      comments: {
        orderBy: { id: "asc" },
        select: {
          id: true,
          memberId: true,
          content: true,
          member: { select: { nickname: true, role: true } },
        },
      },
    },
  });
  if (!post) return null;

  // bigint는 화면으로 넘길 수 없어서 number로 바꿉니다.
  return {
    id: Number(post.id),
    authorId: Number(post.memberId),
    title: post.title,
    content: post.content,
    createdAt: post.createdAt,
    updatedAt: post.updatedAt,
    author: { nickname: post.member.nickname, isAdmin: post.member.role === "admin" },
    attachments: post.attachments.map(toAttachment),
    comments: post.comments.map((comment) => ({
      id: Number(comment.id),
      authorId: Number(comment.memberId),
      content: comment.content,
      author: { nickname: comment.member.nickname, isAdmin: comment.member.role === "admin" },
    })),
  };
}

/**
 * 수정 화면에 보여 줄 게시물을 조회합니다.
 * 없는 글이면 "not_found", 다른 사람 글이면 "forbidden"을 돌려줍니다.
 */
export async function getPostForEdit(postId: number, memberId: number) {
  const post = await getPrisma().post.findUnique({
    where: { id: BigInt(postId) },
    select: {
      id: true,
      memberId: true,
      category: true,
      title: true,
      content: true,
      attachments: { orderBy: { id: "asc" }, select: attachmentSelect },
    },
  });

  if (!post) return { status: "not_found" as const };
  if (post.memberId !== BigInt(memberId)) return { status: "forbidden" as const };

  return {
    status: "ok" as const,
    post: {
      id: Number(post.id),
      category: parseCategory(post.category) ?? DEFAULT_CATEGORY,
      title: post.title,
      content: post.content,
      attachments: post.attachments.map(toAttachment),
    },
  };
}

/**
 * 본인 글일 때만 수정합니다. 첨부파일 목록도 새 목록에 맞춥니다.
 * 수정했으면 본문에서 빠진 이미지와 지운 첨부파일 주소(removedUrls)를 돌려주고,
 * 남의 글이거나 없는 글이면 null을 돌려줍니다.
 */
export async function updateOwnPost(
  postId: number,
  memberId: number,
  category: Category,
  title: string,
  content: string,
  attachments: AttachmentInput[],
) {
  const prisma = getPrisma();
  return prisma.$transaction(async (tx) => {
    const before = await tx.post.findFirst({
      where: { id: BigInt(postId), memberId: BigInt(memberId) },
      select: { id: true, content: true, attachments: { select: { id: true, url: true } } },
    });
    if (!before) return null;

    const keepUrls = new Set(attachments.map((a) => a.url));
    const savedUrls = new Set(before.attachments.map((a) => a.url));
    const removedAttachments = before.attachments.filter((a) => !keepUrls.has(a.url));

    await tx.post.update({
      where: { id: before.id },
      data: {
        category,
        title,
        content,
        updatedAt: new Date(),
        attachments: {
          deleteMany: { id: { in: removedAttachments.map((a) => a.id) } },
          create: attachments.filter((a) => !savedUrls.has(a.url)),
        },
      },
    });

    const newImages = new Set(extractImageUrls(content));
    const removedImages = extractImageUrls(before.content).filter((url) => !newImages.has(url));
    return { removedUrls: [...removedImages, ...removedAttachments.map((a) => a.url)] };
  });
}

/**
 * 본인 글일 때만 삭제합니다. 댓글·첨부파일 정보는 DB 설정(ON DELETE CASCADE)으로 함께 지워집니다.
 * 삭제했으면 Blob에서 지울 파일 주소들을 돌려주고, 아니면 null입니다.
 */
export async function deleteOwnPost(postId: number, memberId: number) {
  const prisma = getPrisma();
  return prisma.$transaction(async (tx) => {
    const post = await tx.post.findFirst({
      where: { id: BigInt(postId), memberId: BigInt(memberId) },
      select: { id: true, content: true, attachments: { select: { url: true } } },
    });
    if (!post) return null;

    await tx.post.delete({ where: { id: post.id } });
    return { removedUrls: [...extractImageUrls(post.content), ...post.attachments.map((a) => a.url)] };
  });
}

/** 다른 글이 아직 쓰고 있는 파일 주소인지 확인합니다. (지우면 안 되는 파일을 걸러냅니다) */
export async function filterUnreferencedUrls(urls: string[]) {
  if (urls.length === 0) return [];
  const prisma = getPrisma();
  const [attached, inContent] = await Promise.all([
    prisma.postAttachment.findMany({ where: { url: { in: urls } }, select: { url: true } }),
    prisma.post.findMany({
      where: { OR: urls.map((url) => ({ content: { contains: url } })) },
      select: { content: true },
    }),
  ]);
  const used = new Set(attached.map((a) => a.url));
  return urls.filter((url) => !used.has(url) && !inContent.some((p) => p.content.includes(url)));
}

/** 주소에 들어온 글 번호가 올바른 양의 정수인지 확인합니다. */
export function parsePostId(value: unknown) {
  const id = Number(value);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

function toAttachment(attachment: {
  id: bigint;
  url: string;
  pathname: string;
  name: string;
  contentType: string;
  size: number;
}) {
  return {
    id: Number(attachment.id),
    url: attachment.url,
    pathname: attachment.pathname,
    name: attachment.name,
    contentType: attachment.contentType,
    size: attachment.size,
  };
}
