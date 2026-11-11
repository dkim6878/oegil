// 규칙 계산: 순수 함수만 둡니다. 화면·AI는 여기 결과를 설명만 합니다.

export type Grade = "A+" | "A0" | "B+" | "B0" | "C+" | "C0" | "D+" | "D0" | "F";
export type Area = "major" | "double" | "liberal";
export type Status = "ok" | "warn" | "fail" | "check" | "info";

export type Source = {
  title: string;
  url: string | null; // null = 원문 링크를 아직 못 받음
  evidence: string;
  checked: string; // 마지막 확인일
  version: string; // 규칙 버전
};

export type CatalogCourse = {
  id: string;
  name: string;
  credits: number;
  area: Area;
  required: boolean;
};

export type TakenCourse = {
  id: string;
  grade: Grade;
  semester: number; // 1 = 첫 학기
  retake?: boolean; // 재수강으로 취득
  transferred?: boolean; // 전적대학·외부 인정학점
};

export type Profile = {
  major: string;
  doubleMajor: string | null;
  entryYear: number;
  courses: TakenCourse[];
  forfeitedCredits: number; // 이미 포기한 학점
  nationalScore?: number; // 학교가 산출한 100점 만점 성적 (학생 입력)
};

export type Curriculum = {
  catalog: CatalogCourse[];
  credits: { total: number; major: number; double: number; liberal: number };
  sources: Record<"credits" | "majorRequired" | "doubleRequired" | "forfeit" | "scholarship", Source>;
};

export const GRADE_POINTS: Record<Grade, number> = {
  "A+": 4.5, A0: 4.0, "B+": 3.5, B0: 3.0, "C+": 2.5, C0: 2.0, "D+": 1.5, D0: 1.0, F: 0,
};

export const FORFEIT_CAP = 6; // 총 6학점 이내
export const FORFEIT_MIN_SEMESTERS = 3; // 등록학기 3회 이상
export const NATIONAL_MIN_CREDITS = 12;
// shortcut: 성적 기준은 학자금 지원구간마다 다름(장학팀 안내). 구간 입력을 받게 되면 구간별 기준으로 교체
export const NATIONAL_MIN_SCORE = 80;

type Joined = TakenCourse & CatalogCourse;

function join(profile: Profile, cur: Curriculum): Joined[] {
  return profile.courses.flatMap((t) => {
    const c = cur.catalog.find((c) => c.id === t.id);
    return c ? [{ ...c, ...t }] : [];
  });
}

const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
const credits = (cs: Joined[]) => sum(cs.map((c) => c.credits));

export function gpa(cs: { credits: number; grade: Grade }[]): number {
  const total = sum(cs.map((c) => c.credits));
  return total === 0 ? 0 : sum(cs.map((c) => c.credits * GRADE_POINTS[c.grade])) / total;
}

export const lastSemester = (p: Profile) => Math.max(0, ...p.courses.map((c) => c.semester));

export type GradItem = {
  key: "total" | "major" | "double" | "liberal" | "majorRequired" | "doubleRequired";
  label: string;
  done: number;
  need: number;
  unit: "학점" | "과목";
  status: Status;
  missing: string[]; // 아직 안 들은 필수 과목 이름
  source: Source;
};

export function graduationCheck(profile: Profile, cur: Curriculum): GradItem[] {
  const taken = join(profile, cur).filter((c) => c.grade !== "F");
  const by = (area: Area) => taken.filter((c) => c.area === area);
  const required = (area: Area) => cur.catalog.filter((c) => c.area === area && c.required);
  const has = (id: string) => taken.some((c) => c.id === id);

  // 학점이 모자라면 '주의'(아직 채우는 중), 필수 과목이 빠지면 '미충족'
  const creditItem = (key: GradItem["key"], label: string, done: number, need: number): GradItem => ({
    key, label, done, need, unit: "학점", status: done >= need ? "ok" : "warn", missing: [], source: cur.sources.credits,
  });
  const requiredItem = (key: GradItem["key"], label: string, area: Area, source: Source): GradItem => {
    const req = required(area);
    const missing = req.filter((c) => !has(c.id)).map((c) => c.name);
    return {
      key, label, done: req.length - missing.length, need: req.length, unit: "과목",
      status: missing.length ? "fail" : "ok", missing, source,
    };
  };

  const items = [
    creditItem("total", "총 이수학점", credits(taken), cur.credits.total),
    creditItem("major", "주전공 학점", credits(by("major")), cur.credits.major),
    requiredItem("majorRequired", "주전공 전공필수", "major", cur.sources.majorRequired),
    creditItem("liberal", "교양 학점", credits(by("liberal")), cur.credits.liberal),
  ];
  if (profile.doubleMajor) {
    items.push(
      creditItem("double", "이중전공 학점", credits(by("double")), cur.credits.double),
      requiredItem("doubleRequired", "이중전공 전공필수", "double", cur.sources.doubleRequired),
    );
  }
  return items;
}

