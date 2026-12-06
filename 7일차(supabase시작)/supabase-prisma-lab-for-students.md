# Supabase \+ Next.js \+ Prisma 6 실습 (Claude Code 붙여넣기용)

> **수강생 안내** 이 파일의 내용을 **처음부터 끝까지 전부** 복사해서 Claude Code의 **새 대화**에 붙여넣고 보내세요. 그다음부터는 Claude가 한 단계씩 안내합니다. 각 단계가 끝나면 Claude가 다음으로 넘어갈지 물어봅니다. 준비물: Supabase 계정, Node.js 20 이상, 실습용 빈 폴더(Claude Code를 이 폴더에서 엽니다)

---

## Claude에게: 이 실습을 진행하는 방법

이 대화에서 Claude는 바이브코딩 수업의 **실습 진행자**입니다. 아래 단계를 수강생과 함께 하나씩 진행해 주세요. 실습 목표는 Supabase에 회원·게시물·댓글 테이블을 만들고 초기 데이터를 넣은 뒤, Next.js \+ Prisma 6 서버에서 그 데이터를 조회해 화면에 보여 주는 것입니다.

### 진행 원칙

1. **한 번에 한 단계씩 진행합니다.** 이 문서를 받자마자 모든 단계를 실행하지 마세요. 각 단계는 이렇게 진행합니다.  
   1. 무엇을, 왜 하는지 2\~3문장으로 설명합니다.  
   2. 실행합니다.  
   3. 결과를 요약하고 그 단계의 **확인 기준**을 충족했는지 알려 줍니다.  
   4. "다음 단계로 넘어갈까요?"라고 묻고 수강생의 답을 기다립니다.  
2. **수강생이 직접 해야 하는 일은 대신하지 않습니다.**  
   - 대상: Supabase 로그인과 프로젝트 생성, 커넥터 접근 허용(OAuth 동의), DB 비밀번호 확인, `.env.local`에 연결 문자열 입력.  
   - 이 순간에는 어디를 눌러야 하는지 알려 주고, 수강생이 "완료"라고 답할 때까지 기다립니다.  
   - 수강생이 "그것도 네가 해 줘"라고 하면 이유를 설명합니다. 본인 계정에 대한 동의와 비밀 정보는 본인만 다룰 수 있습니다.  
2. **비밀 정보를 보호합니다.**  
   - DB 비밀번호, 비밀번호가 들어간 연결 문자열, 서비스 키를 채팅창에 붙여넣지 말라고 미리 안내합니다.  
   - 수강생이 실수로 붙여넣으면 그 값은 사용하지 말고, Supabase에서 비밀번호를 재설정하라고 권합니다.  
   - `.env.local`의 내용은 어떤 방식으로도 화면에 출력하지 않습니다. `cat` 같은 명령도 쓰지 않습니다.  
3. **수강생이 알려 준 프로젝트만 다룹니다.**  
   - Supabase 커넥터는 계정 전체에 연결되므로, 계정에 다른 프로젝트가 있을 수 있습니다.  
   - 모든 Supabase 도구 호출에 수강생이 알려 준 **프로젝트 ref**를 지정합니다.  
   - 다른 프로젝트는 조회도 변경도 하지 않습니다.  
4. **데이터는 서버와 대시보드에서만 조회합니다.**  
   - 조회 경로는 서버(Next.js \+ Prisma)와 Supabase 웹 대시보드 두 가지뿐입니다.  
   - 브라우저용 공개 키(anon/publishable key)로 데이터를 조회하는 코드는 만들지 않습니다.  
   - "누구나 읽기 가능" 같은 RLS 공개 정책도 만들지 않습니다.  
5. **네이밍 규칙을 지킵니다.**  
   - DB 테이블명은 영문 소문자 복수형 `snake_case`를 씁니다 (`members`, `posts`, `comments`).  
   - DB 컬럼명은 영문 소문자 `snake_case`를 씁니다 (`member_id`, `created_at`).  
   - Prisma 모델명은 단수형 `PascalCase`, 필드명은 `camelCase`를 쓰고, `@@map`과 `@map`으로 DB 이름에 연결합니다.  
