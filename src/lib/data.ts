// 규칙에 쓰는 데이터. 대상: ELLT학과 2023·2024학번, 이중전공 경영학부.
// 실제 자료 (출처는 아래 sources): 졸업학점 배분, ELLT 과목명·학점·전공필수, 경영 전공필수 10과목,
//   교양필수 구성(19학점), 학점포기 공고, 장학 성적심사 안내, 교내장학 성적기준.
// 2차 출처 (팀 확인 필요): 국가장학금 성적기준 — 한국장학재단 원문 페이지를 열지 못해 대학 공지의 인용을 따랐습니다.
// 가상 자료: 교양 선택 과목명·학점, '컴퓨팅사고'·'핵심인문기초' 과목명(영역만 실제),
//   경영 전공선택 과목의 학점(3학점으로 가정), 예시 학생의 수강 내역과 성적.
// 아직 반영하지 않은 규정: ELLT BLS 트랙(언어공학 21학점), 영어대 교류·교직 과목의 이론 인정, 편입생 규정,
//   학교 공통 졸업요건(등록 횟수, 평점평균, 외국어인증).
// 판정하지 않고 '확인 필요'로 두는 것: 경영대학 졸업요건(5개 중 택 1) — 서류로 확인하는 요건.
// 2023·2024학번은 위 출처들이 같은 기준(2015~2024, 18~24학번)을 적용하므로 규칙을 나누지 않았습니다.
import type { Area, CatalogCourse, CourseGroup, Curriculum, Grade, Profile, Source } from "./rules";

const CHECKED = "2026-11-11";
const VERSION = "v0.3";

const src = (title: string, url: string | null, evidence: string): Source => ({
  title, url, evidence, checked: CHECKED, version: VERSION,
});

type Row = [id: string, name: string];
const list = (area: Area, credits: number, required: boolean, rows: Row[], group?: CourseGroup): CatalogCourse[] =>
  rows.map(([id, name]) => ({ id, name, credits, area, required, ...(group && { group }) }));

