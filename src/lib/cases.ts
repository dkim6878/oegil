// 정답표용 가상 학생들. 예시 학생(24학번 ELLT · 이중전공 경영 · 6학기)을 조금씩 바꿔서 만듭니다.
// 팀이 각 사례의 답을 확인하면, 확인된 답이 규칙의 기준이 됩니다.
import { DEMO_PROFILE } from "./data";
import type { Grade, Profile, TakenCourse } from "./rules";

export type ForfeitCase = { id: string; group: string; who: string; profile: Profile; course: string };
export type GradCase = { id: string; who: string; profile: Profile };

const base = DEMO_PROFILE;
const edit = (patch: Partial<Profile>): Profile => ({ ...base, ...patch });
/** 과목 하나의 정보를 바꿉니다 */
const change = (id: string, patch: Partial<TakenCourse>, courses = base.courses) =>
  courses.map((c) => (c.id === id ? { ...c, ...patch } : c));
const without = (ids: string[], courses = base.courses) => courses.filter((c) => !ids.includes(c.id));
const plus = (rows: [string, Grade, number][], courses = base.courses): TakenCourse[] => [
  ...courses,
  ...rows.map(([id, grade, semester]) => ({ id, grade, semester })),
];
const upTo = (semester: number) => base.courses.filter((c) => c.semester <= semester);

export const FORFEIT_CASES: ForfeitCase[] = [
  // ── 직전 학기 과목 포기: 국가·교내 장학 결과가 갈리는 경우
  { id: "F01", group: "직전 학기 과목", who: "예시 학생 (직전 학기 13학점 · 평점 3.00 · 학교 산출 성적 85점)", profile: base, course: "ellt-cw2" },
  { id: "F02", group: "직전 학기 과목", who: "예시 학생, 전공선택 2학점 과목", profile: base, course: "ellt-deb2" },
  { id: "F03", group: "직전 학기 과목", who: "예시 학생, 이중전공 전공필수 3학점 과목", profile: base, course: "biz-acc2" },
  { id: "F04", group: "직전 학기 과목", who: "예시 학생, 성적이 좋은(A+) 과목", profile: base, course: "ellt-sem" },
  {
    id: "F05", group: "직전 학기 과목", who: "직전 학기 15학점 (2학점 과목을 하나 더 들음)",
    profile: edit({ courses: plus([["ellt-jrw2", "B0", 6]]) }), course: "biz-acc2",
  },
  {
    id: "F06", group: "직전 학기 과목", who: "직전 학기 딱 12학점",
    profile: edit({ courses: plus([["ellt-jrw2", "B0", 6]], without(["biz-acc2"])) }), course: "ellt-cw2",
  },
  {
    id: "F07", group: "직전 학기 과목", who: "직전 학기 11학점 (포기 전부터 12학점 미달)",
    profile: edit({ courses: without(["ellt-deb2"]) }), course: "ellt-cw2",
  },
  // ── 과거 학기 과목 포기
  { id: "F08", group: "과거 학기 과목", who: "예시 학생, 3학기에 들은 이중전공 전공필수", profile: base, course: "biz-acc" },
  { id: "F09", group: "과거 학기 과목", who: "예시 학생, 1학기에 들은 교양필수", profile: base, course: "lib-min1" },
  // ── 신청 가능 여부
  { id: "F10", group: "신청 가능 여부", who: "이미 4학점 포기함 (2학점 더하면 딱 6학점)", profile: edit({ forfeitedCredits: 4 }), course: "ellt-cw2" },
  { id: "F11", group: "신청 가능 여부", who: "이미 5학점 포기함", profile: edit({ forfeitedCredits: 5 }), course: "ellt-cw2" },
  { id: "F12", group: "신청 가능 여부", who: "이미 4학점 포기함, 3학점 과목", profile: edit({ forfeitedCredits: 4 }), course: "biz-acc2" },
  { id: "F13", group: "신청 가능 여부", who: "재수강으로 취득한 과목", profile: edit({ courses: change("ellt-cw2", { retake: true }) }), course: "ellt-cw2" },
  { id: "F14", group: "신청 가능 여부", who: "편입생, 전적대학에서 인정받은 과목", profile: edit({ courses: change("lib-min1", { transferred: true }) }), course: "lib-min1" },
  { id: "F15", group: "신청 가능 여부", who: "등록 2학기 학생 (1~2학기만 다님)", profile: edit({ courses: upTo(2) }), course: "lib-stat" },
  { id: "F16", group: "신청 가능 여부", who: "등록 3학기 학생 (딱 3학기)", profile: edit({ courses: upTo(3) }), course: "biz-acc" },
  {
    id: "F17", group: "신청 가능 여부", who: "F학점을 받은 과목 (직전 학기 15학점 수강, 그중 2학점 F)",
    profile: edit({ courses: change("ellt-deb2", { grade: "F" }, plus([["ellt-jrw2", "B0", 6]])) }), course: "ellt-deb2",
  },
  // ── 확실하지 않으면 '확인 필요'
  { id: "F18", group: "확인 필요로 처리", who: "학교 산출 성적을 입력하지 않음", profile: edit({ nationalScore: undefined }), course: "ellt-cw2" },
  { id: "F19", group: "확인 필요로 처리", who: "학교 산출 성적 75점 (70~80점 사이)", profile: edit({ nationalScore: 75 }), course: "ellt-deb2" },
  { id: "F20", group: "확인 필요로 처리", who: "학교 산출 성적 65점", profile: edit({ nationalScore: 65 }), course: "ellt-cw2" },
  {
    id: "F21", group: "확인 필요로 처리", who: "7학기를 마친 학생 (다음 학기가 졸업학기)",
    profile: edit({ courses: plus([["ellt-le", "B+", 7], ["biz-om", "B0", 7], ["biz-ib", "B+", 7], ["biz-mis", "A0", 7], ["ellt-rw1", "C0", 7]]) }),
    course: "ellt-rw1",
  },
  // ── 범위 확인
  {
    id: "F22", group: "범위 확인", who: "이중전공을 하지 않는 학생 (직전 학기 12학점)",
    profile: edit({ doubleMajor: null, courses: plus([["ellt-jrw2", "B0", 6]], base.courses.filter((c) => !c.id.startsWith("biz-"))) }),
    course: "ellt-phono",
  },
  { id: "F23", group: "범위 확인", who: "23학번 (24학번과 같은 규정인지 확인)", profile: edit({ entryYear: 2023 }), course: "ellt-cw2" },
];

