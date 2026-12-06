import Link from "next/link";
import { Suspense } from "react";
import styles from "./site-header.module.css";
import { UserMenu } from "./user-menu";

/** 모든 페이지 위에 보이는 머리말입니다. 로그인 상태 부분만 따로 불러옵니다. */
export function SiteHeader() {
  return (
    <header className={styles.header}>
      <div className={styles.inner}>
        <Link className={styles.brand} href="/">
          바이브코딩 게시판
        </Link>
        <Suspense fallback={<span className={styles.placeholder}>…</span>}>
          <UserMenu />
        </Suspense>
      </div>
    </header>
  );
}
