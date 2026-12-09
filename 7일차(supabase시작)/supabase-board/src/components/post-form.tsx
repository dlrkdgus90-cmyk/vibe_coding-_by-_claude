"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import type { PostFormState } from "@/app/posts/actions";
import { CATEGORIES, DEFAULT_CATEGORY, type Category } from "@/lib/board-query";
import type { AttachmentInput } from "@/lib/upload-rules";
import styles from "./form.module.css";
import { PostEditor } from "./post-editor";

type Props = {
  action: (prev: PostFormState, formData: FormData) => Promise<PostFormState>;
  submitLabel: string;
  initial?: {
    category: Category;
    title: string;
    content: string;
    attachments: AttachmentInput[];
  };
  cancelHref?: string;
};

/** 글쓰기·글수정 화면에서 함께 쓰는 입력 폼입니다. */
export function PostForm({ action, submitLabel, initial, cancelHref = "/" }: Props) {
  const [state, formAction, pending] = useActionState(action, undefined);
  const [uploading, setUploading] = useState(false);

  return (
    <form action={formAction} className={styles.form}>
      {state?.error && (
        <p className={styles.error} role="alert">
          {state.error}
        </p>
      )}
      <label className={styles.field}>
        카테고리
        <select
          className={styles.input}
          name="category"
          defaultValue={state?.category ?? initial?.category ?? DEFAULT_CATEGORY}
        >
          {CATEGORIES.map((category) => (
            <option key={category} value={category}>
              {category}
            </option>
          ))}
        </select>
      </label>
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
      {/* 본문 에디터는 저장에 실패해도 쓴 내용을 그대로 유지합니다. */}
      <PostEditor
        initialContent={initial?.content}
        initialAttachments={initial?.attachments}
        onBusyChange={setUploading}
      />
      <div className={styles.actions}>
        <button className={styles.button} type="submit" disabled={pending || uploading}>
          {pending ? "저장하는 중…" : uploading ? "업로드 중…" : submitLabel}
        </button>
        <Link className={styles.link} href={cancelHref}>
          취소
        </Link>
      </div>
    </form>
  );
}
