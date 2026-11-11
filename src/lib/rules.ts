// 규칙 계산: 순수 함수만 둡니다. 화면·AI는 여기 결과를 설명만 합니다.

export type Grade = "A+" | "A0" | "B+" | "B0" | "C+" | "C0" | "D+" | "D0" | "F";
export type Area = "major" | "double" | "liberal";
export type Status = "ok" | "warn" | "fail" | "check" | "info";
/** 과목 묶음. 교양필수의 영역(software, core)과 주전공의 이론·실용 구분(theory, practical) */
export type CourseGroup = "software" | "core" | "theory" | "practical";
export type LiberalGroup = Extract<CourseGroup, "software" | "core">;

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
  group?: CourseGroup;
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
  // 아래 둘은 장학금을 확인하고 싶을 때만 입력해요
  incomeBracket?: number; // 학자금 지원구간. 0 = 기초·차상위, 1~10 = 구간
  residence?: string; // 거주지 (시·도)
  english?: { test: string; score: number }; // 공인 영어 시험 성적 (졸업 기준 확인용)
};

export type Curriculum = {
  catalog: CatalogCourse[];
  credits: { total: number; major: number; majorSingle: number; double: number; liberal: number }; // majorSingle: 이중전공 없이 전공심화(단일전공)
  liberalAreas: { group: LiberalGroup; label: string; min: number }[];
  majorTrack: { theory: number; practical: number }; // 주전공 안에서 채워야 하는 이론·실용 학점
  substitutes: Record<string, string[]>; // 필수 과목 id → 대신 들어도 인정되는 과목 id
  english: { test: string; label: string; min: number }[]; // 공인 영어 시험 졸업 기준 (택 1)
  sources: Record<
    | "credits" | "majorRequired" | "majorTrack" | "english" | "doubleRequired" | "doubleCondition" | "liberalRequired"
    | "forfeit" | "scholarship" | "national" | "campus",
    Source
  >;
};

export const GRADE_POINTS: Record<Grade, number> = {
  "A+": 4.5, A0: 4.0, "B+": 3.5, B0: 3.0, "C+": 2.5, C0: 2.0, "D+": 1.5, D0: 1.0, F: 0,
};

export const FORFEIT_CAP = 6; // 총 6학점 이내
export const FORFEIT_MIN_SEMESTERS = 3; // 등록학기 3회 이상
export const NATIONAL_MIN_CREDITS = 12;
export const NATIONAL_MIN_SCORE = 80;
export const NATIONAL_WARN_SCORE = 70; // 70~80점: 지원구간·경고 횟수에 따라 달라 판정하지 않음
export const CAMPUS_BASE = { credits: 12, gpa: 2.0 }; // 면학·학생활동 등 교내장학 최소 성적기준
export const CAMPUS_MERIT = { credits: 14, gpa: 3.5 }; // 성적우수 장학 성적기준
export const REGULAR_SEMESTERS = 8;

export type Joined = TakenCourse & CatalogCourse;

export function join(profile: Profile, cur: Curriculum): Joined[] {
  return profile.courses.flatMap((t) => {
    const c = cur.catalog.find((c) => c.id === t.id);
    return c ? [{ ...c, ...t }] : [];
  });
}

const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
const credits = (cs: Joined[]) => sum(cs.map((c) => c.credits));
/** 이수학점: F는 취득한 학점이 아니에요 */
export const earned = (cs: Joined[]) => credits(cs.filter((c) => c.grade !== "F"));

export function gpa(cs: { credits: number; grade: Grade }[]): number {
  const total = sum(cs.map((c) => c.credits));
  return total === 0 ? 0 : sum(cs.map((c) => c.credits * GRADE_POINTS[c.grade])) / total;
}

export const lastSemester = (p: Profile) => Math.max(0, ...p.courses.map((c) => c.semester));

export type GradKey = "total" | "major" | "majorTheory" | "majorPractical" | "double" | "liberal" | "majorRequired" | "doubleRequired" | "liberalRequired";
/** 필수 요건인지 (빠지면 '미충족'이고, 포기하면 다시 채워야 하는 것) */
export const isRequired = (key: GradKey) => key.endsWith("Required");

export type GradItem = {
  key: GradKey;
  label: string;
  done: number;
  need: number;
  unit: "학점" | "과목";
  status: Status;
  missing: string[]; // 아직 안 채운 필수 과목·영역
  source: Source;
};

