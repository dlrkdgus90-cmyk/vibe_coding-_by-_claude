import "server-only";
import { PrismaClient } from "@prisma/client";

// 개발 중 코드가 다시 로드돼도 DB 연결이 계속 늘어나지 않게 하나만 만들어 재사용합니다.
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export function getPrisma(): PrismaClient {
  if (!process.env.DATABASE_URL) {
    throw new Error(
      "DATABASE_URL이 설정되지 않았습니다. .env.local의 DATABASE_URL을 채우고 서버를 재시작하세요.",
    );
  }

  globalForPrisma.prisma ??= new PrismaClient();
  return globalForPrisma.prisma;
}
