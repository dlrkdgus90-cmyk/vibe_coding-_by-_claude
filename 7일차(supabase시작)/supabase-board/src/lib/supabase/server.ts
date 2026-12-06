import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

/**
 * 서버에서 쓰는 Supabase 클라이언트입니다. 로그인·회원가입·로그아웃·세션 확인(인증)에만 씁니다.
 * 데이터 조회·저장은 Supabase가 아니라 Prisma로 합니다.
 */
export async function createClient() {
  const cookieStore = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options),
            );
          } catch {
            // 화면(Server Component)에서는 쿠키를 쓸 수 없습니다.
            // 세션 갱신은 proxy.ts가 맡으므로 여기서는 무시해도 됩니다.
          }
        },
      },
    },
  );
}