export function graduationCheck(profile: Profile, cur: Curriculum): GradItem[] {
  const taken = join(profile, cur).filter((c) => c.grade !== "F");
  const by = (area: Area) => taken.filter((c) => c.area === area);
  const required = (area: Area) => cur.catalog.filter((c) => c.area === area && c.required);
  const took = (id: string) => taken.some((c) => c.id === id);
  // 필수 과목은 대체 과목을 들어도 채운 것으로 봅니다
  const has = (id: string) => took(id) || (cur.substitutes[id] ?? []).some(took);

  // 학점이 모자라면 '주의'(아직 채우는 중), 필수가 빠지면 '미충족'
  const creditItem = (key: GradKey, label: string, done: number, need: number): GradItem => ({
    key, label, done, need, unit: "학점", status: done >= need ? "ok" : "warn", missing: [], source: cur.sources.credits,
  });
  const requiredItem = (key: GradKey, label: string, area: Area, source: Source): GradItem => {
    const req = required(area);
    const missing = req.filter((c) => !has(c.id)).map((c) => c.name);
    return {
      key, label, done: req.length - missing.length, need: req.length, unit: "과목",
      status: missing.length ? "fail" : "ok", missing, source,
    };
  };
  // 교양필수: 정해진 과목 + 영역별 최소학점
  const liberalRequired = (): GradItem => {
    const fixed = required("liberal");
    const missing = fixed.filter((c) => !has(c.id)).map((c) => c.name);
    let done = credits(by("liberal").filter((c) => c.required));
    let need = credits(fixed as Joined[]);
    for (const a of cur.liberalAreas) {
      const got = Math.min(a.min, credits(by("liberal").filter((c) => c.group === a.group)));
      done += got;
      need += a.min;
      if (got < a.min) missing.push(`${a.label} ${a.min - got}학점`);
    }
    return {
      key: "liberalRequired", label: "교양필수", done, need, unit: "학점",
      status: missing.length ? "fail" : "ok", missing, source: cur.sources.liberalRequired,
    };
  };

  const items = [
    creditItem("total", "총 이수학점", credits(taken), cur.credits.total),
    profile.doubleMajor
      ? creditItem("major", "주전공 학점", credits(by("major")), cur.credits.major)
      : creditItem("major", "주전공 학점 (전공심화)", credits(by("major")), cur.credits.majorSingle),
    requiredItem("majorRequired", "주전공 전공필수", "major", cur.sources.majorRequired),
    { ...creditItem("majorTheory", "주전공 이론 학점", credits(by("major").filter((c) => c.group === "theory")), cur.majorTrack.theory), source: cur.sources.majorTrack },
    { ...creditItem("majorPractical", "주전공 실용 학점", credits(by("major").filter((c) => c.group === "practical")), cur.majorTrack.practical), source: cur.sources.majorTrack },
    creditItem("liberal", "교양 학점", credits(by("liberal")), cur.credits.liberal),
    liberalRequired(),
  ];
  if (profile.doubleMajor) {
    items.push(
      creditItem("double", "이중전공 학점", credits(by("double")), cur.credits.double),
      requiredItem("doubleRequired", "이중전공 전공필수", "double", cur.sources.doubleRequired),
    );
  }
  return items;
}

/** 학점으로 셀 수 없는 졸업요건 (시험 성적, 학부 자체 요건) */
export type ExtraRequirement = { key: "english" | "doubleCondition"; label: string; status: Status; text: string; source: Source };

export function extraRequirements(profile: Profile, cur: Curriculum): ExtraRequirement[] {
  const options = cur.english.map((e) => `${e.label} ${e.min}`).join(", ");
  const mine = profile.english;
  const rule = mine && cur.english.find((e) => e.test === mine.test);
  const english: ExtraRequirement = {
    key: "english",
    label: "공인 영어 시험",
    source: cur.sources.english,
    ...(!mine || !rule
      ? { status: "check", text: `시험 성적을 입력하면 확인할 수 있어요. 기준(택 1): ${options}` }
      : mine.score >= rule.min
        ? { status: "ok", text: `${rule.label} ${mine.score} (기준 ${rule.min} 이상)` }
        : { status: "fail", text: `${rule.label} ${mine.score}: 기준 ${rule.min}까지 ${+(rule.min - mine.score).toFixed(1)} 부족해요` }),
  };
  if (!profile.doubleMajor) return [english];
  return [
    english,
    {
      key: "doubleCondition",
      label: `${profile.doubleMajor} 졸업요건`,
      status: "check", // 서류로 확인하는 요건이라 판정하지 않아요
      text: "다섯 가지 중 하나를 충족해야 해요: 공인영어성적, 공인한국어 인증(해당자), 국가고시 1차 합격, 교내외 수상, 졸업시험. 학부 공지의 제출 기간을 확인해 주세요.",
      source: cur.sources.doubleCondition,
    },
  ];
}

