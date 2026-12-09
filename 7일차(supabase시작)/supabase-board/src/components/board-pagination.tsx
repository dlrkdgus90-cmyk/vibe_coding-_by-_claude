import Link from "next/link";
import { buildBoardHref, type BoardQuery } from "@/lib/board-query";
import styles from "./board-pagination.module.css";

/** 맨 앞·맨 뒤와 현재 페이지 앞뒤 2쪽을 보여 주고, 빠진 구간은 "…"로 표시합니다. */
function pageItems(page: number, totalPages: number) {
  const numbers = new Set([1, totalPages]);
  for (let n = page - 2; n <= page + 2; n++) {
    if (n >= 1 && n <= totalPages) numbers.add(n);
  }

  const items: (number | "gap")[] = [];
  let previous = 0;
  for (const n of [...numbers].sort((a, b) => a - b)) {
    if (n - previous > 1) items.push("gap");
    items.push(n);
    previous = n;
  }
  return items;
}

/** 이전·다음과 페이지 번호입니다. 모든 링크가 현재 검색 조건을 그대로 유지합니다. */
export function BoardPagination({
  query,
  page,
  totalPages,
}: {
  query: BoardQuery;
  page: number;
  totalPages: number;
}) {
  const hrefOf = (n: number) => buildBoardHref({ ...query, page: n });

  return (
    <nav className={styles.nav} aria-label="페이지 이동">
      {page > 1 ? (
        <Link className={styles.item} href={hrefOf(page - 1)}>
          이전
        </Link>
      ) : (
        <span className={`${styles.item} ${styles.disabled}`}>이전</span>
      )}
      {pageItems(page, totalPages).map((item, index) =>
        item === "gap" ? (
          <span key={`gap-${index}`} className={styles.gap}>
            …
          </span>
        ) : item === page ? (
          <span key={item} className={`${styles.item} ${styles.current}`} aria-current="page">
            {item}
          </span>
        ) : (
          <Link key={item} className={styles.item} href={hrefOf(item)}>
            {item}
          </Link>
        ),
      )}
      {page < totalPages ? (
        <Link className={styles.item} href={hrefOf(page + 1)}>
          다음
        </Link>
      ) : (
        <span className={`${styles.item} ${styles.disabled}`}>다음</span>
      )}
    </nav>
  );
}
