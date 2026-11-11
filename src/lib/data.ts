// 프로토타입용 데이터.
// 실제 자료: 졸업학점 배분(134/54/42/32), ELLT 18~24학번 전공필수 6과목, 경영 과목명 대부분.
// 가상 자료: 학점 수, 교양·ELLT 선택 과목명, '경영학개론'(실제 과목명은 경영학원론),
//           이중전공 전공필수를 4과목으로 둔 것 — 참가신청서의 시연 시나리오를 그대로 따랐습니다.
import type { CatalogCourse, Curriculum, Grade, Profile, Source } from "./rules";

const CHECKED = "2026-11-11";
const VERSION = "시제품 v0";

const src = (title: string, url: string | null, evidence: string): Source => ({
  title, url, evidence, checked: CHECKED, version: VERSION,
});

const c = (id: string, name: string, credits: number, area: CatalogCourse["area"], required = false): CatalogCourse => ({
  id, name, credits, area, required,
});

export const CURRICULUM: Curriculum = {
  credits: { total: 134, major: 54, double: 42, liberal: 32 },
  sources: {
    credits: src(
      "졸업이수학점 (서울캠퍼스 2015~2024학년도 입학생)",
      "https://www.hufs.ac.kr/hufs/11373/subview.do",
      "모든대학 이중전공: 전공 54, 이중전공 42, 교양 32, 졸업학점 합계 134",
    ),
    majorRequired: src(
      "[필독] 전공필수 교과목, 이론/실용 학점, 공인 영어 시험 졸업 기준 (ELLT학과)",
      "https://ellt.hufs.ac.kr/bbs/ellt/929/67355/artclView.do",
      "18 ~ 24학번: 고급영어문법(1)(2), Critical Writing(1)(2), 언어공학개론, 영어학개론(1)",
    ),
    doubleRequired: src(
      "경영대학 세부전공·필수과목 안내",
      "https://biz.hufs.ac.kr/biz/7867/subview.do",
      "가상 예시예요. 이중전공자에게 적용되는 필수과목은 팀 검수 후 반영해요.",
    ),
    forfeit: src(
      "학점포기제 변경 공고 (2026.6.12)",
      null,
      "2026-2학기부터 등록학기 3회 이상 재학생이 총 6학점 이내에서 신청할 수 있고, 전공필수·교양필수 과목도 포기할 수 있어요. (요약 — 원문 문장으로 교체 예정)",
    ),
    scholarship: src(
      "학점포기 관련 장학 성적심사 안내 (2026.6.18)",
      null,
      "직전 학기 과목을 포기하면 국가장학금은 포기한 과목의 이수학점은 빼고 성적은 포함해 심사하고, 교내장학금은 포기 전 학점과 성적으로 심사해요. (요약 — 원문 문장으로 교체 예정)",
    ),
  },
  catalog: [
    // ELLT 전공필수 (실제)
    c("ellt-gram1", "고급영어문법(1)", 3, "major", true),
    c("ellt-gram2", "고급영어문법(2)", 3, "major", true),
    c("ellt-cw1", "Critical Writing(1)", 2, "major", true),
    c("ellt-cw2", "Critical Writing(2)", 2, "major", true),
    c("ellt-ling1", "영어학개론(1)", 3, "major", true),
    c("ellt-le", "언어공학개론", 3, "major", true),
    // ELLT 전공선택 (과목명 가상)
    c("ellt-ling2", "영어학개론(2)", 3, "major"),
    c("ellt-phon", "영어음성음운론", 3, "major"),
    c("ellt-syn", "영어통사론", 3, "major"),
    c("ellt-debate", "영어토론실습", 2, "major"),
    c("ellt-sem", "영어의미론", 3, "major"),
    c("ellt-corpus", "코퍼스언어학", 3, "major"),
    c("ellt-socio", "사회언어학", 3, "major"),
    c("ellt-psycho", "심리언어학", 3, "major"),
    c("ellt-nlp", "자연어처리입문", 3, "major"),
    c("ellt-disc", "영어담화분석", 3, "major"),
    c("ellt-prag", "영어화용론", 3, "major"),
    // 경영 이중전공
    c("biz-intro", "경영학개론", 2, "double", true),
    c("biz-acc", "기초재무회계", 3, "double", true),
    c("biz-ob", "조직행동", 3, "double", true),
    c("biz-mkt", "마케팅관리", 3, "double", true),
    c("biz-mis", "경영정보학개론", 3, "double"),
    c("biz-fin", "재무관리", 3, "double"),
    c("biz-ib", "국제경영론", 3, "double"),
    c("biz-cb", "소비자행동", 2, "double"),
    c("biz-nego", "협상론", 2, "double"),
    c("biz-om", "운영관리", 3, "double"),
    // 교양 (과목명·학점 가상)
    c("lib-min1", "미네르바인문(1) 읽기와 쓰기", 3, "liberal"),
    c("lib-min2", "미네르바인문(2) 읽기와 토의·토론", 3, "liberal"),
    c("lib-fresh", "신입생세미나", 1, "liberal"),
    c("lib-ct", "컴퓨팅사고", 3, "liberal"),
    c("lib-lang", "언어와 문화", 3, "liberal"),
    c("lib-phil", "철학의 이해", 3, "liberal"),
    c("lib-stat", "통계의 이해", 3, "liberal"),
    c("lib-career", "진로설계", 1, "liberal"),
    c("lib-hist", "세계사의 이해", 3, "liberal"),
    c("lib-econ", "경제학의 이해", 3, "liberal"),
    c("lib-art", "예술과 삶", 2, "liberal"),
    c("lib-eco", "기후와 환경", 2, "liberal"),
    c("lib-write", "글쓰기 클리닉", 2, "liberal"),
  ],
};

