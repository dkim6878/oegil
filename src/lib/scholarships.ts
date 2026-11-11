// 장학 공고와 조건 비교. 순수 함수만 둡니다 (브라우저에서 계산 — 학생 정보는 서버로 가지 않아요).
// 원칙: 모든 조건을 자동으로 확인해 통과했을 때만 "조건 일치". 하나라도 모르면 "추가 확인 필요".
import { earned, gpa, join, lastSemester, type Curriculum, type Profile } from "./rules";

export type NoticeKind = "교내" | "교외" | "국가";
export type NoticeStatus = "draft" | "approved" | "hold"; // 초안 / 승인 / 보류(다시 검수 필요)

type Evidence = { evidence: string }; // 공고 원문의 근거 문장
export type Condition =
  | ({ type: "minGpa"; scope: "last" | "total"; value: number } & Evidence) // 직전 학기 / 전체 평점
  | ({ type: "minCredits"; value: number } & Evidence) // 직전 학기 이수학점
  | ({ type: "maxIncomeBracket"; value: number } & Evidence) // 학자금 지원구간 n구간 이하
  | ({ type: "semester"; min: number; max: number } & Evidence) // 다음 학기 기준 재학 학기
  | ({ type: "major"; values: string[] } & Evidence) // 학과 제한
  | ({ type: "residence"; values: string[] } & Evidence) // 거주지
  | ({ type: "other"; label: string } & Evidence); // 자동으로 확인할 수 없는 조건

export type Notice = {
  id: string;
  title: string;
  org: string; // 장학 기관·부서
  kind: NoticeKind;
  url: string; // 공고 원문
  postedAt: string | null; // YYYY-MM-DD
  deadline: string | null; // YYYY-MM-DD
  amount: string;
  documents: string; // 제출서류
  notes: string; // 선행 조건, 중복지원 제한 등
  conditions: Condition[];
  status: NoticeStatus;
  sample: boolean; // 화면 설명용 가상 공고
  reviewedBy: string;
  checkedAt: string; // 마지막 확인일
  version: number;
};

export type Verdict = "match" | "check" | "partial";
export const VERDICT_LABEL: Record<Verdict, string> = { match: "조건 일치", check: "추가 확인 필요", partial: "일부 조건 미충족" };
export type ConditionResult = { condition: Condition; result: "pass" | "fail" | "unknown"; text: string };

const bracket = (n: number) => (n === 0 ? "기초·차상위" : `${n}구간`);
const fixed = (n: number) => n.toFixed(2);

