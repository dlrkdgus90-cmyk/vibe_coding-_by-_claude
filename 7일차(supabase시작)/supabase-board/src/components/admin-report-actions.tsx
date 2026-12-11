"use client";

import { useFormStatus } from "react-dom";
import { dismissReport, resolveReport } from "@/app/admin/actions";
import styles from "./admin-post-actions.module.css";

/** 대기 중인 신고 한 줄에 붙는 "숨기고 처리 완료"와 "반려" 버튼입니다. */
export function AdminReportActions({ reportId }: { reportId: number }) {
  return (
    <div className={styles.actions}>
      <form
        action={resolveReport.bind(null, reportId)}
        onSubmit={(event) => {
          if (!confirm("이 글을 숨기고 신고를 처리 완료할까요?\n같은 글에 들어온 대기 중인 신고도 함께 처리 완료됩니다.\n(숨김은 게시물 관리에서 풀 수 있습니다)")) {
            event.preventDefault();
          }
        }}
      >
        <ActionButton idle="숨기고 처리 완료" busy="처리 중…" danger />
      </form>
      <form action={dismissReport.bind(null, reportId)}>
        <ActionButton idle="반려" busy="처리 중…" />
      </form>
    </div>
  );
}

function ActionButton({ idle, busy, danger }: { idle: string; busy: string; danger?: boolean }) {
  const { pending } = useFormStatus();
  return (
    <button
      className={danger ? `${styles.button} ${styles.danger}` : styles.button}
      type="submit"
      disabled={pending}
    >
      {pending ? busy : idle}
    </button>
  );
}
