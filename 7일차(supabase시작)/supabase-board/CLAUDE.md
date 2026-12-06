@AGENTS.md

# 작업 규칙서

## 네이밍 규칙

- DB 테이블명은 영문 소문자 복수형 `snake_case`를 씁니다 (`members`, `posts`, `comments`).
- DB 컬럼명은 영문 소문자 `snake_case`를 씁니다 (`member_id`, `created_at`).
- Prisma 모델명은 단수형 `PascalCase`, 필드명은 `camelCase`를 쓰고, `@@map`과 `@map`으로 DB 이름에 연결합니다.

## DB 접근

- DB 접근은 서버 코드에서만 합니다. DB를 다루는 파일은 첫 줄에 `import "server-only"`를 넣어 막습니다.
- 브라우저용 공개 키(anon/publishable key)로 데이터를 조회하지 않고, RLS 공개 정책도 만들지 않습니다.
- `bigint` id는 화면 컴포넌트에 넘기기 전에 `number`로 바꿉니다.

## Prisma

- Prisma는 6 버전을 유지합니다 (`prisma`, `@prisma/client` 모두 6.x).
- `prisma migrate`와 `prisma db push`는 수강생이 요청할 때만 실행합니다.
- `schema.prisma`를 고친 뒤에는 `npx prisma generate`를 실행합니다.

## 비밀 정보

- `.env.local` 내용은 어떤 방식으로도 출력하지 않습니다.
