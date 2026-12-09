import Link from "next/link";
import {
  ADMIN_PAGE_SIZES,
  ADMIN_STATUSES,
  type AdminQuery,
} from "@/lib/admin-query";
import { QUERY_MAX } from "@/lib/board-query";
import styles from "./admin-filter-form.module.css";

/**
 * 관리자 목록의 조회 조건 폼입니다. GET 폼이라 "조회"를 누르면 주소(?q=&status=&page_size=)가 바뀌고,
 * 조건을 바꾸면 1페이지부터 다시 봅니다. (page는 폼에 넣지 않습니다)
 */
export function AdminFilterForm({ query }: { query: AdminQuery }) {
  // 목록에 없는 page_size가 주소에 있어도 선택지에 보이도록 합칩니다.
  const sizes = [...new Set<number>([...ADMIN_PAGE_SIZES, query.pageSize])].sort((a, b) => a - b);

  return (
    <form className={styles.form} action="/admin" method="get" role="search">
      <label className={styles.label}>
        검색어 (제목·내용)
        <input
          className={`${styles.control} ${styles.keyword}`}
          type="search"
          name="q"
          defaultValue={query.q}
          maxLength={QUERY_MAX}
        />
      </label>
      <label className={styles.label}>
        상태
        <select className={styles.control} name="status" defaultValue={query.status}>
          {ADMIN_STATUSES.map((status) => (
            <option key={status.value} value={status.value}>
              {status.label}
            </option>
          ))}
        </select>
      </label>
      <label className={styles.label}>
        한 페이지에
        <select className={styles.control} name="page_size" defaultValue={String(query.pageSize)}>
          {sizes.map((size) => (
            <option key={size} value={size}>
              {size}개
            </option>
          ))}
        </select>
      </label>
      <button className={styles.button} type="submit">
        조회
      </button>
      <Link href="/admin">초기화</Link>
    </form>
  );
}