export type ForfeitPreview = {
  course: Joined;
  eligible: boolean;
  reasons: string[]; // 신청할 수 없는 이유
  capBefore: number;
  capAfter: number;
  graduation: { before: GradItem; after: GradItem }[]; // 달라지는 항목만
  inLastSemester: boolean;
  gpa: { before: number; after: number }; // 그 과목을 들은 학기의 평점
  national: {
    creditsBefore: number;
    creditsAfter: number;
    before: Status;
    after: Status;
  };
  campus: { credits: number; gpa: number }; // 교내장학: 포기 전 기준 그대로
};

function nationalStatus(c: number, score: number | undefined): Status {
  if (score === undefined) return "check"; // 4.5 평점을 임의로 환산하지 않음
  return c >= NATIONAL_MIN_CREDITS && score >= NATIONAL_MIN_SCORE ? "ok" : "fail";
}

export function forfeitPreview(profile: Profile, cur: Curriculum, courseId: string): ForfeitPreview | null {
  const all = join(profile, cur);
  const course = all.find((c) => c.id === courseId);
  if (!course) return null;

  const last = lastSemester(profile);
  const reasons: string[] = [];
  if (last < FORFEIT_MIN_SEMESTERS) reasons.push(`등록학기 ${FORFEIT_MIN_SEMESTERS}회 이상부터 신청할 수 있어요.`);
  if (course.retake) reasons.push("재수강으로 취득한 과목은 포기할 수 없어요.");
  if (course.transferred) reasons.push("전적대학·외부 인정학점은 포기할 수 없어요.");
  const capAfter = profile.forfeitedCredits + course.credits;
  if (capAfter > FORFEIT_CAP) reasons.push(`누적 ${FORFEIT_CAP}학점 한도를 넘어요.`);

  const without: Profile = { ...profile, courses: profile.courses.filter((c) => c.id !== courseId) };
  const before = graduationCheck(profile, cur);
  const after = graduationCheck(without, cur);
  const graduation = before
    .map((b, i) => ({ before: b, after: after[i] }))
    .filter((x) => x.before.done !== x.after.done);

  const semester = all.filter((c) => c.semester === course.semester);
  const semesterAfter = semester.filter((c) => c.id !== courseId);
  const inLastSemester = course.semester === last;
  const lastCourses = all.filter((c) => c.semester === last);
  const creditsBefore = credits(lastCourses);
  // 국가장학: 포기한 과목의 학점은 빼고 성적은 포함 → 학점만 줄어듦
  const creditsAfter = inLastSemester ? creditsBefore - course.credits : creditsBefore;

  return {
    course,
    eligible: reasons.length === 0,
    reasons,
    capBefore: profile.forfeitedCredits,
    capAfter,
    graduation,
    inLastSemester,
    gpa: { before: gpa(semester), after: gpa(semesterAfter) },
    national: {
      creditsBefore,
      creditsAfter,
      before: nationalStatus(creditsBefore, profile.nationalScore),
      // 과거 학기 과목: "이미 장학심사를 받아 수혜하였다면 해당없음" — 수혜 여부를 모르므로 판정하지 않음
      after: inLastSemester ? nationalStatus(creditsAfter, profile.nationalScore) : "check",
    },
    campus: { credits: creditsBefore, gpa: gpa(lastCourses) },
  };
}
