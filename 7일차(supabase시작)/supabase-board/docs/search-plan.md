# 게시물 검색·필터·정렬·페이지 계획

> 상태: **구현 완료.** 카테고리 컬럼은 Supabase에 적용했습니다. (2026-12-09)
> 구현하면서 계획과 달라진 점 두 가지:
> 1. 검색은 Prisma `contains`가 아니라 `strpos(lower(...))` SQL을 씁니다. `contains`는 검색어의 `%`·`_`를 LIKE 와일드카드로 그대로 넘겨서 `%`만 검색해도 모든 글이 나왔습니다. (`src/lib/board.ts`)
> 2. `Suspense`의 `key` 대신 검색 폼에 `key`를 줍니다. `cacheComponents` 설정에서는 `searchParams`를 `Suspense` 안쪽에서만 읽을 수 있기 때문입니다.

## 1. 범위

- 검색 대상: 게시물 **제목**, 게시물 **내용**. 댓글은 검색하지 않습니다.
- 검색 조건 창에서 **제목만 / 내용만 / 제목+내용** 중 고릅니다.
- 검색어 **하이라이트는 하지 않습니다.**
- 조건에 맞는 글이 없으면 "조건에 맞는 게시물이 없습니다"를 띄우고, **조건 초기화** 버튼을 보여 줍니다.

## 2. URL 쿼리로 조건 관리 (화면 임시 상태 사용 안 함)

| 파라미터 | 값 | 기본값 | 비고 |
|---|---|---|---|
| `q` | 검색어 (앞뒤 공백 제거, 최대 100자) | 없음 | 비어 있으면 검색 안 함 |
| `field` | `title` / `content` / `all` | `all` | 검색 조건 창. **요청 목록에 없던 파라미터를 추가** `[결정 필요: 이름]` |
| `category` | `자유` / `등반` | 없음(전체) | 허용 목록에 없는 값은 무시 |
| `sort` | `latest` / `oldest` / `title` | `latest` | `[결정 필요: 정렬 종류]` |
| `page` | 1 이상 정수 | `1` | 잘못된 값은 1, 마지막 페이지 초과 시 마지막 페이지로 보정 |
| `page_size` | 1~50 정수 | `10` | 50 초과는 50, 잘못된 값은 10 |

- 모든 값은 서버에서 **허용 목록·범위로 검증**한 뒤 쓰고, 기본값은 URL에 쓰지 않습니다. (`/` 주소가 깔끔하게 유지됨)
- Prisma 조회는 파라미터 바인딩이라 SQL 주입 위험이 없습니다.

## 3. page 초기화 규칙

- 검색어·검색 조건(`field`)·`category`·`sort`·`page_size`가 바뀌면 `page`는 1로 되돌립니다.
- 방법: 조건 폼은 `method="get"`이고 **폼에 `page` 필드를 넣지 않습니다.** 폼을 제출하면 새 주소에 `page`가 빠지므로 자동으로 1페이지가 됩니다.
- 페이지 이동 링크만 `page`를 붙이고, 나머지 조건은 그대로 유지합니다.
- **확정:** 셀렉트(`category`, `sort`, `page_size`)를 바꿔도 바로 조회하지 않고, **"검색" 버튼을 눌러야** 조회됩니다. 그래서 클라이언트 컴포넌트 없이 서버 렌더링 폼 하나로 충분합니다.

## 4. DB: category 컬럼 추가

- 현재 `posts`에는 `category`가 없어 **함께 추가**합니다.
- 규칙(CLAUDE.md)에 맞춰 `prisma migrate` / `db push`는 쓰지 않고, 첨부파일 때처럼 `prisma/add-post-category.sql`을 만들어 Supabase SQL Editor에서 한 번 실행합니다.
- 컬럼: `category text not null default '자유'` + CHECK 제약으로 허용 값만 저장. 기존 글은 모두 기본값으로 채워집니다.
- **확정:** 카테고리 값은 `자유`, `등반` 두 개입니다. 필터에는 "전체"(조건 없음)가 추가로 보이고, 글쓰기·글수정에서는 두 값 중 하나를 고릅니다. 기존 글은 모두 `자유`가 됩니다.
- 필터에 쓰는 인덱스: `(category, id desc)`.
- 이어서 `schema.prisma`에 `category` 필드를 추가하고 `npx prisma generate`를 실행합니다.
- 글쓰기·글수정 폼에 카테고리 선택을 추가합니다. (`post-form.tsx`, `lib/posts.ts`의 입력 검사와 저장 함수, `actions.ts`, 수정 화면의 초기값)

