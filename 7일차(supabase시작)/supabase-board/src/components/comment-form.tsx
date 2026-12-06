"use client";

import { useActionState } from "react";
import { createComment } from "@/app/posts/actions";
import styles from "./comment.module.css";

/** 글 아래에 붙는 댓글 입력칸입니다. 로그인한 사람에게만 보입니다. */
export function CommentForm({ postId }: { postId: number }) {
  const [state, formAction, pending] = useActionState(
    createComment.bind(null, postId),
    undefined,
  );

  return (
    <form action={formAction} className={styles.form}>
      <div className={styles.row}>
        <input
          // 저장할 때마다 입력칸을 새로 만들어, 성공하면 비우고 실패하면 쓴 내용을 되살립니다.
          key={state?.submittedAt}
          className={styles.input}
          type="text"
          name="content"
          placeholder="댓글을 입력하세요"
          aria-label="댓글 내용"
          maxLength={500}
          defaultValue={state?.content}
          required
        />
        <button className={styles.submit} type="submit" disabled={pending}>
          {pending ? "등록 중…" : "등록"}
        </button>
      </div>
      {state?.error && (
        <p className={styles.error} role="alert">
          {state.error}
        </p>
      )}
    </form>
  );
}
