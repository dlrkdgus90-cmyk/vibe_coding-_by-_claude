import "server-only";
import { del } from "@vercel/blob";
import { isBlobPublicUrl } from "./post-content";
import {
  FILE_MAX_BYTES,
  FILE_MAX_COUNT,
  UPLOAD_PREFIX,
  type AttachmentInput,
} from "./upload-rules";

/**
 * 이 프로젝트 Blob 스토어의 공개 주소 호스트를 구합니다.
 * 토큰은 `vercel_blob_rw_<스토어ID>_<비밀값>` 형식이고, 공개 주소는 `<스토어ID>.public.blob.vercel-storage.com`입니다.
 */
function ownStoreHost() {
  const storeId = process.env.BLOB_READ_WRITE_TOKEN?.split("_")[3];
  return storeId ? `${storeId.toLowerCase()}.public.blob.vercel-storage.com` : null;
}

/** 이 프로젝트 스토어의 `posts/` 아래 파일 주소인지 확인합니다. */
export function isOwnBlobUrl(url: string) {
  const host = ownStoreHost();
  if (!host || !isBlobPublicUrl(url)) return false;
  const parsed = new URL(url);
  return parsed.host === host && parsed.pathname.startsWith(`/${UPLOAD_PREFIX}`);
}

/**
 * 폼의 hidden JSON 필드로 온 첨부파일 목록을 검사합니다.
 * 형식이 맞지 않거나 우리 스토어 주소가 아니면 error를 돌려줍니다.
 */
export function parseAttachments(raw: FormDataEntryValue | null): {
  attachments: AttachmentInput[];
  error?: string;
} {
  let value: unknown;
  try {
    value = JSON.parse(String(raw ?? "[]"));
  } catch {
    return { attachments: [], error: "첨부파일 정보가 올바르지 않습니다." };
  }
  if (!Array.isArray(value)) return { attachments: [], error: "첨부파일 정보가 올바르지 않습니다." };
  if (value.length > FILE_MAX_COUNT) {
    return { attachments: [], error: `첨부파일은 ${FILE_MAX_COUNT}개까지 올릴 수 있습니다.` };
  }

  const attachments: AttachmentInput[] = [];
  for (const item of value) {
    const { url, pathname, name, contentType, size } = (item ?? {}) as Record<string, unknown>;
    const valid =
      typeof url === "string" &&
      typeof pathname === "string" &&
      typeof name === "string" &&
      typeof contentType === "string" &&
      typeof size === "number" &&
      Number.isInteger(size) &&
      size >= 0 &&
      size <= FILE_MAX_BYTES &&
      name.trim().length > 0 &&
      name.length <= 255 &&
      contentType.length <= 255 &&
      pathname.startsWith(UPLOAD_PREFIX) &&
      isOwnBlobUrl(url) &&
      decodeURIComponent(new URL(url).pathname) === `/${pathname}`;
    if (!valid) return { attachments: [], error: "첨부파일 정보가 올바르지 않습니다." };
    attachments.push({ url, pathname, name: name.trim(), contentType, size });
  }

  // 같은 파일이 두 번 들어오면 하나만 남깁니다.
  const unique = new Map(attachments.map((a) => [a.url, a]));
  return { attachments: [...unique.values()] };
}

/** 이번 글쓰기 중에 올린 파일 주소 목록 (저장하지 않고 뺀 파일을 지우는 데 씁니다) */
export function parseUploadedUrls(raw: FormDataEntryValue | null) {
  try {
    const value: unknown = JSON.parse(String(raw ?? "[]"));
    if (!Array.isArray(value)) return [];
    return value.filter((url): url is string => typeof url === "string" && isOwnBlobUrl(url)).slice(0, 200);
  } catch {
    return [];
  }
}

/**
 * Blob 파일을 지웁니다. 우리 스토어 주소만 지우고, 실패해도 글 작업은 계속되도록 오류를 삼킵니다.
 */
export async function deleteBlobs(urls: Iterable<string>) {
  const targets = [...new Set(urls)].filter(isOwnBlobUrl);
  if (targets.length === 0) return;
  try {
    await del(targets);
  } catch (error) {
    console.error("Blob 파일 삭제 실패:", error);
  }
}
