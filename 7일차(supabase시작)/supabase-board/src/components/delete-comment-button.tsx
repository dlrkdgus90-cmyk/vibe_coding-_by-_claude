"use client";

import { useFormStatus } from "react-dom";
import { deleteComment } from "@/app/posts/actions";
import styles from "./comment.module.css";

/** 내 댓글(관리자는 모든 댓글) 옆에 붙는 삭제 버튼입니다. 지우기 전에 한 번 더 묻습니다. */
export function DeleteCommentButton({ commentId }: { commentId: number }) {
  return (
    <form
      className={styles.deleteForm}
      action={deleteComment.bind(null, commentId)}
      onSubmit={(event) => {
        if (!confirm("이 댓글을 삭제할까요? 되돌릴 수 없습니다.")) {
          event.preventDefault();
        }
      }}
    >
      <SubmitButton />
    </form>
  );
}

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button className={styles.delete} type="submit" disabled={pending}>
      {pending ? "삭제 중…" : "삭제"}
    </button>
  );
}