/** 국가장학금 판정 이유. 화면 문구와 정답표가 같은 값을 씁니다. */
export type NationalReason =
  | "met" // 기준 충족
  | "credits" // 최소 이수학점 미달
  | "score" // 성적 70점 미만
  | "scoreBand" // 70~80점: 지원구간·C학점 경고제 횟수에 따라 다름
  | "noScore" // 학교 산출 성적을 모름
  | "pastSemester" // 직전 학기 과목이 아님
  | "finalSemester" // 다음 학기가 졸업학기(정규 8학기) 이후
  | "fGrade"; // F학점 과목: 별도 규정

export type ForfeitPreview = {
  course: Joined;
  eligible: boolean;
  reasons: string[]; // 신청할 수 없는 이유
  cautions: string[]; // 우리가 판정하지 못한 것 (있으면 '확인 필요')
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
    reason: NationalReason; // 포기한 뒤 판정의 이유
  };
  // 교내장학: 포기 전 학점·성적으로 심사하므로 포기해도 달라지지 않음
  campus: { credits: number; gpa: number; base: Status; merit: Status };
};

function judgeNational(c: number, score: number | undefined, finalSemester: boolean): { status: Status; reason: NationalReason } {
  if (finalSemester) return { status: "check", reason: "finalSemester" };
  if (score === undefined) return { status: "check", reason: "noScore" }; // 4.5 평점을 임의로 환산하지 않음
  if (score < NATIONAL_WARN_SCORE) return { status: "fail", reason: "score" };
  if (c < NATIONAL_MIN_CREDITS) return { status: "fail", reason: "credits" };
  if (score < NATIONAL_MIN_SCORE) return { status: "check", reason: "scoreBand" };
  return { status: "ok", reason: "met" };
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
  const cautions: string[] = [];
  if (course.grade === "F") cautions.push("F학점 과목은 별도 규정이 적용돼요. 신청할 수 있는지 학사종합지원센터에 확인해 주세요.");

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
  const creditsBefore = earned(lastCourses);
  // 국가장학: 포기한 과목의 학점은 빼고 성적은 포함 → 학점만 줄어듦
  const creditsAfter = inLastSemester && course.grade !== "F" ? creditsBefore - course.credits : creditsBefore;

  // 다음 학기가 정규 8학기(졸업학기) 이후면 최소 이수학점 예외 등 별도 기준 → 판정하지 않음
  const finalSemester = last + 1 >= REGULAR_SEMESTERS;
  const nationalBefore = judgeNational(creditsBefore, profile.nationalScore, finalSemester);
  const nationalAfter: { status: Status; reason: NationalReason } = !inLastSemester
    ? // 과거 학기 과목: "이미 장학심사를 받아 수혜하였다면 해당없음" — 수혜 여부를 모르므로 판정하지 않음
      { status: "check", reason: "pastSemester" }
    : course.grade === "F"
      ? { status: "check", reason: "fGrade" }
      : judgeNational(creditsAfter, profile.nationalScore, finalSemester);

  const lastGpa = gpa(lastCourses);
  const campus = (min: { credits: number; gpa: number }): Status =>
    last >= REGULAR_SEMESTERS ? "check" : creditsBefore >= min.credits && lastGpa >= min.gpa ? "ok" : "fail";

  return {
    course,
    eligible: reasons.length === 0,
    reasons,
    cautions,
    capBefore: profile.forfeitedCredits,
    capAfter,
    graduation,
    inLastSemester,
    gpa: { before: gpa(semester), after: gpa(semesterAfter) },
    national: {
      creditsBefore,
      creditsAfter,
      before: nationalBefore.status,
      after: nationalAfter.status,
      reason: nationalAfter.reason,
    },
    campus: { credits: creditsBefore, gpa: lastGpa, base: campus(CAMPUS_BASE), merit: campus(CAMPUS_MERIT) },
  };
}