export const CURRICULUM: Curriculum = {
  credits: { total: 134, major: 54, majorSingle: 70, double: 42, liberal: 32 },
  liberalAreas: [
    { group: "software", label: "소프트웨어 기초 영역", min: 3 },
    { group: "core", label: "핵심인문기초 영역", min: 2 },
  ],
  // ELLT 1전공 BA 트랙 (18~24학번): 전공 학점 중 이론 34, 실용 12 이상
  majorTrack: { theory: 34, practical: 12 },
  // 경영통계학은 비즈니스통계학·비즈니스데이터분석으로 대체 이수 가능
  substitutes: { "biz-stat": ["biz-bstat", "biz-bda"] },
  english: [
    { test: "flex", label: "FLEX", min: 610 },
    { test: "toeic", label: "TOEIC", min: 805 },
    { test: "toefl", label: "TOEFL iBT", min: 4.5 },
    { test: "toefl-old", label: "TOEFL iBT (개정 전)", min: 94 },
    { test: "ielts", label: "IELTS", min: 6.5 },
  ],
  sources: {
    credits: src(
      "졸업이수학점 (서울캠퍼스 2015~2024학년도 입학생)",
      "https://www.hufs.ac.kr/hufs/11373/subview.do",
      "모든대학(사범대학, AI융합대학 제외) — 이중전공: 전공 54, 이중전공 42, 교양 32 / 전공심화(단일전공): 전공 70, 교양 32 / 졸업학점 합계 134",
    ),
    majorRequired: src(
      "[필독] 전공필수 교과목, 이론/실용 학점, 공인 영어 시험 졸업 기준 (ELLT학과)",
      "https://ellt.hufs.ac.kr/bbs/ellt/929/67355/artclView.do",
      "18 ~ 24학번: 고급영어문법(1)(2), Critical Writing(1)(2), 언어공학개론, 영어학개론(1)",
    ),
    majorTrack: src(
      "[필독] 전공필수 교과목, 이론/실용 학점, 공인 영어 시험 졸업 기준 (ELLT학과)",
      "https://ellt.hufs.ac.kr/bbs/ellt/929/67355/artclView.do",
      "ELLT학과 1전공 BA트랙: 전공 54 학점(전공심화의 경우 70학점) 중 이론 과목 최소 34 학점 이상 이수 및 실용 과목 최소 12 학점 이상 이수 — 실용영어과목 2학점이며, 이를 제외한 모든 과목은 3학점. 언어학이론 및 언어공학 과목은 모두 이론 학점으로 인정",
    ),
    english: src(
      "[필독] 전공필수 교과목, 이론/실용 학점, 공인 영어 시험 졸업 기준 (ELLT학과)",
      "https://ellt.hufs.ac.kr/bbs/ellt/929/67355/artclView.do",
      "[공인 영어 시험 졸업 기준] (편입생, 전과생, 재입학생 등 모두 해당) 아래 중 택1 — FLEX 610점 이상, TOEIC 805점 이상, TOEFL IBT 4.5점(개정 전 94점) 이상, IELTS 6.5점 이상",
    ),
    doubleCondition: src(
      "[공지] (수정) 졸업요건 안내 (경영학부, 2023.9.27)",
      "https://biz.hufs.ac.kr/bbs/biz/1382/145934/artclView.do",
      "경영학부 졸업을 위해 아래의 요건 중 하나를 충족하여야 한다. (5개 졸업요건 중 택 1) (이중전공 포함이며, 부전공 해당 x)",
    ),
    doubleRequired: src(
      "[최종] 경영대학 졸업요건 충족을 위한 필수이수과목 변경 안내 (2025.3.10)",
      "https://biz.hufs.ac.kr/bbs/biz/1382/221324/artclView.do",
      "변경 전 (24학번까지 적용) 전공필수 교과목(10과목): 경영학원론, 기초재무회계(구 회계원리), 경영통계학, 운영관리, 마케팅관리, 조직행동, 재무관리, 중급재무회계(1)(구 재무회계(1)), 국제경영론, 경영정보학개론 (경영통계학은 비즈니스데이터분석, 비즈니스통계학 中 대체 이수) … 2025년 1학기에 경영학 이중 전공 시험에 합격한 23학번 학생의 경우, 기존과 동일 (전공필수 10과목)하게 적용",
    ),
    liberalRequired: src(
      "교양필수이수학점 (영어대학 등)",
      "https://www.hufs.ac.kr/hufs/11374/subview.do",
      "미네르바인문(1)·(2), 대학외국어1·2: 필수(총 12학점) / 소프트웨어 기초: 필수(최소 3학점 이수) / 핵심인문기초: 필수(최소 2학점 이수) / 신입생세미나, HUFS Career: 필수(총 2학점) — 전체교양학점 중 교양필수 19학점 + 선택 13학점 수강",
    ),
    national: src(
      "국가장학금 Ⅰ유형 성적기준 (한국장학재단) — 재단 원문 확인 필요",
      "https://www.kosaf.go.kr/",
      "직전학기 12학점 이상 이수자로 100점 만점의 80점 이상 성적을 획득한 자. 단, 성적이 70~80점 미만인 경우 C학점 경고제 후 2회까지만 수혜 가능 (대학 공지에 인용된 재단 기준)",
    ),
    campus: src(
      "교내장학 수혜 최소 요건 및 성적 기준 (최종 업데이트 2025.9.1)",
      "https://www.hufs.ac.kr/hufs/11393/subview.do",
      "정규 8학기 이내 재학생, 직전 정규학기 성적 기준. 성적우수: 직전 정규학기 14학점 이상, 평점평균 3.5 이상 / 면학·학과(부)장 특별·가족·고시·학생자치: 직전 정규학기 12학점 이상, 평점평균 2.0 이상",
    ),
    forfeit: src(
      "[공통] 학점포기제 변경 공고 (2026-2학기부터 적용)",
      "https://www.hufs.ac.kr/bbs/hufs/2181/257740/artclView.do",
      "학점 포기는 총 6학점 이내에서 가능하다. 학점포기는 등록학기 3회 이상의 유효한 성적이 있는 재학생에 한하여 신청할 수 있다. 제외 대상: 이미 재수강하여 성적을 취득한 교과목, 학점인정을 통해 외부기관에서 취득한 성적, 편입생의 경우 전적대학 성적에서 인정받은 학점",
    ),
    scholarship: src(
      "[공통] 학점포기제 시행에 따른 장학 성적심사방식 안내 (2026.6.18)",
      "https://www.hufs.ac.kr/bbs/hufs/2182/258155/artclView.do",
      "장학대상학기의 직전학기 이수과목의 학점 포기 시 — 국가장학금 성적심사: 포기한 과목의 이수학점은 제외, 평점은 포함하여 심사. 교내장학금 성적심사: 학점포기 전 이수학점과 성적으로 심사. 교외장학금 성적심사: 교외장학기관의 내부 규정 및 선발 요건에 따라 상이",
    ),
  },
  catalog: [
    // ELLT 전공필수 (18~24학번)
    ...list("major", 3, true, [
      ["ellt-gram1", "고급영어문법(1)"],
      ["ellt-gram2", "고급영어문법(2)"],
      ["ellt-ling1", "영어학개론(1)"],
      ["ellt-le", "언어공학개론"],
    ], "theory"),
    ...list("major", 2, true, [
      ["ellt-cw1", "Critical Writing (1)"],
      ["ellt-cw2", "Critical Writing (2)"],
    ], "practical"),
    // ELLT 실용영어: 2학점
    ...list("major", 2, false, [
      ["ellt-ir1", "Intensive Reading (1)"],
      ["ellt-ir2", "Intensive Reading (2)"],
      ["ellt-ise1", "Interacting in Spoken English (1)"],
      ["ellt-ise2", "Interacting in Spoken English (2)"],
      ["ellt-ora1", "Becoming a Great Orator (1)"],
      ["ellt-ora2", "Becoming a Great Orator (2)"],
      ["ellt-bc1", "Business Communication (1)"],
      ["ellt-bc2", "Business Communication (2)"],
      ["ellt-crw1", "Critical Reading and Writing (1)"],
      ["ellt-crw2", "Critical Reading and Writing (2)"],
      ["ellt-deb1", "Debating in English (1)"],
      ["ellt-deb2", "Debating in English (2)"],
      ["ellt-jrw1", "Journalism Reading and Writing (1)"],
      ["ellt-jrw2", "Journalism Reading and Writing (2)"],
      ["ellt-rw1", "Research Writing (1)"],
      ["ellt-rw2", "Research Writing (2)"],
    ], "practical"),
    // ELLT 언어학이론·언어공학: 3학점
    ...list("major", 3, false, [
      ["ellt-ling2", "영어학개론(2)"],
      ["ellt-prog1", "영어데이터 처리를 위한 프로그래밍(1)"],
      ["ellt-prog2", "영어데이터 처리를 위한 프로그래밍(2)"],
      ["ellt-morph", "영어형태론"],
      ["ellt-syn", "영어구문론"],
      ["ellt-phon", "영어음성학"],
      ["ellt-phono", "영어음운론"],
      ["ellt-sem", "영어의미론"],
      ["ellt-hist", "영어사"],
      ["ellt-cl", "컴퓨터와 영어학"],
      ["ellt-stat", "영어데이터분석을 위한 통계"],
      ["ellt-eda", "영어데이터분석"],
      ["ellt-ml", "영어분석을 위한 기계학습"],
      ["ellt-pe", "언어모델을 위한 프롬프트 엔지니어링"],
      ["ellt-soc", "영어와사회"],
      ["ellt-cog", "영어와인지"],
      ["ellt-disc", "영어와담화"],
      ["ellt-sla", "언어습득론"],
      ["ellt-al", "응용언어학"],
      ["ellt-psy", "심리언어학"],
      ["ellt-nlp", "실용자연어처리"],
      ["ellt-anlp", "응용자연어처리"],
      ["ellt-sp", "실용음성처리"],
      ["ellt-db", "영어와 데이터베이스"],
      ["ellt-cap", "언어공학캡스톤디자인"],
    ], "theory"),
    // 경영 전공필수 10과목 (24학번까지, 이중전공생 포함): 30학점 → 과목당 3학점
    ...list("double", 3, true, [
      ["biz-intro", "경영학원론"],
      ["biz-stat", "경영통계학"],
      ["biz-acc", "기초재무회계"],
      ["biz-acc2", "중급재무회계(1)"],
      ["biz-mkt", "마케팅관리"],
      ["biz-ob", "조직행동"],
      ["biz-fin", "재무관리"],
      ["biz-om", "운영관리"],
      ["biz-ib", "국제경영론"],
      ["biz-mis", "경영정보학개론"],
    ]),
    // 경영 전공선택 (과목명은 실제, 학점은 3학점으로 가정)
    ...list("double", 3, false, [
      ["biz-bstat", "비즈니스통계학"],
      ["biz-bda", "비즈니스데이터분석"],
      ["biz-cb", "소비자행동"],
      ["biz-hr", "인적자원관리"],
      ["biz-inv", "투자론"],
      ["biz-str", "전략경영"],
      ["biz-mr", "마케팅리서치"],
      ["biz-cost", "원가회계"],
    ]),
    // 교양필수: 정해진 과목 (실제). 대학외국어 id는 이전 예시 데이터와 맞추려고 그대로 둡니다.
    ...list("liberal", 3, true, [
      ["lib-min1", "미네르바인문(1) 읽기와 쓰기"],
      ["lib-min2", "미네르바인문(2) 읽기와 토의·토론"],
      ["lib-lang", "대학외국어1"],
      ["lib-phil", "대학외국어2"],
    ]),
    ...list("liberal", 1, true, [
      ["lib-fresh", "신입생세미나"],
      ["lib-career", "HUFS Career"],
    ]),
    // 교양필수: 영역 최소학점 (영역은 실제, 과목명은 가상)
    ...list("liberal", 3, false, [["lib-ct", "컴퓨팅사고"]], "software"),
    ...list("liberal", 2, false, [["lib-write", "핵심인문기초 (예시 과목)"]], "core"),
    // 교양 선택 (과목명·학점 가상)
    ...list("liberal", 3, false, [
      ["lib-stat", "통계의 이해"],
      ["lib-hist", "세계사의 이해"],
      ["lib-econ", "경제학의 이해"],
    ]),
    ...list("liberal", 2, false, [
      ["lib-art", "예술과 삶"],
      ["lib-eco", "기후와 환경"],
    ]),
  ],
};

