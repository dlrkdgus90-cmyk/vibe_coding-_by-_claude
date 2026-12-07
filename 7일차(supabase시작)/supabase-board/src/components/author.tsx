import styles from "@/app/page.module.css";

/** 작성자 닉네임과 (관리자라면) 관리자 표시입니다. */
export function Author({ nickname, isAdmin }: { nickname: string; isAdmin: boolean }) {
  return (
    <span className={styles.author}>
      {nickname}
      {isAdmin && <span className={styles.badge}>관리자</span>}
    </span>
  );
}
