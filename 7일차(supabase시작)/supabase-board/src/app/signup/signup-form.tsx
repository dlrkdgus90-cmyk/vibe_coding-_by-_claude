"use client";

import Link from "next/link";
import { useActionState } from "react";
import styles from "@/components/form.module.css";
import { signup } from "./actions";

export function SignupForm() {
  const [state, formAction, pending] = useActionState(signup, undefined);

  if (state?.notice) {
    return (
      <p className={styles.notice} role="status" style={{ marginTop: "1.5rem" }}>
        {state.notice}
      </p>
    );
  }

  return (
    <>
      <form action={formAction} className={styles.form}>
        {state?.error && (
          <p className={styles.error} role="alert">
            {state.error}
          </p>
        )}
        <label className={styles.field}>
          이메일
          <input
            className={styles.input}
            type="email"
            name="email"
            autoComplete="email"
            defaultValue={state?.email}
            required
          />
        </label>
        <label className={styles.field}>
          닉네임
          <input
            className={styles.input}
            type="text"
            name="nickname"
            autoComplete="nickname"
            maxLength={20}
            defaultValue={state?.nickname}
            required
          />
          <span className={styles.hint}>게시물에 작성자로 표시됩니다. (20자 이하)</span>
        </label>
        <label className={styles.field}>
          비밀번호
          <input
            className={styles.input}
            type="password"
            name="password"
            autoComplete="new-password"
            minLength={6}
            required
          />
          <span className={styles.hint}>6자 이상</span>
        </label>
        <label className={styles.field}>
          비밀번호 확인
          <input
            className={styles.input}
            type="password"
            name="passwordConfirm"
            autoComplete="new-password"
            minLength={6}
            required
          />
        </label>
        <div className={styles.actions}>
          <button className={styles.button} type="submit" disabled={pending}>
            {pending ? "가입하는 중…" : "회원가입"}
          </button>
        </div>
      </form>
      <p className={styles.footer}>
        이미 회원이신가요?{" "}
        <Link className={styles.link} href="/login">
          로그인
        </Link>
      </p>
    </>
  );
}
