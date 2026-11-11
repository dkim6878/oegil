import { describe, expect, it } from "vitest";
import type { CatalogCourse } from "./rules";
import { findCourses } from "./scan";

const course = (id: string, name: string): CatalogCourse => ({ id, name, credits: 3, area: "major", required: false });
const CATALOG = [
  course("phon", "영어음운론"),
  course("deb2", "Debating in English (2)"),
  course("cw1", "Critical Writing (1)"),
  course("cw2", "Critical Writing (2)"),
  course("acc", "재무회계"),
  course("acc-mid", "중급재무회계(1)"),
  course("nlp", "언어공학개론"),
];
const ids = (text: string, sure?: boolean) =>
  findCourses(text, CATALOG)
    .filter((f) => sure === undefined || f.sure === sure)
    .map((f) => f.course.id)
    .sort();

describe("사진에서 읽은 글자에서 과목 찾기", () => {
  it("띄어쓰기나 줄바꿈이 달라도 이름이 그대로 있으면 찾는다", () => {
    expect(ids("영어 음운론\n김교수 301\nDebating in\nEnglish (2)", true)).toEqual(["deb2", "phon"]);
  });

  it("긴 이름 안에 든 짧은 이름은 따로 잡지 않는다", () => {
    expect(ids("중급재무회계(1)  3  B+")).toEqual(["acc-mid"]);
    expect(ids("고급재무회계")).toEqual([]); // 우리가 모르는 과목: 비슷한 '재무회계'로 넘겨짚지 않는다
  });

  it("(1)과 (2)를 헷갈리지 않는다", () => {
    expect(ids("Critical Writing (2)")).toEqual(["cw2"]);
    expect(ids("Critica1 Writing (2)")).toEqual([]); // 숫자가 다르게 읽히면 후보로도 올리지 않는다
  });

  it("같은 줄의 성적을 읽고, 0을 O로 읽은 것도 받아 준다", () => {
    const found = findCourses("영어음운론 3 BO\n언어공학개론 3 A+\nCritical Writing (2) 2", CATALOG);
    expect(found.find((f) => f.course.id === "phon")?.grade).toBe("B0");
    expect(found.find((f) => f.course.id === "nlp")?.grade).toBe("A+");
    expect(found.find((f) => f.course.id === "cw2")?.grade).toBeUndefined();
  });

  it("한 글자 틀리게 읽힌 이름은 '확인 필요' 후보로만 올린다", () => {
    expect(ids("언어공학개른", false)).toEqual(["nlp"]);
    expect(ids("언어공학개른", true)).toEqual([]);
  });
});