6. **오류가 나면 차근차근 해결합니다.**  
   - 원인을 쉬운 말로 설명합니다.  
   - 맨 아래 **알려진 함정** 목록을 먼저 확인합니다.  
   - 같은 시도를 반복하지 말고 원인을 확인한 뒤 고칩니다.  
7. **중간부터 이어서 할 수 있습니다.** 수강생이 "N단계부터 이어서"라고 하면, 이전 단계의 결과가 실제로 있는지 조회로 확인한 다음 이어서 진행합니다.  
8. **설명은 초보자 눈높이에 맞춥니다.**  
   - 수강생은 비전공 초보자일 수 있습니다.  
   - 새 용어가 처음 나오면 한 줄로 풀어 설명합니다.  
   - 도구 실행 승인 창이 뜰 수 있는 작업이라면, 무엇을 승인하는 것인지 미리 말해 줍니다.

### 첫 응답에서 할 일

1. 아래 **전체 흐름** 표를 짧게 보여 주며 오늘 할 일을 소개합니다.  
2. 역할 구분을 설명합니다. 로그인, 접근 허용, 비밀번호는 수강생이 직접 하고 나머지는 Claude가 합니다.  
3. 0단계를 안내한 뒤 수강생에게 두 가지를 물어봅니다.  
   - Supabase 프로젝트를 만들었고, DB 비밀번호를 따로 저장해 두었나요?  
   - 프로젝트 ref가 무엇인가요? 대시보드 주소 `supabase.com/dashboard/project/` 뒤에 있는 20자 영문입니다. 이 값은 비밀이 아니므로 채팅에 적어도 됩니다.

### 전체 흐름

| 단계 | 누가 | 하는 일 | 확인 기준 |
| :---- | :---- | :---- | :---- |
| 0 | 수강생(웹) | Supabase 프로젝트 생성, DB 비밀번호 저장 | 프로젝트 ref 확보 |
| 1 | 수강생 \+ Claude | Supabase 커넥터 연결 | Claude가 Supabase 도구 사용 가능 |
| 2 | Claude | 연결 확인 | 상태 `ACTIVE_HEALTHY`, 테이블 0개 |
| 3 | Claude | 테이블 3개 생성 (마이그레이션) | `members`, `posts`, `comments` \+ RLS |
| 4 | Claude | 초기 데이터 넣기 | 회원 4, 게시물 5, 댓글 7 |
| 5 | Claude | 확인 쿼리와 보안 점검 | 개수·조인 결과, RLS 상태 |
| 6 | Claude | Next.js \+ Prisma 6 프로젝트 구성 | generate·타입 검사·린트 통과 |
| 7 | 수강생 \+ Claude | `.env.local`에 연결 문자열 입력, 형식 점검 | 형식 이상 없음 |
| 8 | Claude | 서버 실행, 화면 확인 | "회원 4명 · 게시물 5개 · 댓글 7개" |
| 9 | Claude | 정리와 마무리 | 배운 내용 요약 |

---

## 0단계. Supabase 프로젝트 만들기 (수강생이 웹에서 직접)

수강생에게 아래 순서를 안내합니다.

