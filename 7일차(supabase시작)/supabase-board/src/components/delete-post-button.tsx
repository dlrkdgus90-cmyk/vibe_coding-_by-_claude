"use client";

import { useFormStatus } from "react-dom";
import { deletePost } from "@/app/posts/actions";

/** 삭제 전에 한 번 더 물어보는 삭제 버튼입니다. */
export function DeletePostButton({ postId, className }: { postId: number; className?: string }) {
  return (
    <form
      action={deletePost.bind(null, postId)}
      onSubmit={(event) => {
        if (!confirm("이 글을 삭제할까요? 달린 댓글과 첨부파일도 함께 삭제되며 되돌릴 수 없습니다.")) {
          event.preventDefault();
        }
      }}
    >
      <SubmitButton className={className} />
    </form>
  );
}

function SubmitButton({ className }: { className?: string }) {
  const { pending } = useFormStatus();
  return (
    <button className={className} type="submit" disabled={pending}>
      {pending ? "삭제 중…" : "삭제"}
    </button>
  );
}