const t = (semester: number, rows: [string, Grade][]) => rows.map(([id, grade]) => ({ id, grade, semester }));

// 시연 시나리오: 24학번 ELLT · 이중전공 경영 · 6학기 성적 확정 · 직전 학기 13학점, 평점 3.0.
// 장학팀 안내의 예시(13학점/평점 3.0에서 2학점 D0 과목 포기)와 같은 숫자가 나오도록 맞췄습니다.
export const DEMO_COURSE = "ellt-cw2";
export const DEMO_PROFILE: Profile = {
  major: "ELLT학과",
  doubleMajor: "경영학부",
  entryYear: 2024,
  forfeitedCredits: 0,
  nationalScore: 85,
  courses: [
    ...t(1, [["ellt-gram1", "B+"], ["ellt-ling1", "B0"], ["ellt-cw1", "A0"], ["lib-min1", "A0"], ["lib-fresh", "A+"], ["lib-ct", "B+"], ["lib-lang", "A0"]]),
    ...t(2, [["ellt-gram2", "B0"], ["ellt-ling2", "B+"], ["ellt-ir2", "A0"], ["lib-min2", "A0"], ["lib-phil", "B0"], ["lib-stat", "C+"], ["lib-career", "A0"]]),
    ...t(3, [["ellt-prog1", "B+"], ["ellt-ora1", "A0"], ["biz-intro", "B+"], ["biz-acc", "C+"], ["lib-hist", "B+"], ["lib-econ", "B0"]]),
    ...t(4, [["ellt-prog2", "B0"], ["ellt-morph", "B+"], ["ellt-bc2", "A0"], ["biz-stat", "B0"], ["biz-ob", "B+"], ["lib-art", "A0"], ["lib-eco", "B+"]]),
    ...t(5, [["ellt-syn", "B+"], ["ellt-phon", "A0"], ["biz-mkt", "B0"], ["biz-fin", "C+"], ["lib-write", "B+"]]),
    ...t(6, [["ellt-sem", "A+"], ["ellt-phono", "B+"], ["biz-acc2", "B0"], ["ellt-deb2", "C0"], ["ellt-cw2", "D0"]]),
  ],
};

export const AREA_LABEL = { major: "1전공", double: "이중전공", liberal: "교양" } as const;
export const courseType = (c: CatalogCourse) =>
  c.area === "liberal" ? "교양" : `${AREA_LABEL[c.area]} ${c.required ? "필수" : "선택"}`;
