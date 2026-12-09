import { searchBoard } from "@/app/search-actions";
import {
  CATEGORIES,
  QUERY_MAX,
  SEARCH_FIELDS,
  SORTS,
  type BoardQuery,
} from "@/lib/board-query";
import styles from "./board-search-form.module.css";

/**
 * 검색 조건 영역입니다. 값을 바꿔도 바로 조회되지 않고, "검색" 버튼을 눌러야 조회됩니다.
 * (조회는 searchBoard가 조건을 주소로 바꿔 이동하는 방식입니다)
 */
export function BoardSearchForm({ query }: { query: BoardQuery }) {
  return (
    <form action={searchBoard} className={styles.form} role="search">
      <div className={styles.row}>
        <select className={styles.control} name="field" defaultValue={query.field} aria-label="검색 조건">
          {SEARCH_FIELDS.map((field) => (
            <option key={field.value} value={field.value}>
              {field.label}
            </option>
          ))}
        </select>
        <input
          className={`${styles.control} ${styles.keyword}`}
          type="search"
          name="q"
          defaultValue={query.q}
          maxLength={QUERY_MAX}
          placeholder="검색어"
          aria-label="검색어"
        />
        <button className={styles.button} type="submit">
          검색
        </button>
      </div>
      <div className={styles.row}>
        <label className={styles.label}>
          카테고리
          <select className={styles.control} name="category" defaultValue={query.category ?? ""}>
            <option value="">전체</option>
            {CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
        </label>
        <label className={styles.label}>
          정렬
          <select className={styles.control} name="sort" defaultValue={query.sort}>
            {SORTS.map((sort) => (
              <option key={sort.value} value={sort.value}>
                {sort.label}
              </option>
            ))}
          </select>
        </label>
      </div>
    </form>
  );
}
