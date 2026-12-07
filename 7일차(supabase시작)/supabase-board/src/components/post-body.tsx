import styles from "@/app/page.module.css";
import { parseContent } from "@/lib/post-content";

/**
 * 저장된 본문(텍스트)을 화면에 그립니다.
 * Vercel Blob 공개 주소로 된 이미지 줄만 이미지로 보여 주고, 나머지는 글자 그대로 보여 줍니다.
 */
export function PostBody({ content }: { content: string }) {
  return (
    <div className={styles.body}>
      {parseContent(content).map((block, index) =>
        block.type === "image" ? (
          // Blob 이미지는 이미 압축된 원본이라 next/image 변환 없이 그대로 보여 줍니다.
          // eslint-disable-next-line @next/next/no-img-element
          <img key={index} className={styles.bodyImage} src={block.src} alt={block.alt} loading="lazy" />
        ) : (
          <p key={index} className={styles.paragraph}>
            {block.text || " "}
          </p>
        ),
      )}
    </div>
  );
}
