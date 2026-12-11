import "server-only";
import type { Prisma } from "@prisma/client";
import { deleteBlobs } from "./blob";
import { getPrisma } from "./prisma";
import { DEFAULT_CATEGORY, parseCategory, type Category } from "./board-query";
import { extractImageUrls } from "./post-content";
import { CONTENT_MAX, type AttachmentInput } from "./upload-rules";

export const TITLE_MAX = 100;

/**
 * 게시판에 보이는 글의 조건입니다. 지워지지도(deleted_at), 관리자가 숨기지도(hidden_at) 않은 글만 해당합니다.
 * 목록·상세·수정·댓글처럼 일반 화면이 글을 읽거나 고칠 때는 모두 이 조건을 겁니다.
 */
export const visiblePost = { deletedAt: null, hiddenAt: null } as const;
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
  // 지워지거나 숨긴 글은 없는 글처럼 취급합니다. (주소를 직접 입력해도 보이지 않습니다)
  const post = await getPrisma().post.findFirst({
    where: { id: BigInt(postId), ...visiblePost },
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
  const post = await getPrisma().post.findFirst({
    where: { id: BigInt(postId), ...visiblePost },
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
      where: { id: BigInt(postId), memberId: BigInt(memberId), ...visiblePost },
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
 * 글을 삭제합니다. (Soft Delete: 행은 남기고 deleted_at만 채웁니다)
 * 작성자 본인이거나 관리자일 때만 삭제되고, 이미 지워진 글은 다시 지우지 않습니다.
 * 삭제했으면 Blob에서 지울 파일 주소들을 돌려주고, 아니면 null입니다.
 */
export async function softDeletePost(postId: number, actor: { id: number; isAdmin: boolean }) {
  const prisma = getPrisma();
  return prisma.$transaction(async (tx) => {
    const post = await tx.post.findFirst({
      where: {
        id: BigInt(postId),
        deletedAt: null,
        // 작성자는 자기 글이라도 관리자가 숨긴 글은 지울 수 없습니다. (관리자는 숨긴 글도 지울 수 있습니다)
        ...(actor.isAdmin ? {} : { memberId: BigInt(actor.id), hiddenAt: null }),
      },
      select: { id: true, content: true, attachments: { select: { url: true } } },
    });
    if (!post) return null;

    // 동시에 두 번 지우려 해도 한 번만 성공하도록, 아직 지워지지 않은 글만 갱신합니다.
    const { count } = await tx.post.updateMany({
      where: { id: post.id, deletedAt: null },
      data: { deletedAt: new Date() },
    });
    if (count === 0) return null;

    return { removedUrls: [...extractImageUrls(post.content), ...post.attachments.map((a) => a.url)] };
  });
}

/**
 * 관리자가 글을 숨기거나(hidden=true) 숨김을 풉니다(hidden=false). 지워진 글은 건드리지 않습니다.
 * 이미 그 상태이거나 없는 글이면 false를 돌려줍니다. 파일은 그대로 두므로 숨김을 풀면 글이 그대로 돌아옵니다.
 *
 * 실제로 상태가 바뀌었을 때만 같은 트랜잭션에서 숨김 기록(post_hide_events)을 한 줄 남깁니다.
 * 신고를 처리하며 숨길 때는 reportId로 어떤 신고 때문인지 남기고, 신고 처리 트랜잭션(tx) 안에서 함께 실행합니다.
 */
export async function setPostHidden(
  postId: number,
  hidden: boolean,
  adminId: number,
  options: { reportId?: number; tx?: Prisma.TransactionClient } = {},
) {
  const run = async (tx: Prisma.TransactionClient) => {
    const { count } = await tx.post.updateMany({
      where: { id: BigInt(postId), deletedAt: null, hiddenAt: hidden ? null : { not: null } },
      data: { hiddenAt: hidden ? new Date() : null },
    });
    if (count === 0) return false;

    await tx.postHideEvent.create({
      data: {
        postId: BigInt(postId),
        adminId: BigInt(adminId),
        action: hidden ? "hide" : "unhide",
        reportId: options.reportId ? BigInt(options.reportId) : null,
      },
    });
    return true;
  };

  return options.tx ? run(options.tx) : getPrisma().$transaction(run);
}

/**
 * 글을 삭제하고, 글에 쓰인 이미지·첨부파일을 DB 반영 직후 Blob에서도 지웁니다.
 * (Blob 삭제가 실패해도 글 삭제는 끝난 상태입니다) 삭제했으면 true입니다.
 */
export async function deletePostWithFiles(postId: number, actor: { id: number; isAdmin: boolean }) {
  const result = await softDeletePost(postId, actor);
  if (!result) return false;
  await deleteBlobs(await filterUnreferencedUrls(result.removedUrls));
  return true;
}

/**
 * 다른 글이 아직 쓰고 있는 파일 주소인지 확인합니다. (지우면 안 되는 파일을 걸러냅니다)
 * 숨긴 글은 숨김을 풀면 돌아오므로 파일을 쓰고 있는 것으로 칩니다.
 * 지워진(soft delete) 글은 쓰고 있는 것으로 치지 않습니다. 그렇지 않으면 방금 지운 글의 파일이 영영 남습니다.
 */
export async function filterUnreferencedUrls(urls: string[]) {
  if (urls.length === 0) return [];
  const prisma = getPrisma();
  const [attached, inContent] = await Promise.all([
    prisma.postAttachment.findMany({
      where: { url: { in: urls }, post: { deletedAt: null } },
      select: { url: true },
    }),
    prisma.post.findMany({
      where: { deletedAt: null, OR: urls.map((url) => ({ content: { contains: url } })) },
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
