"use client";

import { useOptimistic, useState, useTransition } from "react";
import { setPostLike } from "@/app/posts/actions";
import styles from "./like-button.module.css";

type LikeState = { liked: boolean; count: number };

/**
 * 게시물 좋아요 버튼입니다. 누르는 즉시 화면의 하트와 숫자를 바꾸고(useOptimistic),
 * 서버 처리가 끝나면 서버가 보내 준 실제 값으로 맞춥니다. 실패하면 원래 값으로 돌아갑니다.
 */
export function LikeButton({ postId, liked, count }: { postId: number } & LikeState) {
  const [state, setOptimistic] = useOptimistic<LikeState>({ liked, count });
  const [, startTransition] = useTransition();
  const [error, setError] = useState(false);

  function toggle() {
    // 화면에 보이는 값(state)을 기준으로 바꾸므로, 빠르게 여러 번 눌러도 차례대로 맞게 바뀝니다.
    const next = !state.liked;
    setError(false);
    startTransition(async () => {
      setOptimistic({ liked: next, count: Math.max(0, state.count + (next ? 1 : -1)) });
      try {
        await setPostLike(postId, next);
      } catch {
        setError(true);
      }
    });
  }

  return (
    <div className={styles.wrap}>
      <button
        type="button"
        className={state.liked ? `${styles.button} ${styles.liked}` : styles.button}
        aria-pressed={state.liked}
        aria-label={state.liked ? "좋아요 취소" : "좋아요"}
        onClick={toggle}
      >
        <span aria-hidden="true">{state.liked ? "♥" : "♡"}</span>
        <span>{state.count}</span>
      </button>
      {error && (
        <span className={styles.error} role="alert">
          좋아요를 처리하지 못했습니다. 잠시 후 다시 눌러 주세요.
        </span>
      )}
    </div>
  );
}
