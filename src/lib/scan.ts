// 사진에서 읽은 글자 속에서 우리가 아는 과목을 찾아요.
// 여기서 찾은 건 "후보"일 뿐이에요. 학생이 확인하고 담기 전에는 아무것도 추가하지 않아요.
import type { CatalogCourse, Grade } from "./rules";

export type Found = {
  course: CatalogCourse;
  grade?: Grade; // 같은 줄에서 성적을 읽었을 때만
  sure: boolean; // true = 이름이 글자 그대로 있음, false = 비슷해서 확인 필요
};

const WORD = "0-9A-Za-z가-힣";
// 같은 줄 뒤쪽의 성적. 글자 인식은 0을 O로 자주 읽어서 둘 다 받아요. F는 다른 글자와 헷갈려서 읽지 않아요.
const GRADE = /(?:^|[^0-9A-Za-z가-힣+])([ABCD])\s?([+0Oo])(?![0-9A-Za-z가-힣+])/;
const letters = (s: string) => s.toLowerCase().replace(/[^0-9a-z가-힣]/g, "");
const digits = (s: string) => s.replace(/\D/g, "");

/** 두 글자열이 몇 글자 다른지 (편집 거리) */
function distance(a: string, b: string) {
  let row = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    row = next;
  }
  return row[b.length];
}

export function findCourses(text: string, catalog: CatalogCourse[]): Found[] {
  let rest = text;
  const found: Found[] = [];

  // 1) 이름이 그대로 있는 과목. 긴 이름부터 찾고 찾은 자리는 지워서, 짧은 이름이 긴 이름 안에서 다시 잡히지 않게 해요.
  //    앞뒤에 다른 글자가 붙어 있으면(예: "중급재무회계" 속의 "재무회계") 다른 과목이므로 잡지 않아요.
  for (const course of [...catalog].sort((a, b) => b.name.length - a.name.length)) {
    const name = [...course.name.replace(/\s/g, "")].map((c) => c.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("\\s*");
    const m = new RegExp(`(?<![${WORD}])${name}(?![${WORD}])`, "i").exec(rest);
    if (!m) continue;
    const end = m.index + m[0].length;
    const lineEnd = rest.indexOf("\n", end);
    const g = GRADE.exec(rest.slice(end, lineEnd === -1 ? undefined : lineEnd));
    found.push({ course, sure: true, grade: g ? (`${g[1]}${g[2] === "+" ? "+" : "0"}` as Grade) : undefined });
    rest = rest.slice(0, m.index) + " ".repeat(m[0].length) + rest.slice(end);
  }

  // 2) 글자 인식이 한두 글자 틀렸을 수 있는 과목. 다섯 글자에 한 글자까지 봐주되, 숫자((1)·(2))는 정확히 같아야 해요.
  const lines = rest.split("\n").map(letters).filter(Boolean);
  const candidates = lines.flatMap((l, i) => (i + 1 < lines.length ? [l, l + lines[i + 1]] : [l]));
  for (const course of catalog) {
    if (found.some((f) => f.course.id === course.id)) continue;
    const name = letters(course.name);
    const allowed = Math.floor(name.length / 5);
    if (allowed === 0) continue;
    const near = candidates.some((c) => {
      const head = c.slice(0, name.length);
      return head.length >= name.length - allowed && digits(head) === digits(name) && distance(head, name) <= allowed;
    });
    if (near) found.push({ course, sure: false });
  }
  return found;
}
