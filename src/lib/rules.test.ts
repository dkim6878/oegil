import { describe, expect, it } from "vitest";
import { forfeitSheet, graduationSheet } from "./answer-sheet";
import { CURRICULUM, DEMO_COURSE, DEMO_PROFILE } from "./data";
import { extraRequirements, forfeitPreview, graduationCheck, type Profile } from "./rules";

const preview = (profile: Profile, course: string) => forfeitPreview(profile, CURRICULUM, course)!;

// 시연 시나리오. 숫자는 장학팀 안내(2026.6.18)의 예시와 같습니다: 13학점/평점 3.0, 2학점 D0 포기
describe("시연 시나리오", () => {
  const grad = Object.fromEntries(graduationCheck(DEMO_PROFILE, CURRICULUM).map((g) => [g.key, g]));

  it("졸업요건", () => {
    expect([grad.total.done, grad.total.need, grad.total.status]).toEqual([98, 134, "warn"]);
    expect([grad.majorRequired.done, grad.majorRequired.need, grad.majorRequired.status]).toEqual([5, 6, "fail"]);
    expect([grad.double.done, grad.double.need]).toEqual([21, 42]);
    expect([grad.doubleRequired.done, grad.doubleRequired.need]).toEqual([7, 10]);
    expect(grad.doubleRequired.missing).toEqual(["운영관리", "국제경영론", "경영정보학개론"]);
    expect(grad.liberal.status).toBe("ok");
    expect([grad.liberalRequired.done, grad.liberalRequired.need, grad.liberalRequired.status]).toEqual([19, 19, "ok"]);
    // 주전공 45학점 = 이론 33 (3학점 11과목) + 실용 12 (2학점 6과목)
    expect([grad.majorTheory.done, grad.majorTheory.need, grad.majorTheory.status]).toEqual([33, 34, "warn"]);
    expect([grad.majorPractical.done, grad.majorPractical.need, grad.majorPractical.status]).toEqual([12, 12, "ok"]);
  });

  it("Critical Writing (2) (D0, 2학점, 전공필수) 포기", () => {
    const p = preview(DEMO_PROFILE, DEMO_COURSE);
    expect(p.eligible).toBe(true);
    expect([p.capBefore, p.capAfter]).toEqual([0, 2]);
    expect(p.gpa.before.toFixed(2)).toBe("3.00");
    expect(p.gpa.after.toFixed(2)).toBe("3.36");
    expect([p.national.creditsBefore, p.national.creditsAfter]).toEqual([13, 11]);
    expect([p.national.before, p.national.after, p.national.reason]).toEqual(["ok", "fail", "credits"]);
    // 교내장학: 포기 전 13학점·3.00 → 최소 기준(12·2.0)은 충족, 성적우수 기준(14·3.5)은 미충족
    expect(p.campus).toEqual({ credits: 13, gpa: 3, base: "ok", merit: "fail" });
    const req = p.graduation.find((g) => g.before.key === "majorRequired")!;
    expect([req.before.done, req.after.done]).toEqual([5, 4]);
  });
});

describe("교양필수", () => {
  it("정해진 과목과 영역 최소학점을 따로 셉니다", () => {
    const courses = DEMO_PROFILE.courses.filter((c) => !["lib-career", "lib-ct"].includes(c.id));
    const item = graduationCheck({ ...DEMO_PROFILE, courses }, CURRICULUM).find((g) => g.key === "liberalRequired")!;
    expect([item.done, item.need, item.status]).toEqual([15, 19, "fail"]);
    expect(item.missing).toEqual(["HUFS Career", "소프트웨어 기초 영역 3학점"]);
  });
});

describe("그 밖의 졸업요건", () => {
  const english = (profile: Profile) => extraRequirements(profile, CURRICULUM).find((x) => x.key === "english")!;

  it("실용 과목을 포기하면 실용 학점이 기준 아래로 내려간다", () => {
    const row = preview(DEMO_PROFILE, DEMO_COURSE).graduation.find((g) => g.before.key === "majorPractical")!;
    expect([row.before.done, row.after.done, row.after.status]).toEqual([12, 10, "warn"]);
  });

  it("경영통계학은 비즈니스통계학으로 대체할 수 있다", () => {
    const courses = [...DEMO_PROFILE.courses.filter((c) => c.id !== "biz-stat"), { id: "biz-bstat", grade: "B0" as const, semester: 4 }];
    const item = graduationCheck({ ...DEMO_PROFILE, courses }, CURRICULUM).find((g) => g.key === "doubleRequired")!;
    expect([item.done, item.missing.includes("경영통계학")]).toEqual([7, false]);
  });

  it("영어 성적: 입력 전에는 확인 필요, 입력하면 기준과 비교", () => {
    expect(english(DEMO_PROFILE).status).toBe("check");
    expect(english({ ...DEMO_PROFILE, english: { test: "toeic", score: 805 } }).status).toBe("ok");
    const low = english({ ...DEMO_PROFILE, english: { test: "toeic", score: 780 } });
    expect([low.status, low.text]).toEqual(["fail", "TOEIC 780: 기준 805까지 25 부족해요"]);
    expect(english({ ...DEMO_PROFILE, english: { test: "ielts", score: 6 } }).text).toBe("IELTS 6: 기준 6.5까지 0.5 부족해요");
  });

  it("이중전공 학부의 졸업요건은 서류 요건이라 판정하지 않는다", () => {
    const extras = extraRequirements(DEMO_PROFILE, CURRICULUM);
    expect(extras.find((x) => x.key === "doubleCondition")!.status).toBe("check");
    expect(extraRequirements({ ...DEMO_PROFILE, doubleMajor: null }, CURRICULUM).map((x) => x.key)).toEqual(["english"]);
  });
});

