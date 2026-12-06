import "server-only";
import { connection } from "next/server";
import { cache } from "react";
import { getPrisma } from "./prisma";
import { createClient } from "./supabase/server";

export type CurrentMember = {
  id: number;
  nickname: string;
  isAdmin: boolean;
};

const memberSelect = { id: true, nickname: true, role: true } as const;

/**
 * Supabase 로그인 계정과 우리 앱의 members 행을 이메일로 연결합니다.
 * members에 없으면 새로 만들고, 이미 있으면 그대로 둡니다.
 */
export async function syncMember(email: string, nickname: string) {
  return getPrisma().member.upsert({
    where: { email },
    create: { email, nickname },
    update: {},
    select: memberSelect,
  });
}

/**
 * 지금 로그인한 회원을 돌려줍니다. 로그인하지 않았으면 null입니다.
 * 한 번의 요청 안에서는 결과를 재사용합니다.
 */
export const getCurrentMember = cache(async (): Promise<CurrentMember | null> => {
  // 로그인 확인은 토큰 만료를 현재 시각과 비교하므로, 미리 그려 두지 않고 실제 요청이 왔을 때만 실행합니다.
  await connection();
  const supabase = await createClient();
  // getClaims()는 로그인 토큰의 서명을 검증하므로, 쿠키 내용을 그대로 믿지 않습니다.
  const { data } = await supabase.auth.getClaims();
  const email = data?.claims.email;
  if (!email) return null;

  const prisma = getPrisma();
  let member = await prisma.member.findUnique({ where: { email }, select: memberSelect });

  if (!member) {
    // 이메일 인증을 거쳐 처음 로그인한 경우 등, members에 아직 없으면 여기서 만듭니다.
    const metaNickname = data.claims.user_metadata?.nickname;
    const nickname =
      typeof metaNickname === "string" && metaNickname.trim()
        ? metaNickname.trim()
        : email.split("@")[0];
    member = await syncMember(email, nickname);
  }

  return {
    id: Number(member.id),
    nickname: member.nickname,
    isAdmin: member.role === "admin",
  };
});

/** 로그인 후 돌아갈 주소가 우리 사이트 안의 주소일 때만 사용합니다. */
export function safeNextPath(value: unknown) {
  if (typeof value === "string" && value.startsWith("/") && !value.startsWith("//")) {
    return value;
  }
  return "/";
}