const t = (semester: number, rows: [string, Grade][]) => rows.map(([id, grade]) => ({ id, grade, semester }));

// 시연 시나리오: 24학번 ELLT · 이중전공 경영 · 6학기 성적 확정 · 직전 학기 13학점, 평점 3.0
export const DEMO_PROFILE: Profile = {
  major: "ELLT학과",
  doubleMajor: "경영학부",
  entryYear: 2024,
  forfeitedCredits: 0,
  nationalScore: 85,
  courses: [
    ...t(1, [["ellt-gram1", "B+"], ["ellt-cw1", "A0"], ["ellt-ling1", "B0"], ["lib-min1", "A0"], ["lib-fresh", "A+"], ["lib-ct", "B+"], ["lib-lang", "A0"]]),
    ...t(2, [["ellt-gram2", "B0"], ["ellt-cw2", "B+"], ["ellt-ling2", "B+"], ["lib-min2", "A0"], ["lib-phil", "B0"], ["lib-stat", "C+"], ["lib-career", "A0"]]),
    ...t(3, [["ellt-phon", "B+"], ["ellt-syn", "B0"], ["ellt-debate", "A0"], ["biz-acc", "C+"], ["lib-hist", "B+"], ["lib-econ", "B0"]]),
    ...t(4, [["ellt-sem", "B+"], ["ellt-corpus", "A0"], ["biz-ob", "B0"], ["biz-mis", "B+"], ["lib-art", "A0"], ["lib-eco", "B+"]]),
    ...t(5, [["ellt-socio", "B+"], ["ellt-psycho", "B0"], ["ellt-nlp", "A0"], ["biz-fin", "C+"], ["biz-cb", "B0"], ["lib-write", "B+"]]),
    ...t(6, [["ellt-disc", "A0"], ["ellt-prag", "B+"], ["biz-ib", "B+"], ["biz-nego", "C0"], ["biz-intro", "D0"]]),
  ],
};

export const AREA_LABEL = { major: "1전공", double: "이중전공", liberal: "교양" } as const;
export const courseType = (c: CatalogCourse) =>
  c.area === "liberal" ? "교양" : `${AREA_LABEL[c.area]} ${c.required ? "필수" : "선택"}`;
