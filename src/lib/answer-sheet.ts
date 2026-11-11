// 정답표(CSV) 만들기. 규칙이 계산한 답을 적고, 팀이 확인할 칸을 비워 둡니다.
import { FORFEIT_CASES, GRAD_CASES } from "./cases";
import { CURRICULUM } from "./data";
import { nationalText, STATUS_LABEL } from "./explain";
import { extraRequirements, FORFEIT_CAP, forfeitPreview, graduationCheck, type GradItem, type GradKey } from "./rules";

const TEAM_COLUMNS = ["팀 확인 (맞음/틀림/모름)", "틀렸다면 올바른 답", "확인한 사람", "메모"];

// 엑셀에서 한글이 깨지지 않도록 맨 앞에 BOM을 붙입니다
const csv = (rows: string[][]) =>
  "﻿" + rows.map((r) => r.map((v) => (/[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v)).join(",")).join("\n") + "\n";

const arrow = (a: string | number, b: string | number, unit = "") => (a === b ? `${a}${unit} (그대로)` : `${a} → ${b}${unit}`);

export function forfeitSheet(): string {
  const header = [
    "번호", "분류", "학생 상황", "포기하려는 과목", "신청 가능 여부", "불가·확인 사유", "누적 포기학점",
    "졸업요건 변화", "그 학기 성적표 평점", "국가장학금 이수학점", "국가장학금 판정", "국가장학금 설명",
    "교내장학금 (포기 전 기준, 달라지지 않음)", ...TEAM_COLUMNS,
  ];
  const rows = FORFEIT_CASES.map((c) => {
    const p = forfeitPreview(c.profile, CURRICULUM, c.course);
    if (!p) throw new Error(`${c.id}: 과목 ${c.course}을 찾을 수 없어요`);
    return [
      c.id,
      c.group,
      c.who,
      `${p.course.name} (${p.course.credits}학점, ${p.course.grade}, ${p.course.semester}학기)`,
      !p.eligible ? "불가" : p.cautions.length ? "확인 필요" : "가능",
      [...p.reasons, ...p.cautions].join(" "),
      `${arrow(p.capBefore, p.capAfter, "학점")} (한도 ${FORFEIT_CAP}학점)`,
      p.graduation.map((g) => `${g.before.label} ${arrow(g.before.done, g.after.done, g.after.unit)}`).join(" · ") || "변화 없음",
      arrow(p.gpa.before.toFixed(2), p.gpa.after.toFixed(2)),
      arrow(p.national.creditsBefore, p.national.creditsAfter, "학점"),
      arrow(STATUS_LABEL[p.national.before], STATUS_LABEL[p.national.after]),
      nationalText(p, c.profile.nationalScore),
      `${p.campus.credits}학점 · 평점 ${p.campus.gpa.toFixed(2)} → 최소 기준(12학점·2.0) ${STATUS_LABEL[p.campus.base]}, 성적우수 기준(14학점·3.5) ${STATUS_LABEL[p.campus.merit]}`,
      "", "", "", "",
    ];
  });
  return csv([header, ...rows]);
}

export function graduationSheet(): string {
  const keys: GradKey[] = ["total", "major", "majorRequired", "majorTheory", "majorPractical", "liberal", "liberalRequired", "double", "doubleRequired"];
  const cell = (item: GradItem | undefined) =>
    !item ? "해당 없음" : `${item.done} / ${item.need}${item.unit} (${STATUS_LABEL[item.status]})${item.missing.length ? ` 남은 것: ${item.missing.join(", ")}` : ""}`;
  const header = ["번호", "학생 상황", "총 이수학점", "주전공 학점", "주전공 전공필수", "주전공 이론 학점", "주전공 실용 학점", "교양 학점", "교양필수", "이중전공 학점", "이중전공 전공필수", "공인 영어 시험", "이중전공 학부 졸업요건", ...TEAM_COLUMNS];
  const rows = GRAD_CASES.map((c) => {
    const items = graduationCheck(c.profile, CURRICULUM);
    const extras = extraRequirements(c.profile, CURRICULUM);
    const extra = (key: string) => {
      const x = extras.find((e) => e.key === key);
      return x ? `${STATUS_LABEL[x.status]} — ${x.text}` : "해당 없음";
    };
    return [c.id, c.who, ...keys.map((k) => cell(items.find((i) => i.key === k))), extra("english"), extra("doubleCondition"), "", "", "", ""];
  });
  return csv([header, ...rows]);
}