export const GRAD_CASES: GradCase[] = [
  { id: "G01", who: "예시 학생 (24학번 · 이중전공 경영 · 6학기)", profile: base },
  { id: "G02", who: "23학번 (24학번과 같은 규정인지 확인)", profile: edit({ entryYear: 2023 }) },
  { id: "G03", who: "이중전공을 하지 않는 학생", profile: edit({ doubleMajor: null, courses: base.courses.filter((c) => !c.id.startsWith("biz-")) }) },
  { id: "G04", who: "Critical Writing (2)를 F학점 받음", profile: edit({ courses: change("ellt-cw2", { grade: "F" }) }) },
  { id: "G05", who: "교양필수 중 HUFS Career와 소프트웨어 기초 영역을 안 들음", profile: edit({ courses: without(["lib-career", "lib-ct"]) }) },
  {
    id: "G06", who: "편입생, 1~2학기 교양 4과목을 전적대학 학점으로 인정받음",
    profile: edit({ courses: ["lib-min1", "lib-min2", "lib-lang", "lib-phil"].reduce((cs, id) => change(id, { transferred: true }, cs), base.courses) }),
  },
  { id: "G08", who: "예시 학생, TOEIC 780점 입력", profile: edit({ english: { test: "toeic", score: 780 } }) },
  { id: "G09", who: "예시 학생, TOEIC 850점 입력", profile: edit({ english: { test: "toeic", score: 850 } }) },
  {
    id: "G10", who: "경영통계학 대신 비즈니스통계학을 들은 학생",
    profile: edit({ courses: plus([["biz-bstat", "B0", 4]], without(["biz-stat"])) }),
  },
  {
    id: "G07", who: "8학기까지 다녀서 모든 요건을 채운 학생",
    profile: edit({
      courses: plus([
        ["ellt-le", "B+", 7], ["ellt-hist", "B0", 7], ["ellt-cl", "A0", 7], ["biz-om", "B0", 7], ["biz-ib", "B+", 7], ["biz-mis", "A0", 7],
        ["ellt-stat", "B+", 8], ["ellt-eda", "B0", 8], ["biz-cb", "B+", 8], ["biz-hr", "A0", 8], ["biz-inv", "B0", 8], ["biz-str", "B+", 8],
      ]),
    }),
  },
];