export function matchNotice(profile: Profile, cur: Curriculum, notice: Notice, today: string) {
  const courses = join(profile, cur);
  const last = lastSemester(profile);
  const lastCourses = courses.filter((c) => c.semester === last);

  const check = (c: Condition): Omit<ConditionResult, "condition"> => {
    switch (c.type) {
      case "minGpa": {
        const mine = gpa(c.scope === "last" ? lastCourses : courses);
        const name = c.scope === "last" ? "직전 학기 평점" : "전체 평점";
        // 화면에 보이는 숫자(소수 둘째 자리)로 비교해요: 3.496을 3.50으로 보여주고 통과시키지 않도록 내림
        const shown = Math.floor(mine * 100 + 1e-9) / 100;
        return shown >= c.value
          ? { result: "pass", text: `${name} ${fixed(shown)} (기준 ${fixed(c.value)} 이상)` }
          : { result: "fail", text: `${name}이 ${fixed(c.value - shown)} 부족해요 (${fixed(shown)} / 기준 ${fixed(c.value)})` };
      }
      case "minCredits": {
        const mine = earned(lastCourses);
        return mine >= c.value
          ? { result: "pass", text: `직전 학기 ${mine}학점 이수 (기준 ${c.value}학점 이상)` }
          : { result: "fail", text: `${c.value}학점까지 ${c.value - mine}학점 부족해요 (직전 학기 ${mine}학점)` };
      }
      case "maxIncomeBracket":
        if (profile.incomeBracket === undefined) return { result: "unknown", text: `소득구간을 입력하면 확인할 수 있어요 (${bracket(c.value)} 이하)` };
        return profile.incomeBracket <= c.value
          ? { result: "pass", text: `소득구간 ${bracket(profile.incomeBracket)} (기준 ${bracket(c.value)} 이하)` }
          : { result: "fail", text: `${bracket(c.value)} 이하만 지원할 수 있어요 (내 구간 ${bracket(profile.incomeBracket)})` };
      case "semester": {
        const next = last + 1;
        return next >= c.min && next <= c.max
          ? { result: "pass", text: `다음 학기 기준 ${next}학기 (대상 ${c.min}~${c.max}학기)` }
          : { result: "fail", text: `${c.min}~${c.max}학기 학생이 대상이에요 (다음 학기 기준 ${next}학기)` };
      }
      case "major":
        if (c.values.includes(profile.major)) return { result: "pass", text: `${profile.major} 소속` };
        if (profile.doubleMajor && c.values.includes(profile.doubleMajor))
          return { result: "unknown", text: `이중전공(${profile.doubleMajor}) 학생도 대상인지 확인이 필요해요` };
        return { result: "fail", text: `${c.values.join(", ")} 학생이 대상이에요` };
      case "residence":
        if (!profile.residence) return { result: "unknown", text: `거주지를 입력하면 확인할 수 있어요 (${c.values.join(", ")})` };
        return c.values.includes(profile.residence)
          ? { result: "pass", text: `거주지 ${profile.residence}` }
          : { result: "fail", text: `${c.values.join(", ")} 거주 학생이 대상이에요 (내 거주지 ${profile.residence})` };
      case "other":
        return { result: "unknown", text: `${c.label} — 직접 확인이 필요해요` };
    }
  };

  const results: ConditionResult[] = notice.conditions.map((condition) => ({ condition, ...check(condition) }));
  const verdict: Verdict = results.some((r) => r.result === "fail")
    ? "partial"
    : // 조건을 하나도 구조화하지 못한 공고는 '일치'라고 말하지 않아요
      results.length === 0 || results.some((r) => r.result === "unknown")
      ? "check"
      : "match";
  return { verdict, results, closed: notice.deadline !== null && notice.deadline < today };
}

const isDate = (v: unknown): v is string => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v);
const isNum = (v: unknown, min: number, max: number): v is number => typeof v === "number" && Number.isFinite(v) && v >= min && v <= max;
const isStrings = (v: unknown): v is string[] => Array.isArray(v) && v.length > 0 && v.every((x) => typeof x === "string" && x.trim() !== "");
const text = (v: unknown, max = 2000) => (typeof v === "string" ? v.trim().slice(0, max) : "");

function parseCondition(raw: unknown): Condition | null {
  if (typeof raw !== "object" || raw === null) return null;
  const r = raw as Record<string, unknown>;
  const evidence = text(r.evidence);
  switch (r.type) {
    case "minGpa":
      return (r.scope === "last" || r.scope === "total") && isNum(r.value, 0, 4.5) ? { type: "minGpa", scope: r.scope, value: r.value, evidence } : null;
    case "minCredits":
      return isNum(r.value, 1, 30) ? { type: "minCredits", value: r.value, evidence } : null;
    case "maxIncomeBracket":
      return isNum(r.value, 0, 10) ? { type: "maxIncomeBracket", value: r.value, evidence } : null;
    case "semester":
      return isNum(r.min, 1, 12) && isNum(r.max, 1, 12) && r.min <= r.max ? { type: "semester", min: r.min, max: r.max, evidence } : null;
    case "major":
      return isStrings(r.values) ? { type: "major", values: r.values.map((v) => v.trim()), evidence } : null;
    case "residence":
      return isStrings(r.values) ? { type: "residence", values: r.values.map((v) => v.trim()), evidence } : null;
    case "other":
      return text(r.label) ? { type: "other", label: text(r.label, 200), evidence } : null;
    default:
      return null;
  }
}

