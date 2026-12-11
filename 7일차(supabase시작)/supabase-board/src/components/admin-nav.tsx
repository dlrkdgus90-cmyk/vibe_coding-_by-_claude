import Link from "next/link";
import styles from "./admin-nav.module.css";

const LINKS = [
  { href: "/admin", label: "게시물" },
  { href: "/admin/reports", label: "신고" },
  { href: "/admin/history", label: "숨김 기록" },
] as const;

/** 관리자 화면 위쪽의 메뉴입니다. 지금 보고 있는 화면을 표시합니다. */
export function AdminNav({ current }: { current: (typeof LINKS)[number]["href"] }) {
  return (
    <nav className={styles.nav} aria-label="관리자 메뉴">
      {LINKS.map((link) => (
        <Link
          key={link.href}
          href={link.href}
          className={link.href === current ? `${styles.link} ${styles.current}` : styles.link}
          aria-current={link.href === current ? "page" : undefined}
        >
          {link.label}
        </Link>
      ))}
    </nav>
  );
}
