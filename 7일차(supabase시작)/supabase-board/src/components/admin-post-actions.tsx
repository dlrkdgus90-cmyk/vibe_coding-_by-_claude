"use client";

import { useFormStatus } from "react-dom";
import { deletePostAsAdmin, hidePost, unhidePost } from "@/app/admin/actions";
import styles from "./admin-post-actions.module.css";

/** 관리자 목록의 한 줄에 붙는 "숨기기(또는 숨김 해제)"와 "삭제" 버튼입니다. */
export function AdminPostActions({ postId, hidden }: { postId: number; hidden: boolean }) {
  return (
    <div className={styles.actions}>
      <form action={(hidden ? unhidePost : hidePost).bind(null, postId)}>
        <ActionButton idle={hidden ? "숨김 해제" : "숨기기"} busy="처리 중…" />
      </form>
      <form
        action={deletePostAsAdmin.bind(null, postId)}
        onSubmit={(event) => {
          if (!confirm("이 글을 삭제할까요? 첨부파일도 함께 지워지며 되돌릴 수 없습니다.\n(되돌릴 수 있게 하려면 삭제 대신 '숨기기'를 쓰세요.)")) {
            event.preventDefault();
          }
        }}
      >
        <ActionButton idle="삭제" busy="삭제 중…" danger />
      </form>
    </div>
  );
}

function ActionButton({ idle, busy, danger }: { idle: string; busy: string; danger?: boolean }) {
  const { pending } = useFormStatus();
  return (
    <button
      className={danger ? `${styles.button} ${styles.danger}` : styles.button}
      type="submit"
      disabled={pending}
    >
      {pending ? busy : idle}
    </button>
  );
}
