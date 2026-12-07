# 바이브코딩 게시판 (Supabase + Prisma + Vercel Blob)

Next.js(App Router)와 Supabase로 만든 수업용 게시판입니다.

- 회원가입·로그인: Supabase Auth (이메일 + 비밀번호)
- 데이터: Supabase Postgres를 서버에서 Prisma 6으로만 조회·저장
- 게시물 이미지·첨부파일: Vercel Blob (서울 리전 `icn1`, public 스토어)
- 운영 주소: https://8day.vercel.app

## 기능

- 게시물 목록: 제목, 작성자, 요약, 첫 이미지 썸네일, 💬 댓글 수, 📎 첨부 개수
- 게시물 상세: 본문(문단 + 이미지), 첨부파일 내려받기 목록, 댓글
- 글쓰기·수정 (로그인한 회원, 본인 글만 수정·삭제)
  - 이미지가 바로 보이는 에디터(TipTap)
  - 이미지를 고르거나, 붙여넣거나, 끌어다 놓으면 업로드가 끝나기 전부터 흐린 미리보기가 보이고, 끝나면 실제 주소로 바뀝니다.
  - 이미지는 마우스로 끌어서 옮기거나, 에디터 아래 "본문 이미지 순서" 목록의 ↑ ↓ ✕ 버튼으로 옮기거나 뺄 수 있습니다.
  - 이미지가 아닌 파일을 에디터에 끌어다 놓거나 "📎 파일 첨부" 버튼으로 고르면 첨부파일로 올라갑니다.
- 파일 정리: 글을 수정할 때 본문에서 빠진 이미지와 지운 첨부파일, 글을 삭제할 때 모든 파일을 Blob에서도 지웁니다. (실패해도 글 작업은 계속합니다)

### 업로드 규칙

| 구분 | 형식 | 크기 | 개수 |
| --- | --- | --- | --- |
| 본문 이미지 | JPG, PNG, GIF, WEBP, AVIF | 10MB 이하 | 본문 10000자 안에서 |
| 첨부파일 | 모든 형식 | 50MB 이하 | 글당 10개 |

규칙은 `src/lib/upload-rules.ts` 한 곳에 있고, 브라우저(미리 검사)와 서버(실제 검사)가 같은 값을 씁니다.

### 동작 방식

1. 브라우저가 `@vercel/blob/client`의 `upload()`로 파일을 Blob에 **직접** 올립니다. (파일이 우리 서버를 거치지 않아 큰 파일도 괜찮습니다)
2. 그 전에 `/api/upload`(`src/app/api/upload/route.ts`)가 **로그인한 회원에게만** 짧게 쓰는 업로드 토큰을 발급합니다. 경로는 `posts/`로 시작해야 하고, 파일 이름 뒤에 임의의 글자를 붙여(`addRandomSuffix`) 덮어쓰기를 막습니다.
3. 글을 저장하면 서버 액션이
   - 본문의 줄바꿈(`\r\n`)을 `\n`으로 통일하고 10000자 이하인지 확인합니다.
   - 첨부파일(hidden JSON 필드)의 형식과 "이 프로젝트 스토어의 주소인지"를 확인해 `post_attachments` 테이블에 저장합니다.

### 본문 저장 형식

HTML이 아니라 텍스트로 저장합니다. 사용자는 이 형식을 볼 일이 없고, 에디터가 알아서 바꿉니다.

```text
첫째 문단
![사진 설명](https://<스토어ID>.public.blob.vercel-storage.com/posts/images/photo-AbC123.jpg)
둘째 문단
```

- 문단은 한 줄씩, 이미지는 `![설명](Blob 주소)` 한 줄입니다.
- 화면에 그릴 때는 **Vercel Blob 공개 주소만** 이미지로 보여 주고, 나머지는 글자 그대로 보여 줍니다.

## 설정 방법

### 1. 환경변수 (`.env.local`)

`.env.example`을 참고해 아래 값을 채웁니다. (`.env.local`은 커밋하지 않습니다)

| 이름 | 설명 |
| --- | --- |
| `DATABASE_URL` | Supabase → Connect → ORM → Prisma의 연결 풀러 주소 (6543 포트, `pgbouncer=true`) |
| `DIRECT_URL` | 같은 화면의 직접 연결 주소 (5432 포트) |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase 프로젝트 주소 |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase publishable 키 (로그인에만 씀) |
| `BLOB_READ_WRITE_TOKEN` | Vercel Blob 스토어의 읽기·쓰기 토큰 |

### 2. Vercel Blob 스토어

1. Vercel 대시보드 → Storage → Create → Blob, 리전 `icn1`(서울), 접근 public으로 만들고 이 프로젝트에 연결합니다.
2. 연결하면 생기는 `BLOB_READ_WRITE_TOKEN`은 **Sensitive(Secret)** 형식으로 Production·Preview에 둡니다. 일반 형식으로 두면 Vercel이 `readable-secret` 경고를 띄웁니다.
   ```bash
   vercel env add BLOB_READ_WRITE_TOKEN --environment production,preview --sensitive < 토큰파일
   ```
3. 로컬에서는 `.env.local`에 `BLOB_READ_WRITE_TOKEN` 한 줄만 추가합니다. (`vercel env pull`은 파일 전체를 덮어쓰므로 쓰지 않습니다)

### 3. 첨부파일 테이블

Supabase SQL Editor에서 `prisma/add-post-attachments.sql`을 실행합니다. (RLS는 켜고 정책은 만들지 않습니다. 앱은 서버에서 Prisma로만 접근합니다)
`prisma migrate`나 `prisma db push`는 쓰지 않고, 스키마를 고친 뒤에는 `npx prisma generate`만 실행합니다.

### 4. 실행

```bash
npm install
npm run dev     # http://localhost:3000
npm run build   # prisma generate && next build
```

## 배포

이 폴더는 별도 GitHub 레포(`8day`)의 루트로 내보내 Vercel에 배포합니다. `main` 브랜치에 푸시하면 Vercel이 운영 배포를 만듭니다.
