// 업로드 규칙입니다. 브라우저(미리 검사)와 서버(실제 검사)가 같은 값을 씁니다.

const MB = 1024 * 1024;

/** 본문에 넣을 수 있는 이미지 형식 */
export const IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/gif",
  "image/webp",
  "image/avif",
] as const;
export const IMAGE_MAX_BYTES = 10 * MB;

/** 첨부파일 한 개의 최대 크기와 글 하나에 붙일 수 있는 최대 개수 */
export const FILE_MAX_BYTES = 50 * MB;
export const FILE_MAX_COUNT = 10;

/** 본문 최대 글자 수 (이미지 줄 포함) */
export const CONTENT_MAX = 10000;

/** Blob에 올리는 모든 파일은 이 폴더 아래에 둡니다. */
export const UPLOAD_PREFIX = "posts/";

export function isAllowedImageType(type: string) {
  return (IMAGE_TYPES as readonly string[]).includes(type);
}

/** 파일 크기를 사람이 읽기 쉬운 글자로 바꿉니다. */
export function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes}B`;
  if (bytes < MB) return `${(bytes / 1024).toFixed(1)}KB`;
  return `${(bytes / MB).toFixed(1)}MB`;
}

/** 저장할 첨부파일 정보 (폼의 hidden JSON 필드로 주고받습니다) */
export type AttachmentInput = {
  url: string;
  pathname: string;
  name: string;
  contentType: string;
  size: number;
};