## 5. 서버 조회 (`lib/board.ts`)

- 조건을 하나의 `where` 객체로 만들고, **목록 조회와 전체 개수 조회에 같은 `where`를 써서 `Promise.all`로 동시에 실행**합니다.
  - 목록: `findMany({ where, orderBy, skip: (page-1)*pageSize, take: pageSize })`
  - 개수: `count({ where })`
- `totalPages = max(1, ceil(total / pageSize))`. 요청한 `page`가 `totalPages`보다 크면 마지막 페이지로 보정합니다.
- `where`
  - `field=title` → `title contains q`
  - `field=content` → `content contains q`
  - `field=all` → 둘을 `OR`
  - 대소문자를 구분하지 않는 부분 일치입니다. (`strpos(lower(title), lower(q)) > 0`) 한글은 Postgres 전문검색이 맞지 않아 이 방식을 씁니다.
  - `category`가 있으면 `AND category = ...`
- 정렬: 항상 `id desc`를 마지막 기준으로 붙여 페이지 사이에 순서가 흔들리지 않게 합니다. 제목순은 `title asc, id desc`.
- `bigint` id는 `number`로 바꿔서 화면에 넘깁니다. `lib/board.ts`는 `server-only`를 유지합니다.

## 6. 화면 (`app/page.tsx`)

- 검색 조건 영역: 검색 조건 선택(제목/내용/제목+내용) + 검색어 입력 + 카테고리(전체/자유/등반) + 정렬 + 페이지당 개수 + **검색 버튼**. 버튼을 눌러야 조회됩니다.
- 요약: 조건이 있으면 `검색 결과 N개`, 없으면 지금처럼 전체 게시물·댓글 개수.
- 목록은 지금처럼 **제목만** 보여 줍니다. 하이라이트는 없습니다.
- 페이지 이동: 이전/다음 + 페이지 번호. 모든 링크가 현재 조건을 유지합니다.
- 결과 0건
  - 조건이 걸려 있으면: "조건에 맞는 게시물이 없습니다." + **조건 초기화** 버튼(`/`로 이동해 모든 쿼리를 한 번에 비움)
  - 조건 없이 글이 아예 없으면: 기존 "아직 게시물이 없습니다."
- `Suspense`에 조건 문자열을 `key`로 주어 조건이 바뀔 때 로딩 표시가 다시 나오게 합니다.

## 7. 구현 전 확인

- 이 프로젝트의 Next는 일반 버전과 다르므로 `node_modules/next/dist/docs/`에서 `searchParams`(비동기 여부) 처리 방식을 먼저 읽습니다.
- Prisma `contains`가 `%`, `_`를 와일드카드가 아닌 일반 문자로 다루는지 실제로 확인합니다.
- 검색 쿼리(`ILIKE '%q%'`)는 인덱스를 못 타지만 현재 규모에서는 충분합니다. 글이 많아지면 `pg_trgm` GIN 인덱스를 고려합니다.

## 8. 작업 순서(안)

1. `add-post-category.sql` 작성 → Supabase에서 실행 → `schema.prisma` 수정 → `prisma generate`
2. 글쓰기·글수정에 카테고리 선택 추가
3. 쿼리 파라미터 검증 함수 + `getBoard` 조건 조회(목록·개수 동시 실행)
4. 조건 폼, 페이지 이동, 0건 화면, 조건 초기화 버튼
5. 확인: 조건 조합, 경계값(`page`·`page_size`), `%`·`_` 입력, 0건, 조건 변경 시 1페이지 복귀
