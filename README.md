# monthly-azeso

맛집 탐방 소모임 **AZESO**의 방문 기록 블로그.

- **프론트엔드**: Next.js (App Router) + Tailwind, 정적 export(`output: 'export'`) → Cloudflare Pages
- **CMS**: Sanity (헤드리스). 콘텐츠는 빌드 시점에 가져와 정적 페이지로 렌더링
- **편집기**: Sanity Studio (`*.sanity.studio`)

## 구조 (sibling 모노레포)

```
monthly-azeso/
├─ site/     # Next.js 프론트엔드 (Cloudflare Pages 루트)
└─ studio/   # Sanity Studio (콘텐츠 편집기 + 스키마)
```

## 환경변수

프로젝트별 설정(projectId, dataset 등)은 레포에 커밋하지 않고 `.env`에서 로드합니다. 각 디렉터리의 `.env.example`을 복사해 채우세요.

- `site/.env.local` ← `site/.env.example` (`NEXT_PUBLIC_SANITY_*`, `NEXT_PUBLIC_KAKAO_MAP_KEY`)
- `studio/.env` ← `studio/.env.example` (`SANITY_STUDIO_*`)

CI/호스팅에서는 같은 값을 각 플랫폼의 환경변수(GitHub Actions Variables, Cloudflare Pages 환경변수)로 넣습니다.

### 카카오맵 (선택)

`NEXT_PUBLIC_KAKAO_MAP_KEY`가 설정돼 있으면 후기 상세 페이지에 `위치` 주소로 핀을 찍은 지도가 나옵니다. 키가 없거나 주소를 찾지 못하면 지도 링크만 보입니다.

지도를 누르면 카카오맵의 가게 페이지가 열립니다. 링크를 따로 입력하지 않고, 페이지를 열 때 `위치` 주소 근처에서 후기 제목(가게 이름)과 맞는 가게를 찾아 연결합니다. 찾지 못하면 가게 이름 검색으로 연결합니다.

1. [카카오 개발자 콘솔](https://developers.kakao.com)에서 앱을 만들고 **카카오맵 → 사용 설정**을 켭니다.
2. **JavaScript 키**에 JavaScript SDK 도메인을 등록합니다: 실제 사이트 주소, `http://localhost:3000`
3. 키를 `site/.env.local`과 Cloudflare Pages 환경변수에 넣고 다시 빌드합니다.

등록하지 않은 도메인(Cloudflare 미리보기 등)에서는 지도가 나오지 않습니다. 좌표는 저장하지 않고 페이지를 열 때 주소에서 변환합니다(카카오 정책상 API 결과를 저장할 수 없음).

## 로컬 개발

```bash
# 프론트엔드  → http://localhost:3000
cd site && npm install && npm run dev

# Studio(편집기) → http://localhost:3333
cd studio && npm install && npm run dev
```

> dev 서버는 매 요청마다 Sanity에서 데이터를 새로 가져오므로, Studio 편집이 즉시 반영됩니다. (프로덕션은 정적이라 재빌드가 필요 — 아래 참고)

## 배포

세 가지가 **독립적으로** 배포됩니다.

### 1. 콘텐츠(글) — 배포 불필요

Studio에서 저장/발행하면 Sanity 클라우드에 즉시 반영됩니다. 별도 배포 작업이 없습니다. (단, 정적 프론트엔드에 보이게 하려면 아래 재빌드가 필요)

### 2. 프론트엔드(블로그) — Cloudflare Pages (정적)

- **Cloudflare Pages 설정**: 루트 디렉터리 `site`, 빌드 명령 `npm run build`, **출력 디렉터리 `out`**
- **환경변수**: `NEXT_PUBLIC_SANITY_PROJECT_ID`, `NEXT_PUBLIC_SANITY_DATASET`, `NEXT_PUBLIC_KAKAO_MAP_KEY`(선택)
- 정적 사이트라 **글을 고쳐도 재빌드 전엔 반영되지 않습니다.** 자동 반영하려면:
  - Cloudflare Pages에서 **Deploy Hook URL** 생성
  - Sanity `manage` → API → Webhooks 에 등록 → 글 발행 시 자동 재빌드

### 3. Studio(편집기) — GitHub Actions 자동 배포

스키마·도구 등 **Studio 코드를 바꿨을 때만** 재배포가 필요합니다(콘텐츠 편집과 무관). `studio/` 변경이 main에 합쳐지면 [`.github/workflows/deploy-studio.yml`](.github/workflows/deploy-studio.yml)이 `sanity deploy`를 실행합니다. Actions 탭의 **Deploy Studio → Run workflow**로 수동 실행도 가능합니다.

필요한 설정 (Settings → Secrets and variables → Actions):

| 종류 | 이름 | 값 |
|---|---|---|
| Secret | `SANITY_AUTH_TOKEN` | sanity.io/manage → 프로젝트 → API → Tokens에서 **Deploy Studio** 권한으로 발급 |
| Variable | `SANITY_STUDIO_DEPLOY_APP_ID` | 배포 대상 앱 ID (권장) |
| Variable | `SANITY_STUDIO_HOSTNAME` | 앱 ID 대신 호스트네임 (예: `azeso` → `https://azeso.sanity.studio`) |

- 앱 ID와 호스트네임 중 **하나는 반드시** 있어야 합니다. 둘 다 있으면 앱 ID가 우선입니다.
- 호스트네임을 잘못 넣으면 Studio가 새로 하나 생기니 주의하세요.
- 프로젝트 ID/dataset은 사이트 빌드용 `NEXT_PUBLIC_SANITY_*` 변수를 재사용합니다.
- `autoUpdates: true`는 Sanity 프레임워크만 자동 갱신하며, 우리가 만든 스키마/도구 변경은 위 배포로 반영됩니다.

로컬에서 직접 배포할 때 (`studio/.env` 필요, `npx sanity login` 으로 로그인):

```bash
cd studio
npm run deploy        # = sanity deploy
```
