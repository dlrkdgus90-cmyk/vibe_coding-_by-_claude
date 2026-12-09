import Link from "next/link";
import { logout } from "@/app/login/actions";
import { getCurrentMember } from "@/lib/auth";
import styles from "./site-header.module.css";

/** 로그인 상태에 따라 "로그인/회원가입" 또는 "닉네임/글쓰기/로그아웃"을 보여 줍니다. */
export async function UserMenu() {
  const member = await getCurrentMember();

  if (!member) {
    return (
      <nav className={styles.menu}>
        <Link className={styles.menuLink} href="/login">
          로그인
        </Link>
        <Link className={styles.primary} href="/signup">
          회원가입
        </Link>
      </nav>
    );
  }

  return (
    <nav className={styles.menu}>
      <span className={styles.nickname}>{`${member.nickname}님`}</span>
      {member.isAdmin && (
        <Link className={styles.menuLink} href="/admin">
          관리자
        </Link>
      )}
      <Link className={styles.primary} href="/posts/new">
        글쓰기
      </Link>
      <form action={logout}>
        <button className={styles.menuButton} type="submit">
          로그아웃
        </button>
      </form>
    </nav>
  );
}
