"use server";

import { redirect } from "next/navigation";
import { buildBoardHref, parseBoardQuery } from "@/lib/board-query";

function text(formData: FormData, name: string) {
  const value = formData.get(name);
  return typeof value === "string" ? value : undefined;
}

/**
 * "검색" 버튼을 눌렀을 때 조건을 검사해서 주소(?q=…&category=…)로 바꿔 이동합니다.
 * page는 일부러 넘기지 않으므로, 조건이 바뀌면 항상 1페이지부터 보입니다.
 */
export async function searchBoard(formData: FormData) {
  const query = parseBoardQuery({
    q: text(formData, "q"),
    field: text(formData, "field"),
    category: text(formData, "category"),
    sort: text(formData, "sort"),
    page_size: text(formData, "page_size"),
  });
  redirect(buildBoardHref(query));
}
