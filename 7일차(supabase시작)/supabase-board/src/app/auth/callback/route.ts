import { NextResponse, type NextRequest } from "next/server";
import { syncMember } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

/**
 * 회원가입 인증 메일의 링크를 누르면 이 주소로 돌아옵니다.
 * 메일 속 일회용 코드를 로그인 세션으로 바꾸고, members 테이블에도 회원을 등록합니다.
 */
export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");

  if (code) {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    const email = data.user?.email;
    if (!error && email) {
      const metaNickname = data.user?.user_metadata?.nickname;
      const nickname =
        typeof metaNickname === "string" && metaNickname.trim()
          ? metaNickname.trim()
          : email.split("@")[0];
      await syncMember(email, nickname);
      return NextResponse.redirect(new URL("/", request.url));
    }
  }

  return NextResponse.redirect(new URL("/login?error=confirm", request.url));
}
