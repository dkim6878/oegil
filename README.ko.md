# 외길 (Oegil)

[English README](README.md)

한국외대 학부생을 위한 학사 결정 시뮬레이터. 학점포기 같은 선택이 졸업요건과 장학금에 어떤 영향을 주는지 신청 전에 보여줍니다.

지금은 **시연 시나리오를 가상 데이터로 눌러 볼 수 있는 시제품**입니다. AI 상담은 미리 정해 둔 답변이고(숫자는 규칙 코드가 계산), 장학 공고는 가상 예시 3건입니다.

## 팀원 시작하기

코드는 GitHub 저장소 https://github.com/dkim6878/oegil 에 있습니다. 누구나 볼 수 있고, 직접 고치려면 초대가 필요합니다.

### 처음 한 번

1. [github.com](https://github.com)에서 계정을 만들고 아이디를 개발 담당에게 보냅니다. 초대 메일이 오면 수락합니다.
2. [Node.js LTS](https://nodejs.org)와 [Git](https://git-scm.com/downloads)을 설치합니다.
3. 터미널에서 아래를 차례로 실행합니다.

```bash
git clone https://github.com/dkim6878/oegil.git
cd oegil
npm install
npm run dev
```

브라우저에서 http://localhost:3000 이 열리면 준비가 끝난 것입니다.

### 작업할 때마다

```bash
git switch main && git pull        # 1. 최신 코드 받기
git switch -c 내이름/할-일          # 2. 내 작업 공간(브랜치) 만들기
# ... 코드를 고칩니다 ...
npm test && npm run build          # 3. 깨진 곳이 없는지 확인
git add -A && git commit -m "무엇을 바꿨는지 한 줄"
git push -u origin HEAD            # 4. GitHub에 올리기
```

올린 뒤 GitHub 저장소 페이지에서 **Compare & pull request**를 눌러 합치기 요청(PR)을 만들고, 다른 팀원 한 명이 본 뒤 **Merge**합니다. Claude Code를 쓴다면 "새 브랜치에서 작업하고 PR 올려 줘"라고 하면 위 과정을 대신 해 줍니다.

### 지킬 것

- **`main`에 바로 올리지 않습니다.** `main`은 공유 사이트에 나가는 코드입니다. 항상 브랜치 → PR → 합치기 순서로 합니다.
- **같은 화면을 두 사람이 동시에 고치지 않습니다.** 아래 표에 담당을 적고 시작합니다.
- **비밀번호와 API 키는 `.env.local`에만 둡니다.** 코드, 커밋, 채팅에 넣지 않습니다. 이 파일은 저장소에 올라가지 않으므로 각자 `.env.example`을 복사해서 만듭니다.
- **규칙(`src/lib/rules.ts`)이나 정답표가 바뀌면 PR에 꼭 적습니다.** 학사 규정 담당이 확인한 뒤 합칩니다.

| 담당 화면 | 파일 | 담당자 |
|---|---|---|
| 첫 화면·정보 입력 | `src/app/page.tsx` | |
| 졸업요건 | `src/app/results/` | |
| 학점포기 | `src/app/forfeit/` | |
| 장학금 | `src/app/scholarships/` | |
| AI 상담 | `src/app/chat/` | |
| 규칙·데이터 | `src/lib/` | |
| 공용 화면 조각 | `src/components/` | |

## 내 컴퓨터에서 실행하기

Node.js 22.13 이상이 필요합니다.

```bash
npm install
npm run dev
```

브라우저에서 http://localhost:3000 을 엽니다. 첫 화면의 **예시 학생으로 둘러보기**를 누르면 시연 시나리오가 바로 채워집니다.

```bash
npm test        # 규칙 계산이 정답표와 맞는지 확인
npm run lint    # 코드 검사
npm run build   # 배포용 빌드
```

팀 검수 화면(`/admin`)을 쓰려면 `.env.example`을 `.env.local`로 복사하고 `ADMIN_PASSWORD`를 정합니다.

## 폴더 구조

| 위치 | 내용 |
|---|---|
| `src/lib/rules.ts` | 규칙 계산 (졸업요건, 학점포기, 장학 심사). 화면과 AI는 이 결과를 설명만 합니다. |
| `src/lib/rules.test.ts` | 규칙 테스트. 시연 시나리오와 정답표가 그대로 나오는지 확인합니다. |
| `src/lib/cases.ts` | 정답표용 가상 학생들 |
| `src/lib/scholarships.ts` | 장학 공고 조건 비교 (조건 일치 / 추가 확인 필요 / 일부 조건 미충족) |
| `src/lib/scan.ts`, `src/lib/ocr.ts` | 사진으로 과목 담기. `ocr.ts`가 캡처 속 글자를 **기기 안에서** 읽고(Tesseract.js), `scan.ts`가 우리가 아는 과목을 찾습니다. 학생이 고른 과목만 담습니다. |
| `src/lib/server/notices-db.ts` | 공고 저장소 (SQLite 파일 `data/oegil.db`, 저장소에 올라가지 않음) |
| `src/app/api/notices/` | 공고 API. 승인된 공고는 누구나 읽고, 등록·승인은 검수 비밀번호가 필요합니다. |
| `수동 정보 수집 필요 목록.docx` | 사람이 직접 해야 하는 일 목록. `npm run manual-tasks`로 다시 만듭니다. |
| `정답표/` | 팀이 확인하는 정답표(CSV)와 확인 방법. 규칙이 바뀌면 `npx vitest run -u`로 다시 만듭니다. |
| `src/lib/data.ts` | 교육과정, 출처, 예시 학생. **어떤 값이 실제이고 어떤 값이 가상인지 파일 맨 위에 적혀 있습니다.** |
| `src/lib/boo.ts` | BooPose 매핑. 상황별 공식 포즈와 움직임을 여기서 바꿉니다. |
| `src/lib/profile.ts` | 학생 프로필을 브라우저(localStorage)에만 저장합니다. |
| `src/components/` | Boo, 상태 배지, 카드, 근거 보기 등 공용 화면 조각 |
| `src/app/` | 화면: `/` 입력, `/results` 졸업요건, `/forfeit` 학점포기 미리 보기, `/scholarships` 맞춤 장학금, `/chat` AI 상담, `/admin` 팀 검수 화면 |
| `src/app/globals.css` | 디자인 토큰 (한국외대 공식 색상) |
| `public/boo/` | 공식 Boo 이미지 (`360/`은 공식 360° 이미지). 수정하지 않고 그대로 사용합니다. |
| `src/lib/motion.ts` | 움직임 설정 (스프링, 던지는 속도 계산) |

## 원칙

- 계산은 규칙이 하고, AI는 설명만 합니다.
- 확실하지 않으면 "확인 필요"로 보여줍니다. 잘못된 "충족"은 0건이 목표입니다.
- 결과마다 근거 문장, 원문 링크, 마지막 확인일, 규칙 버전을 보여줍니다.
- 학생 정보는 브라우저 밖으로 나가지 않습니다.

## Boo 캐릭터 사용

- 지식출판콘텐츠원 안내에 따라 화면마다 `Boo©한국외국어대학교 지식출판콘텐츠원`을 표기합니다.
- 그림은 변형하지 않습니다. 위치 이동, 회전판(공식 360° 이미지 넘기기), 같은 비율의 크기 변화만 씁니다.
- 규정: https://press.hufs.ac.kr/page.php?pgid=boo_02
