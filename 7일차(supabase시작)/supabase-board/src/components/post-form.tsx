"use client";

import Link from "next/link";
import { useActionState } from "react";
import type { PostFormState } from "@/app/posts/actions";
import styles from "./form.module.css";

type Props = {
  action: (prev: PostFormState, formData: FormData) => Promise<PostFormState>;
  submitLabel: string;
  initial?: { title: string; content: string };
};

/** 글쓰기·글수정 화면에서 함께 쓰는 입력 폼입니다. */
export function PostForm({ action, submitLabel, initial }: Props) {
  const [state, formAction, pending] = useActionState(action, undefined);

  return (
    <form action={formAction} className={styles.form}>
      {state?.error && (
        <p className={styles.error} role="alert">
          {state.error}
        </p>
      )}
      <label className={styles.field}>
        제목
        <input
          className={styles.input}
          type="text"
          name="title"
          maxLength={100}
          defaultValue={state?.title ?? initial?.title}
          required
        />
      </label>
      <label className={styles.field}>
        내용
        <textarea
          className={`${styles.input} ${styles.textarea}`}
          name="content"
          maxLength={5000}
          defaultValue={state?.content ?? initial?.content}
          required
        />
      </label>
      <div className={styles.actions}>
        <button className={styles.button} type="submit" disabled={pending}>
          {pending ? "저장하는 중…" : submitLabel}
        </button>
        <Link className={styles.link} href="/">
          취소
        </Link>
      </div>
    </form>
  );
}
