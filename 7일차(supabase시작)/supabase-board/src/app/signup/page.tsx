import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import styles from "@/components/form.module.css";
import { getCurrentMember } from "@/lib/auth";
import { SignupForm } from "./signup-form";

export const metadata: Metadata = { title: "회원가입 | 바이브코딩 게시판" };

export default function SignupPage() {
  return (
    <main className={styles.main}>
      <h1 className={styles.heading}>회원가입</h1>
      <Suspense fallback={<p className={styles.footer}>불러오는 중…</p>}>
        <SignupSection />
      </Suspense>
    </main>
  );
}

async function SignupSection() {
  // 이미 로그인했다면 홈으로 보냅니다.
  if (await getCurrentMember()) redirect("/");
  return <SignupForm />;
}