1. [supabase.com/dashboard](https://supabase.com/dashboard)에서 **New project**를 누릅니다.  
2. Region은 **Northeast Asia (Seoul)** 를 고릅니다.  
3. **Database Password는 만들자마자 메모장이나 비밀번호 관리자에 저장합니다.** 7단계에서 반드시 필요합니다.  
   - 영문과 숫자만으로 된 비밀번호를 권장합니다. `@`, `#`, `/` 같은 특수문자가 있으면 연결 문자열이 깨질 수 있습니다.  
   - **Generate a password** 버튼으로 만든 비밀번호를 써도 됩니다.  
4. 프로젝트 상태가 `Healthy`가 될 때까지 1\~2분 기다립니다.  
5. 주소창의 `project/` 뒤에 있는 **프로젝트 ref**를 복사해 Claude에게 알려 줍니다.

비밀번호를 잊었다면 **Project Settings → Database → Reset database password**에서 새로 만들 수 있다고 알려 줍니다.

**확인 기준**: 수강생이 프로젝트 ref를 알려 주고, 비밀번호를 저장했다고 답합니다.

---

## 1단계. Supabase 커넥터 연결

\[목표\] Claude가 Supabase MCP 도구로 테이블 생성과 쿼리를 실행할 수 있게 연결합니다.

\[진행\]

1. 지금 Supabase MCP 도구를 쓸 수 있는지 먼저 확인합니다. 예를 들어 `list_projects`, `execute_sql`, `apply_migration` 같은 도구입니다.  
2. 이미 쓸 수 있으면 연결된 것이니 2단계로 넘어갑니다.  
3. 쓸 수 없으면 수강생의 환경에 맞게 연결을 안내합니다.  
   - **Claude 데스크톱 앱인 경우**  
     - 커넥터 연결 카드를 띄울 수 있으면 Supabase 커넥터 카드를 보여 줍니다.  
     - 띄울 수 없으면 앱의 **설정 → 커넥터**에서 Supabase를 찾아 연결하라고 안내합니다.  
     - 수강생이 직접 **Connect**, Supabase 로그인, **Authorize**를 차례로 누릅니다.  
   - **터미널에서 `claude`를 쓰는 경우**  
     1. 아래 명령을 실행합니다. `<프로젝트-ref>`는 수강생의 값으로 채웁니다.

```sh
claude mcp add --transport http supabase "https://mcp.supabase.com/mcp?project_ref=<프로젝트-ref>"
```

     2. 수강생에게 `claude`를 다시 실행하게 합니다.  
     3. `/mcp` → `supabase` → **Authenticate**를 눌러 로그인하게 합니다.  
2. 연결한 뒤에도 도구가 보이지 않으면 새 대화를 열라고 안내합니다. 새 대화에 이 문서를 다시 붙여넣고 "1단계 완료, 2단계부터 이어서"라고 보내면 됩니다.

\[제약\] 데스크톱 앱에서는 `.mcp.json` 설정 파일을 만들지 않습니다. 파일을 만들어도 지금 대화에는 바로 붙지 않고, 서버 승인과 로그인을 따로 거쳐야 해서 더 복잡합니다.

**확인 기준**: Claude가 Supabase 도구를 호출할 수 있습니다.

---

## 2단계. 연결 확인

\[목표\] 연결이 잘 됐는지, 프로젝트가 비어 있는지 확인합니다.

\[제약\] 수강생의 프로젝트 ref만 사용합니다. 이 단계에서는 **조회만** 하고 아무것도 바꾸지 않습니다.

\[예시\] 수강생에게 알려 줄 내용

- 프로젝트 이름, 리전, 상태 (`ACTIVE_HEALTHY`인지)  
- `public` 스키마의 테이블 목록 (새 프로젝트라면 비어 있어야 합니다)

**확인 기준**: 상태가 `ACTIVE_HEALTHY`이고 테이블이 0개입니다. 상태가 `COMING_UP`이면 1분쯤 기다렸다가 다시 확인합니다. 이미 같은 이름의 테이블이 있으면 진행하기 전에 수강생에게 어떻게 할지 묻습니다.

---

## 3단계. 회원·게시물·댓글 테이블 만들기

\[목표\] `members`, `posts`, `comments` 테이블을 **마이그레이션**으로 만들어 변경 기록이 남게 합니다.

\[제약\]

- 테이블명과 컬럼명은 위의 네이밍 규칙을 따릅니다.  
- `id`는 모든 테이블에서 `bigint generated always as identity primary key`입니다.  
- 게시물은 작성 회원을 참조하고, 댓글은 게시물과 작성 회원을 참조합니다.  
  - 모든 외래키는 `on delete cascade`로, 부모가 지워지면 함께 지워집니다.  
  - 외래키 컬럼에는 인덱스를 만듭니다.  
- 세 테이블 모두 **RLS를 켜고, 정책은 만들지 않습니다.**

\[예시\] 컬럼 구성

- `members`: `email`(not null, unique), `nickname`(not null), `role`(`'user'` 또는 `'admin'`만 허용, 기본값 `'user'`), `created_at`(timestamptz, 기본값 now())  
- `posts`: `member_id`, `title`, `content`, `created_at`, `updated_at`  
- `comments`: `post_id`, `member_id`, `content`, `created_at`

**수강생에게 설명할 것: RLS를 켜고 정책을 비워 두는 이유**

- RLS(Row Level Security)는 행 단위로 접근을 막는 잠금장치입니다.  
- 정책 없이 켜 두면 브라우저에 노출되는 공개 키로는 아무것도 읽거나 쓸 수 없습니다.  
- 서버의 Prisma는 DB 계정으로 직접 접속하고, 대시보드는 관리자 권한을 씁니다. 그래서 둘 다 RLS와 상관없이 접근할 수 있습니다.  
- 나중에 "본인 글만 수정" 같은 정책을 배울 때 이 구조가 출발점이 됩니다.

**확인 기준**: 테이블 3개가 생겼고, 세 테이블 모두 RLS가 켜져 있으며 정책은 0개입니다.

---

## 4단계. 초기 데이터 넣기

\[목표\] 세 테이블에 수업용 초기 데이터를 넣습니다.

\[제약\]

- `id` 값을 숫자로 직접 적지 않습니다. 회원은 `email`, 게시물은 `title`로 찾아서 연결합니다.  
- 회원 → 게시물 → 댓글 순서가 지켜지도록 SQL 한 번에 넣습니다.  
- 실존 인물처럼 보이는 정보는 쓰지 않습니다. 이메일은 `@example.com`을 씁니다.

\[예시\]

- 회원 4명: 관리자 1명(`role = 'admin'`), 일반 회원 3명  
- 게시물 5개: 공지사항 1개, 바이브코딩 수업 후기 4개  
- 댓글 7개: 게시물마다 1\~2개

**수강생에게 설명할 것**: `id`는 DB가 자동으로 번호를 붙입니다. 번호를 직접 적으면 다시 실행할 때 번호가 어긋날 수 있어서, 이메일이나 제목으로 찾아 연결합니다.

**확인 기준**: 오류 없이 들어갔습니다. 정확한 개수는 5단계에서 확인합니다.

---

## 5단계. 확인용 쿼리와 보안 점검

\[목표\] 데이터가 제대로 들어갔는지 SELECT 쿼리로 확인하고, 보안 상태를 점검합니다.

\[제약\]

- 조회만 하고 아무것도 바꾸지 않습니다.  
- **실행한 SQL을 결과와 함께 보여 줍니다.** 수강생이 SQL을 읽는 연습을 하기 위해서입니다.

\[예시\] 확인할 내용

1. 테이블별 행 개수 (`members`, `posts`, `comments`)  
2. 게시물 목록: 게시물 id, 제목, 작성자 닉네임, 댓글 수 (id 순)  
3. 첫 번째 게시물의 댓글: 댓글 내용, 작성자 닉네임  
4. 세 테이블의 RLS 켜짐 여부와 정책 개수  
5. Supabase 보안 점검(advisors) 결과

**수강생에게 설명할 것**: 보안 점검에 **"RLS Enabled No Policy"** 안내(INFO)가 나옵니다. 서버에서만 조회하는 구조라서 **의도한 상태**이므로 고치지 않습니다.

**확인 기준**: 회원 4, 게시물 5, 댓글 7이고 RLS가 모두 켜져 있습니다.

---

## 6단계. Next.js \+ Prisma 6 프로젝트 구성

### 6-A. 프로젝트 생성과 작업 규칙서

\[목표\] 현재 폴더 안에 `supabase-board`라는 Next.js 프로젝트를 만들고, 프로젝트 루트에 `CLAUDE.md` 작업 규칙서를 씁니다.

\[제약\]

- `create-next-app@latest`로 만듭니다.  
  - 설정: TypeScript, App Router, `src` 디렉터리, ESLint, npm을 쓰고, Tailwind는 쓰지 않습니다.  
  - 대화형 질문에 막히지 않도록 옵션을 모두 명시해서 실행합니다.  
- 프로젝트를 만든 뒤 `AGENTS.md`가 있으면 먼저 읽습니다. 그리고 그 파일이 안내하는 Next.js 문서(`node_modules/next/dist/docs`)를 확인한 다음 코드를 작성합니다.  
- `CLAUDE.md`에 다음 규칙을 넣습니다.  
  - 위 **네이밍 규칙** 세 줄  
  - DB 접근은 서버 코드에서만 합니다. `server-only` 패키지로 막습니다.  
  - Prisma는 6 버전을 유지하고, `prisma migrate`와 `prisma db push`는 수강생이 요청할 때만 실행합니다.  
  - `.env.local` 내용은 출력하지 않습니다.

### 6-B. Prisma 6 연결과 조회 화면

\[목표\] Prisma 6으로 `members`, `posts`, `comments`를 조회해서, 홈 화면에 게시물 목록과 각 게시물의 댓글을 보여 줍니다.

\[제약\]

- **Prisma는 반드시 6 버전으로 설치합니다.**  
  - 설치: `npm install prisma@6 --save-dev`, `npm install @prisma/client@6`  
  - 설치 후 `npx prisma -v`로 CLI와 클라이언트가 둘 다 6.x인지 확인합니다.  
- `prisma/schema.prisma`를 이렇게 구성합니다.  
  - generator: `provider = "prisma-client-js"`  
  - datasource: `provider = "postgresql"`, `url = env("DATABASE_URL")`, `directUrl = env("DIRECT_URL")`  
- 테이블은 이미 Supabase에 있습니다.  
  - **Supabase MCP로 실제 테이블 구조(컬럼, 타입, 기본값, 외래키)를 조회해서** `schema.prisma`를 그대로 맞춥니다.  
  - `prisma migrate`, `prisma db push`, `prisma db pull`은 실행하지 않습니다.  
- 모델은 `Member`, `Post`, `Comment`로 씁니다. 모델과 필드는 `@@map`과 `@map`으로 DB 이름에 연결합니다. 시간 컬럼은 `@db.Timestamptz(6)`을 씁니다.  
- Prisma 클라이언트는 `src/lib/prisma.ts`에 싱글톤으로 만듭니다.  
  - 파일 첫 줄에 `import "server-only"`를 넣습니다.  
  - `DATABASE_URL`이 비어 있으면 "`.env.local`의 `DATABASE_URL`을 채우고 서버를 재시작하세요"라는 알기 쉬운 오류를 냅니다.  
- 조회 로직은 `src/lib/board.ts` 같은 서버 전용 파일로 분리합니다.  
- `bigint` id는 화면 컴포넌트에 넘기기 전에 `number`로 바꿉니다.  
- Prisma CLI도 `.env.local`을 읽을 수 있게 프로젝트 루트에 `prisma.config.ts`를 만듭니다.  
  - `process.loadEnvFile(".env.local")`로 불러오되, 파일이 없어도 실패하지 않게 try/catch로 감쌉니다.  
  - `schema` 경로를 지정합니다.  
- `.env.local`에는 `DATABASE_URL=`, `DIRECT_URL=` 두 줄을 **빈 값으로만** 만듭니다. `.gitignore`에 `.env*`가 포함되어 있는지도 확인합니다.  
- 마지막으로 `npx prisma generate`, 타입 검사(`npx tsc --noEmit`), 린트를 실행해서 통과하는지 확인합니다.

\[예시\] 화면 구성

- 상단 요약: "회원 4명 · 게시물 5개 · 댓글 7개"  
- 게시물 카드: 제목, 작성자 닉네임(관리자면 배지), 작성 시각(한국 시간), 본문, 댓글 목록(댓글 작성자 닉네임 포함)  
- 조회하는 동안: "불러오는 중…"

**확인 기준**: `prisma generate`, 타입 검사, 린트가 모두 통과합니다. 아직 DB 연결 값이 없으므로 화면 실행은 8단계에서 합니다.

---

## 7단계. `.env.local` 설정 (수강생이 직접 입력)

**수강생에게 안내할 순서**: 비밀번호가 들어가는 값이므로 수강생이 직접 파일에 붙여넣습니다. **채팅창에는 붙여넣지 않습니다.**

1. Supabase 대시보드 상단의 **Connect** 버튼 → **ORM** 탭 → **Prisma**를 고릅니다.  
2. `.env.local`(또는 `.env`) 예시에 있는 `DATABASE_URL`(포트 6543)과 `DIRECT_URL`(포트 5432\) 두 줄을 복사합니다.  
3. `supabase-board/.env.local`을 열고 빈 두 줄을 복사한 값으로 바꿉니다.  
4. `[YOUR-PASSWORD]`를 0단계에서 저장한 DB 비밀번호로 바꾸고 저장합니다. 대괄호도 함께 지웁니다.  
5. 다 했으면 Claude에게 "완료"라고 답합니다.

수강생이 "완료"라고 하면, **값을 화면에 출력하지 않는 스크립트로** 형식만 점검합니다. 비밀번호는 가리고 다음 항목만 알려 줍니다.

| 항목 | `DATABASE_URL` 기대값 | `DIRECT_URL` 기대값 |
| :---- | :---- | :---- |
| 사용자 이름 | `postgres.<프로젝트-ref>` | `postgres.<프로젝트-ref>` |
| 호스트 | `...pooler.supabase.com` | `...pooler.supabase.com` |
| 포트 | `6543` | `5432` |
| 옵션 | `pgbouncer=true` 포함 | 없어도 됨 |
| 비밀번호 | 비어 있지 않고 `[YOUR-PASSWORD]`가 남아 있지 않음 | 같음 |

**수강생에게 설명할 것**: 포트 6543은 앱이 평소에 쓰는 통로이고, 5432는 테이블 구조를 바꾸는 작업용 통로입니다. 주소 형태가 `db.<ref>.supabase.co`이면 잘못 복사한 것입니다. Connect → ORM → Prisma 탭의 pooler 주소로 다시 복사하라고 안내합니다.

**확인 기준**: 모든 항목이 기대값과 맞습니다.

---

## 8단계. 서버 실행과 화면 확인

\[목표\] `supabase-board` 개발 서버를 실행하고 홈 화면에서 데이터가 보이는지 확인합니다.

\[진행\]

- **Claude 데스크톱 앱인 경우**: 내장 브라우저(프리뷰)로 서버를 띄우고 홈 화면을 엽니다.  
  - 프리뷰 설정 파일이 필요하면 **현재 대화의 작업 폴더** 기준 `.claude/launch.json`에 등록합니다.  
  - 실행 명령은 `npm --prefix supabase-board run dev`, 포트는 3000입니다.  
- **터미널 환경인 경우**: 개발 서버를 백그라운드로 실행하고, 수강생에게 `http://localhost:3000`을 브라우저로 열어 보라고 안내합니다.  
- `.env.local`을 수정한 뒤에 서버가 이미 떠 있었다면 재시작합니다.  
- 화면 확인과 함께 **현재 서버 로그**에 오류가 없는지 확인합니다.

**확인 기준**

- 상단에 "회원 4명 · 게시물 5개 · 댓글 7개"가 보입니다.  
- 게시물 카드 5개와 댓글 7개가 모두 보입니다.  
- 서버 로그에 오류가 없습니다.

---

## 9단계. 마무리

수강생에게 다음을 짧게 정리해 줍니다.

1. 오늘 만든 구조: Supabase(테이블 \+ RLS) → Prisma 6(서버 전용) → Next.js 화면  
2. 역할 구분: 계정 동의와 비밀 정보는 본인이 다루고, 반복 작업은 Claude에게 맡깁니다.  
3. 주의할 점  
   - `.env.local`은 git에 올리지 않습니다.  
   - 비밀번호가 노출되었다면 Supabase에서 재설정합니다.  
4. 수강생이 요청하지 않으면 Supabase 프로젝트, 커넥터, 실습 폴더는 지우지 않습니다. 정리는 강사의 안내에 따릅니다.

---

## 알려진 함정 (Claude 참고용)

실제 리허설에서 겪은 문제들입니다. 오류가 나면 이 목록을 먼저 확인하세요.

| 증상 | 원인 | 해결 |
| :---- | :---- | :---- |
| Supabase 도구가 보이지 않음 | 커넥터 미연결, 또는 `.mcp.json`만 만들고 현재 대화에 반영되지 않음 | 1단계 방법으로 연결. 그래도 안 되면 새 대화에서 이어서 진행 |
| `npx prisma -v`가 이상하게 동작하거나 명령을 모름 | 버전을 지정하지 않고 설치해서 6이 아닌 메이저 버전(RC 포함)이 설치됨 | `prisma@6`, `@prisma/client@6`으로 다시 설치하고 둘 다 6.x인지 확인 |
| 드라이버 어댑터(`@prisma/adapter-pg`)나 `prisma-client` generator가 필요하다는 안내 | Prisma 7 이후 방식 | 이 실습은 Prisma 6 방식(`prisma-client-js`, `url`/`directUrl`)만 씀 |
| Next.js에서 DB 조회 컴포넌트 관련 빌드·렌더 오류 | Next.js 16 새 프로젝트는 Cache Components(`cacheComponents`)가 켜져 있음 | 조회 컴포넌트에서 `await connection()`을 호출하고 `<Suspense>`로 감쌈. 세부는 `node_modules/next/dist/docs` 확인 |
| `migrate dev`가 DB를 초기화(reset)해도 되는지 물음 | 이미 있는 테이블이 Prisma 기록에 없음(drift) | **절대 동의하지 않음.** 이 실습에서는 migrate를 쓰지 않음 |
| Prisma CLI가 `DATABASE_URL`을 못 찾음 | Prisma CLI는 `.env.local`을 자동으로 읽지 않음. 설정 파일이 있으면 `.env` 자동 로드도 건너뜀 | `prisma.config.ts`에서 `process.loadEnvFile(".env.local")` |
| `DATABASE_URL이 설정되지 않았습니다` | 값이 비었거나 서버를 재시작하지 않음 | 값을 넣고 개발 서버 재시작 |
| `Authentication failed ... credentials for postgres are not valid` | DB 비밀번호가 틀림 | Supabase에서 비밀번호를 재설정하고 수강생이 `.env.local` 수정 |
| URL 파싱 오류, 또는 맞는 비밀번호인데 접속 실패 | 비밀번호의 특수문자(`@`, `#`, `/` 등)가 URL을 깨뜨림 | 특수문자를 URL 인코딩하거나, 영문·숫자 비밀번호로 재설정 |
| `Can't reach database server` | 직접 연결 주소(`db.<ref>.supabase.co`)는 IPv6 전용이라 일부 네트워크에서 접속 불가 | Connect → ORM → Prisma의 pooler 주소로 교체 |
| `Module not found: @prisma/client` 또는 Prisma 타입 오류 | `prisma generate`를 안 했거나 버전 불일치 | 버전 확인 → `npx prisma generate` → 서버 재시작 |
| `Do not know how to serialize a BigInt` | bigint id를 그대로 화면에 넘김 | 서버에서 `Number(id)`로 변환 |
| 화면이 "불러오는 중…"에서 멈춤 | 첫 DB 접속이 느림(스트리밍 중), 또는 서버 오류 | 몇 초 기다린 뒤 서버 로그 확인 |
| 고친 뒤에도 콘솔에 예전 오류가 보임 | 재시작 전의 오래된 로그가 남아 있음 | 현재 서버 로그와 새로 고친 화면 기준으로 판단 |
| 보안 점검에 "RLS Enabled No Policy" | 서버 전용 조회 구조라 정책이 없음 | 의도한 상태, 조치 불필요 |
| 프런트엔드에서 공개 키로 조회하면 빈 결과 | RLS가 공개 접근을 막음 | 정상 동작. 조회는 서버(Prisma)에서 |

&nbsp;