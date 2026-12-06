import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import styles from "@/components/form.module.css";
import { getCurrentMember, safeNextPath } from "@/lib/auth";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "로그인 | 바이브코딩 게시판" };

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <main className={styles.main}>
      <h1 className={styles.heading}>로그인</h1>
      <Suspense fallback={<p className={styles.footer}>불러오는 중…</p>}>
        <LoginSection searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function LoginSection({ searchParams }: Pick<PageProps<"/login">, "searchParams">) {
  const { next, error } = await searchParams;
  const nextPath = safeNextPath(next);

  // 이미 로그인했다면 로그인 화면을 보여 줄 필요가 없습니다.
  if (await getCurrentMember()) redirect(nextPath);

  return (
    <>
      {error === "confirm" && (
        <p className={styles.error} role="alert" style={{ marginTop: "1rem" }}>
          이메일 인증 링크가 만료되었거나 잘못되었습니다. 다시 로그인하거나 가입해 주세요.
        </p>
      )}
      <LoginForm next={nextPath} />
    </>
  );
}
