"use client";

import Link from "next/link";
import { useActionState } from "react";
import styles from "@/components/form.module.css";
import { login } from "./actions";

export function LoginForm({ next }: { next: string }) {
  const [state, formAction, pending] = useActionState(login, undefined);

  return (
    <>
      <form action={formAction} className={styles.form}>
        {state?.error && (
          <p className={styles.error} role="alert">
            {state.error}
          </p>
        )}
        <input type="hidden" name="next" value={next} />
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
          비밀번호
          <input
            className={styles.input}
            type="password"
            name="password"
            autoComplete="current-password"
            required
          />
        </label>
        <div className={styles.actions}>
          <button className={styles.button} type="submit" disabled={pending}>
            {pending ? "로그인 중…" : "로그인"}
          </button>
        </div>
      </form>
      <p className={styles.footer}>
        아직 회원이 아니신가요?{" "}
        <Link className={styles.link} href="/signup">
          회원가입
        </Link>
      </p>
    </>
  );
}
