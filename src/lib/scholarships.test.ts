import { describe, expect, it } from "vitest";
import { CURRICULUM, DEMO_PROFILE } from "./data";
import { matchNotice, parseNoticeInput, SAMPLE_NOTICES, type Condition, type Notice } from "./scholarships";

const TODAY = "2026-11-11";
const notice = (conditions: Condition[], deadline: string | null = "2026-12-01"): Notice => ({
  id: "n1", title: "시험 공고", org: "장학팀", kind: "교내", url: "https://example.test/notice", postedAt: null, deadline,
  amount: "", documents: "", notes: "", conditions, status: "approved", sample: false, reviewedBy: "", checkedAt: TODAY, version: 1,
});
const match = (conditions: Condition[], profile = DEMO_PROFILE) => matchNotice(profile, CURRICULUM, notice(conditions), TODAY);
const e = { evidence: "" };

// 예시 학생: 직전 학기 13학점 · 평점 3.00, 다음 학기 7학기, ELLT학과 · 이중전공 경영학부
describe("조건 비교", () => {
  it("모든 조건을 확인해 통과하면 조건 일치", () => {
    const m = match([{ type: "minCredits", value: 12, ...e }, { type: "minGpa", scope: "last", value: 2.0, ...e }]);
    expect(m.verdict).toBe("match");
  });

  it("부족한 만큼을 알려 줍니다", () => {
    const m = match([{ type: "minCredits", value: 14, ...e }, { type: "minGpa", scope: "last", value: 3.5, ...e }]);
    expect(m.verdict).toBe("partial");
    expect(m.results.map((r) => r.text)).toEqual(["14학점까지 1학점 부족해요 (직전 학기 13학점)", "직전 학기 평점이 0.50 부족해요 (3.00 / 기준 3.50)"]);
  });

  it("학생 정보가 없으면 일치라고 하지 않고 확인 필요", () => {
    const m = match([{ type: "minCredits", value: 12, ...e }, { type: "maxIncomeBracket", value: 8, ...e }]);
    expect(m.verdict).toBe("check");
    expect(match([{ type: "maxIncomeBracket", value: 8, ...e }], { ...DEMO_PROFILE, incomeBracket: 3 }).verdict).toBe("match");
    expect(match([{ type: "maxIncomeBracket", value: 8, ...e }], { ...DEMO_PROFILE, incomeBracket: 9 }).verdict).toBe("partial");
  });

  it("자동으로 확인할 수 없는 조건이 있으면 확인 필요", () => {
    expect(match([{ type: "minCredits", value: 12, ...e }, { type: "other", label: "타 장학금 수혜 여부", ...e }]).verdict).toBe("check");
  });

  it("조건을 하나도 구조화하지 못한 공고는 확인 필요", () => {
    expect(match([]).verdict).toBe("check");
  });

  it("미충족이 하나라도 있으면 모르는 조건이 있어도 일부 조건 미충족", () => {
    expect(match([{ type: "minCredits", value: 14, ...e }, { type: "residence", values: ["서울"], ...e }]).verdict).toBe("partial");
  });

  it("학과 제한: 주전공이면 통과, 이중전공만 해당하면 확인 필요", () => {
    expect(match([{ type: "major", values: ["ELLT학과"], ...e }]).verdict).toBe("match");
    expect(match([{ type: "major", values: ["경영학부"], ...e }]).verdict).toBe("check");
    expect(match([{ type: "major", values: ["중국언어문화학부"], ...e }]).verdict).toBe("partial");
  });

  it("학기 범위와 마감 여부", () => {
    expect(match([{ type: "semester", min: 2, max: 7, ...e }]).verdict).toBe("match");
    expect(match([{ type: "semester", min: 2, max: 6, ...e }]).verdict).toBe("partial");
    expect(matchNotice(DEMO_PROFILE, CURRICULUM, notice([], "2026-11-10"), TODAY).closed).toBe(true);
    expect(matchNotice(DEMO_PROFILE, CURRICULUM, notice([], "2026-11-11"), TODAY).closed).toBe(false);
  });

  it("가상 예시 공고는 예시 학생에게 일치·미충족·확인 필요가 하나씩 나오지 않고, 잘못된 일치가 없다", () => {
    const verdicts = SAMPLE_NOTICES.map((s) => matchNotice(DEMO_PROFILE, CURRICULUM, { ...notice([]), ...s }, TODAY).verdict);
    expect(verdicts).toEqual(["check", "partial", "check"]);
  });
});

describe("검수 화면 입력 확인", () => {
  const ok = { title: "공고", org: "장학팀", kind: "교외", url: "https://example.test/a", deadline: "2026-12-01", conditions: [{ type: "minCredits", value: 12, evidence: "12학점 이상" }] };

  it("올바른 입력은 정리해서 돌려준다", () => {
    const parsed = parseNoticeInput(ok);
    expect(typeof parsed).toBe("object");
    expect((parsed as { conditions: Condition[] }).conditions).toHaveLength(1);
  });

  it("잘못된 입력은 이유를 알려 준다", () => {
    expect(parseNoticeInput({ ...ok, title: " " })).toBe("제목을 입력해 주세요.");
    expect(parseNoticeInput({ ...ok, url: "javascript:alert(1)" })).toBe("원문 링크는 http(s) 주소여야 해요.");
    expect(parseNoticeInput({ ...ok, kind: "기타" })).toBe("장학 종류를 골라 주세요.");
    expect(parseNoticeInput({ ...ok, deadline: "12/1" })).toBe("날짜는 2026-11-30 같은 형식이어야 해요.");
    expect(parseNoticeInput({ ...ok, conditions: [{ type: "minGpa", scope: "last", value: 9 }] })).toBe("1번째 조건의 값을 확인해 주세요.");
    expect(parseNoticeInput({ ...ok, conditions: [{ type: "unknown" }] })).toBe("1번째 조건의 값을 확인해 주세요.");
  });
});
