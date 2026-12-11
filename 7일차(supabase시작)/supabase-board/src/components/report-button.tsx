"use client";

import { useActionState, useState } from "react";
import { reportPost } from "@/app/posts/actions";
import { REPORT_DETAIL_MAX, REPORT_REASONS } from "@/lib/report-rules";
import styles from "./report-button.module.css";

/**
 * 게시물 신고 버튼입니다. 누르면 사유를 고르는 폼이 열립니다.
 * 이미 신고한 글이면 버튼 대신 "이미 접수된 신고입니다"를 보여 줍니다. (작성자 본인에게는 이 컴포넌트를 그리지 않습니다)
 */
export function ReportButton({ postId, reported }: { postId: number; reported: boolean }) {
  const [state, formAction, pending] = useActionState(reportPost.bind(null, postId), undefined);
  const [open, setOpen] = useState(false);
  const [detail, setDetail] = useState("");

  if (state?.status === "created") {
    return (
      <p className={styles.notice} role="status">
        🚩 신고가 접수되었습니다. 운영자가 확인한 뒤 조치합니다.
      </p>
    );
  }

  if (reported || state?.status === "duplicate") {
    return <p className={styles.notice}>🚩 이미 접수된 신고입니다.</p>;
  }

  if (!open) {
    return (
      <div className={styles.wrap}>
        <button type="button" className={styles.toggle} onClick={() => setOpen(true)}>
          🚩 신고
        </button>
      </div>
    );
  }

  const error = state?.status === "error" ? state : undefined;

  return (
    <form action={formAction} className={styles.form}>
      <fieldset className={styles.reasons}>
        <legend className={styles.legend}>신고 사유</legend>
        {REPORT_REASONS.map((reason) => (
          <label key={reason.value} className={styles.reason}>
            <input
              type="radio"
              name="reason"
              value={reason.value}
              defaultChecked={error?.reason === reason.value}
              required
            />
            {reason.label}
          </label>
        ))}
      </fieldset>

      <label className={styles.detailLabel}>
        상세 설명 <span className={styles.optional}>(선택)</span>
        <textarea
          className={styles.detail}
          name="detail"
          rows={3}
          maxLength={REPORT_DETAIL_MAX}
          placeholder="신고 내용을 자세히 알려 주시면 처리에 도움이 됩니다."
          value={detail}
          onChange={(event) => setDetail(event.target.value)}
        />
        <span className={styles.counter}>{`${detail.length}/${REPORT_DETAIL_MAX}`}</span>
      </label>

      {error && (
        <p className={styles.error} role="alert">
          {error.error}
        </p>
      )}

      <div className={styles.buttons}>
        <button type="button" className={styles.cancel} onClick={() => setOpen(false)} disabled={pending}>
          취소
        </button>
        <button type="submit" className={styles.submit} disabled={pending}>
          {pending ? "접수 중…" : "신고하기"}
        </button>
      </div>
    </form>
  );
}
