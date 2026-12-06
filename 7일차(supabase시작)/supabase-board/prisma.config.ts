import { defineConfig } from "prisma/config";

// Prisma CLI는 .env.local을 자동으로 읽지 않아서 직접 불러옵니다.
try {
  process.loadEnvFile(".env.local");
} catch {
  // 파일이 없어도 generate 같은 명령은 실행할 수 있게 넘어갑니다.
}

export default defineConfig({
  schema: "prisma/schema.prisma",
});