describe("확실하지 않으면 판정하지 않기", () => {
  it("학교 산출 성적이 없으면 국가장학금은 확인 필요", () => {
    const p = preview({ ...DEMO_PROFILE, nationalScore: undefined }, DEMO_COURSE);
    expect([p.national.before, p.national.after, p.national.reason]).toEqual(["check", "check", "noScore"]);
  });

  it("성적 70~80점은 지원구간에 따라 달라서 확인 필요", () => {
    const courses = [...DEMO_PROFILE.courses, { id: "ellt-jrw2", grade: "B0" as const, semester: 6 }];
    const p = preview({ ...DEMO_PROFILE, nationalScore: 75, courses }, DEMO_COURSE); // 15 → 13학점
    expect([p.national.before, p.national.after, p.national.reason]).toEqual(["check", "check", "scoreBand"]);
  });

  it("성적 70점 미만은 미충족", () => {
    const p = preview({ ...DEMO_PROFILE, nationalScore: 65 }, DEMO_COURSE);
    expect([p.national.before, p.national.after, p.national.reason]).toEqual(["fail", "fail", "score"]);
  });

  it("직전 학기가 아닌 과목은 국가장학금 확인 필요", () => {
    const p = preview(DEMO_PROFILE, "biz-acc");
    expect(p.inLastSemester).toBe(false);
    expect([p.national.after, p.national.reason]).toEqual(["check", "pastSemester"]);
  });

  it("F학점 과목은 이수학점에 넣지 않고, 포기하면 확인 필요", () => {
    const courses = DEMO_PROFILE.courses.map((c) => (c.id === "ellt-deb2" ? { ...c, grade: "F" as const } : c));
    const p = preview({ ...DEMO_PROFILE, courses }, "ellt-deb2");
    expect([p.national.creditsBefore, p.national.creditsAfter]).toEqual([11, 11]);
    expect([p.national.after, p.national.reason]).toEqual(["check", "fGrade"]);
    expect(p.cautions).toHaveLength(1);
  });

  it("다음 학기가 졸업학기면 국가장학금 확인 필요", () => {
    const courses = [...DEMO_PROFILE.courses, { id: "ellt-le", grade: "B+" as const, semester: 7 }];
    const p = preview({ ...DEMO_PROFILE, courses }, "ellt-le");
    expect([p.national.before, p.national.after, p.national.reason]).toEqual(["check", "check", "finalSemester"]);
  });
});

describe("신청 가능 여부", () => {
  it("누적 6학점까지는 가능, 넘으면 불가", () => {
    expect(preview({ ...DEMO_PROFILE, forfeitedCredits: 4 }, DEMO_COURSE).eligible).toBe(true);
    expect(preview({ ...DEMO_PROFILE, forfeitedCredits: 5 }, DEMO_COURSE).eligible).toBe(false);
  });

  it("전적대학 인정학점과 재수강 과목은 제외", () => {
    for (const flag of ["transferred", "retake"] as const) {
      const courses = DEMO_PROFILE.courses.map((c) => (c.id === DEMO_COURSE ? { ...c, [flag]: true } : c));
      expect(preview({ ...DEMO_PROFILE, courses }, DEMO_COURSE).eligible).toBe(false);
    }
  });

  it("등록학기 3회 미만은 불가", () => {
    const courses = DEMO_PROFILE.courses.filter((c) => c.semester <= 2);
    expect(preview({ ...DEMO_PROFILE, courses }, "lib-stat").eligible).toBe(false);
  });
});

// 팀에 보내는 정답표. 규칙이 바뀌어 답이 달라지면 이 테스트가 알려 줍니다.
// 일부러 바꾼 경우: `npx vitest run -u` 로 정답표 파일을 다시 만듭니다.
describe("정답표", () => {
  it("학점포기 정답표가 저장된 파일과 같다", async () => {
    await expect(forfeitSheet()).toMatchFileSnapshot("../../정답표/학점포기_정답표.csv");
  });

  it("졸업요건 정답표가 저장된 파일과 같다", async () => {
    await expect(graduationSheet()).toMatchFileSnapshot("../../정답표/졸업요건_정답표.csv");
  });
});
