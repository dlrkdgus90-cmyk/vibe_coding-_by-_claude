import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import styles from "@/components/form.module.css";
import { PostForm } from "@/components/post-form";
import { getCurrentMember } from "@/lib/auth";
import { getPostForEdit, parsePostId } from "@/lib/posts";
import { updatePost } from "../../actions";

export const metadata: Metadata = { title: "글 수정 | 바이브코딩 게시판" };

export default function EditPostPage({ params }: PageProps<"/posts/[id]/edit">) {
  return (
    <main className={styles.mainWide}>
      <h1 className={styles.heading}>글 수정</h1>
      <Suspense fallback={<p className={styles.footer}>불러오는 중…</p>}>
        <EditPostSection params={params} />
      </Suspense>
    </main>
  );
}

async function EditPostSection({ params }: Pick<PageProps<"/posts/[id]/edit">, "params">) {
  const id = parsePostId((await params).id);
  if (!id) notFound();

  const member = await getCurrentMember();
  if (!member) redirect(`/login?next=/posts/${id}/edit`);

  // 주소창에 남의 글 번호를 직접 입력해도, 서버에서 작성자를 확인해 막습니다.
  const result = await getPostForEdit(id, member.id);
  if (result.status === "not_found") notFound();
  if (result.status === "forbidden") {
    return (
      <>
        <p className={styles.error} role="alert" style={{ marginTop: "1.5rem" }}>
          본인이 쓴 글만 수정할 수 있습니다.
        </p>
        <p className={styles.footer}>
          <Link className={styles.link} href="/">
            목록으로 돌아가기
          </Link>
        </p>
      </>
    );
  }

  return (
    <PostForm
      action={updatePost.bind(null, result.post.id)}
      submitLabel="수정 완료"
      initial={{
        category: result.post.category,
        title: result.post.title,
        content: result.post.content,
        attachments: result.post.attachments.map(({ url, pathname, name, contentType, size }) => ({
          url,
          pathname,
          name,
          contentType,
          size,
        })),
      }}
      cancelHref={`/posts/${result.post.id}`}
    />
  );
}
