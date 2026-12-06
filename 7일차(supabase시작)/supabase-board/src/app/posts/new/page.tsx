import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import styles from "@/components/form.module.css";
import { PostForm } from "@/components/post-form";
import { getCurrentMember } from "@/lib/auth";
import { createPost } from "../actions";

export const metadata: Metadata = { title: "글쓰기 | 바이브코딩 게시판" };

export default function NewPostPage() {
  return (
    <main className={styles.mainWide}>
      <h1 className={styles.heading}>글쓰기</h1>
      <Suspense fallback={<p className={styles.footer}>불러오는 중…</p>}>
        <NewPostSection />
      </Suspense>
    </main>
  );
}

async function NewPostSection() {
  // 로그인하지 않은 사람은 로그인 화면으로 보내고, 로그인 후 이 화면으로 돌아오게 합니다.
  if (!(await getCurrentMember())) redirect("/login?next=/posts/new");
  return <PostForm action={createPost} submitLabel="등록" />;
}
