"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { authErrorMessage } from "@/lib/auth-errors";
import { syncMember } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export type SignupState =
  | { error?: string; notice?: string; email?: string; nickname?: string }
  | undefined;

export async function signup(_prev: SignupState, formData: FormData): Promise<SignupState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const nickname = String(formData.get("nickname") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const passwordConfirm = String(formData.get("passwordConfirm") ?? "");
  const keep = { email, nickname };

  if (!email || !nickname || !password) {
    return { error: "이메일, 닉네임, 비밀번호를 모두 입력해 주세요.", ...keep };
  }
  if (nickname.length > 20) {
    return { error: "닉네임은 20자 이하로 정해 주세요.", ...keep };
  }
  if (password.length < 6) {
    return { error: "비밀번호는 6자 이상이어야 합니다.", ...keep };
  }
  if (password !== passwordConfirm) {
    return { error: "비밀번호 확인이 일치하지 않습니다.", ...keep };
  }

  const origin = (await headers()).get("origin") ?? "";
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      // 닉네임을 계정 정보에 함께 저장해 두면, 메일 인증 후 첫 로그인 때 회원 정보를 만들 수 있습니다.
      data: { nickname },
      emailRedirectTo: `${origin}/auth/callback`,
    },
  });

  if (error) {
    return { error: authErrorMessage(error.code), ...keep };
  }

  // 이메일 인증을 켜 두면, 이미 가입된 이메일이어도 오류 대신 빈 계정 정보가 돌아옵니다.
  if (data.user && data.user.identities?.length === 0) {
    return { error: authErrorMessage("user_already_exists"), ...keep };
  }

  if (!data.session) {
    // Supabase에서 "이메일 인증(Confirm email)"이 켜져 있는 경우입니다.
    return {
      notice: `${email}로 인증 메일을 보냈습니다. 메일의 링크를 누르면 가입이 끝나고 로그인됩니다.`,
    };
  }

  // 바로 로그인된 경우: 우리 앱의 members 테이블에도 회원을 등록합니다.
  await syncMember(email, nickname);

  revalidatePath("/", "layout");
  redirect("/");
}
