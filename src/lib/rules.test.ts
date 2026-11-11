import { describe, expect, it } from "vitest";
import { CURRICULUM, DEMO_COURSE, DEMO_PROFILE } from "./data";
import { forfeitPreview, graduationCheck } from "./rules";

// 시연 시나리오 정답표. 숫자는 장학팀 안내(2026.6.18)의 예시와 같습니다: 13학점/평점 3.0, 2학점 D0 포기
describe("시연 시나리오", () => {
  const grad = Object.fromEntries(graduationCheck(DEMO_PROFILE, CURRICULUM).map((g) => [g.key, g]));

  it("졸업요건", () => {
    expect([grad.total.done, grad.total.need, grad.total.status]).toEqual([98, 134, "warn"]);
    expect([grad.majorRequired.done, grad.majorRequired.need, grad.majorRequired.status]).toEqual([5, 6, "fail"]);
    expect([grad.double.done, grad.double.need]).toEqual([21, 42]);
    expect([grad.doubleRequired.done, grad.doubleRequired.need]).toEqual([7, 10]);
    expect(grad.doubleRequired.missing).toEqual(["운영관리", "국제경영론", "경영정보학개론"]);
    expect(grad.liberal.status).toBe("ok");
  });

  it("Critical Writing (2) (D0, 2학점, 전공필수) 포기", () => {
    const p = forfeitPreview(DEMO_PROFILE, CURRICULUM, DEMO_COURSE)!;
    expect(p.eligible).toBe(true);
    expect([p.capBefore, p.capAfter]).toEqual([0, 2]);
    expect(p.gpa.before.toFixed(2)).toBe("3.00");
    expect(p.gpa.after.toFixed(2)).toBe("3.36");
    expect([p.national.creditsBefore, p.national.creditsAfter]).toEqual([13, 11]);
    expect([p.national.before, p.national.after]).toEqual(["ok", "fail"]);
    expect(p.campus).toEqual({ credits: 13, gpa: 3 });
    const req = p.graduation.find((g) => g.before.key === "majorRequired")!;
    expect([req.before.done, req.after.done]).toEqual([5, 4]);
  });
});

describe("확실하지 않으면 판정하지 않기", () => {
  it("학교 산출 성적이 없으면 국가장학금은 확인 필요", () => {
    const p = forfeitPreview({ ...DEMO_PROFILE, nationalScore: undefined }, CURRICULUM, DEMO_COURSE)!;
    expect([p.national.before, p.national.after]).toEqual(["check", "check"]);
  });

  it("직전 학기가 아닌 과목은 국가장학금 확인 필요", () => {
    const p = forfeitPreview(DEMO_PROFILE, CURRICULUM, "biz-acc")!;
    expect(p.inLastSemester).toBe(false);
    expect(p.national.after).toBe("check");
  });
});

describe("신청 가능 여부", () => {
  it("누적 6학점 한도", () => {
    const p = forfeitPreview({ ...DEMO_PROFILE, forfeitedCredits: 5 }, CURRICULUM, DEMO_COURSE)!;
    expect(p.eligible).toBe(false);
  });

  it("전적대학 인정학점은 제외", () => {
    const courses = DEMO_PROFILE.courses.map((c) => (c.id === DEMO_COURSE ? { ...c, transferred: true } : c));
    expect(forfeitPreview({ ...DEMO_PROFILE, courses }, CURRICULUM, DEMO_COURSE)!.eligible).toBe(false);
  });
});