/** 검수 화면에서 들어온 값을 확인합니다. 문제가 있으면 이유(문자열)를 돌려줘요. */
export function parseNoticeInput(raw: unknown): Omit<Notice, "id" | "status" | "version" | "checkedAt" | "reviewedBy"> | string {
  if (typeof raw !== "object" || raw === null) return "공고 내용이 비어 있어요.";
  const r = raw as Record<string, unknown>;
  const title = text(r.title, 200);
  if (!title) return "제목을 입력해 주세요.";
  const url = text(r.url, 500);
  if (!/^https?:\/\/\S+$/.test(url)) return "원문 링크는 http(s) 주소여야 해요.";
  if (r.kind !== "교내" && r.kind !== "교외" && r.kind !== "국가") return "장학 종류를 골라 주세요.";
  for (const key of ["postedAt", "deadline"] as const) {
    if (r[key] !== null && r[key] !== undefined && r[key] !== "" && !isDate(r[key])) return "날짜는 2026-11-30 같은 형식이어야 해요.";
  }
  const list = Array.isArray(r.conditions) ? r.conditions : [];
  const conditions = list.map(parseCondition);
  const bad = conditions.findIndex((c) => c === null);
  if (bad >= 0) return `${bad + 1}번째 조건의 값을 확인해 주세요.`;
  return {
    title,
    org: text(r.org, 100),
    kind: r.kind,
    url,
    postedAt: isDate(r.postedAt) ? r.postedAt : null,
    deadline: isDate(r.deadline) ? r.deadline : null,
    amount: text(r.amount, 300),
    documents: text(r.documents),
    notes: text(r.notes),
    conditions: conditions as Condition[],
    sample: r.sample === true,
  };
}

/** 화면 설명용 가상 공고. 실제 공고가 등록되면 검수 화면에서 지울 수 있어요. */
export const SAMPLE_NOTICES: Omit<Notice, "id" | "status" | "version" | "checkedAt" | "reviewedBy">[] = [
  {
    title: "[가상 예시] 면학장학금 신청 안내",
    org: "장학팀",
    kind: "교내",
    url: "https://www.hufs.ac.kr/hufs/11393/subview.do",
    postedAt: "2026-11-03",
    deadline: "2026-11-27",
    amount: "학자금 지원구간별 상이",
    documents: "신청서, 학자금 지원구간 통지서",
    notes: "등록금 범위 내에서 중복수혜 가능",
    sample: true,
    conditions: [
      { type: "minCredits", value: 12, evidence: "직전 정규학기 12학점 이상" },
      { type: "minGpa", scope: "last", value: 2.0, evidence: "평점평균 2.0 이상" },
      { type: "maxIncomeBracket", value: 8, evidence: "(가상) 학자금 지원 8구간 이하" },
    ],
  },
  {
    title: "[가상 예시] 성적우수장학금 선발 안내",
    org: "장학팀",
    kind: "교내",
    url: "https://www.hufs.ac.kr/hufs/11393/subview.do",
    postedAt: "2026-11-05",
    deadline: "2026-12-04",
    amount: "등록금의 40~100%",
    documents: "별도 신청 없음 (학과별 선발)",
    notes: "학과별 선발 기준 상이",
    sample: true,
    conditions: [
      { type: "minCredits", value: 14, evidence: "직전 정규학기 14학점 이상" },
      { type: "minGpa", scope: "last", value: 3.5, evidence: "평점평균 3.5 이상" },
    ],
  },
  {
    title: "[가상 예시] ○○재단 2027년 1학기 장학생 선발",
    org: "○○재단",
    kind: "교외",
    url: "https://www.hufs.ac.kr/hufs/11283/subview.do",
    postedAt: "2026-11-09",
    deadline: "2026-12-11",
    amount: "학기당 200만원",
    documents: "지원서, 성적증명서, 주민등록등본",
    notes: "타 교외장학금과 중복 수혜 불가",
    sample: true,
    conditions: [
      { type: "minGpa", scope: "total", value: 3.0, evidence: "(가상) 전체 평점평균 3.0 이상인 자" },
      { type: "residence", values: ["서울"], evidence: "(가상) 서울특별시에 주민등록을 둔 자" },
      { type: "maxIncomeBracket", value: 6, evidence: "(가상) 학자금 지원 6구간 이하" },
      { type: "other", label: "타 장학금 수혜 여부", evidence: "(가상) 타 교외장학금 수혜자는 지원할 수 없음" },
    ],
  },
];
