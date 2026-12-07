// 게시물 본문 형식을 다룹니다. (서버와 브라우저에서 함께 씁니다)
//
// 본문은 HTML이 아니라 텍스트로 저장합니다.
// - 문단은 한 줄씩 저장합니다.
// - 이미지는 `![설명](Blob 주소)` 한 줄로 저장합니다.
// 화면에 그릴 때는 Vercel Blob 공개 주소만 이미지로 인정하고, 나머지는 글자 그대로 보여 줍니다.

export type ContentBlock =
  | { type: "text"; text: string }
  | { type: "image"; src: string; alt: string };

const IMAGE_LINE = /^!\[([^\]\n]*)\]\((\S+)\)$/;
const BLOB_PUBLIC_URL = /^https:\/\/[a-z0-9]+\.public\.blob\.vercel-storage\.com\/[^\s()]+$/;

/** Vercel Blob 공개 주소인지 확인합니다. */
export function isBlobPublicUrl(url: string) {
  return BLOB_PUBLIC_URL.test(url);
}

/** 이미지 줄의 설명 글자에서 형식을 깨뜨리는 글자를 뺍니다. */
export function cleanAlt(alt: string) {
  return alt.replace(/[[\]\r\n]/g, " ").trim().slice(0, 200);
}

export function imageLine(src: string, alt: string) {
  return `![${cleanAlt(alt)}](${src})`;
}

/** 한 줄이 이미지 줄이면 주소와 설명을 돌려줍니다. */
export function parseImageLine(line: string) {
  const match = IMAGE_LINE.exec(line.trim());
  if (!match || !isBlobPublicUrl(match[2])) return null;
  return { alt: match[1], src: match[2] };
}

/** 저장된 본문을 줄 단위 블록으로 나눕니다. */
export function parseContent(content: string): ContentBlock[] {
  return content.split("\n").map((line) => {
    const image = parseImageLine(line);
    return image ? { type: "image", ...image } : { type: "text", text: line };
  });
}

/** 본문에 들어 있는 이미지 주소를 순서대로 돌려줍니다. */
export function extractImageUrls(content: string) {
  return parseContent(content).flatMap((block) => (block.type === "image" ? [block.src] : []));
}

/** 목록에 보여 줄 짧은 글 요약 (이미지 줄은 뺍니다) */
export function excerpt(content: string, max = 120) {
  const text = parseContent(content)
    .flatMap((block) => (block.type === "text" && block.text.trim() ? [block.text.trim()] : []))
    .join(" ");
  return text.length > max ? `${text.slice(0, max)}…` : text;
}
