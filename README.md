# Oegil (외길)

A what-if calculator for students at Hankuk University of Foreign Studies (HUFS). Before you give up a course's credits, it shows what that does to your GPA, your graduation requirements and your scholarships.

**[Try it](https://oegil.vercel.app)** (in Korean; press **예시 학생으로 둘러보기** to load a sample student) · [한국어 README](README.ko.md)

| Graduation check | Giving up a course | Asking about it |
|:---:|:---:|:---:|
| <img src="docs/graduation.jpg" width="250" alt="Graduation screen: 98 of 134 credits done, 36 left, and four required courses still missing"> | <img src="docs/forfeit.jpg" width="250" alt="Forfeit screen: the GPA goes up, but the student no longer meets the national scholarship's minimum"> | <img src="docs/chat.jpg" width="250" alt="Chat screen: the answer shows the GPA going from 3.00 to 3.36 and scholarship credits from 13 to 11"> |

## The problem

From fall 2026, HUFS changed the rules for giving up credits you've already earned (학점포기). It takes a bad grade off your transcript, but it can also cost you a scholarship, because each one counts the dropped course differently:

- **National scholarship (국가장학금):** the credits are gone, but the grade still counts.
- **University scholarships (교내장학금):** judged on your record from before you gave the course up.

The sample student gives up a D in a two-credit writing course. Their semester GPA goes from 3.00 to 3.36. Their credits go from 13 to 11, one short of the 12 the national scholarship asks for.

## What it does

- **Graduation check:** credits by area, and which required courses are missing.
- **Forfeit preview:** whether you can apply, then graduation, GPA and scholarships before and after.
- **Scholarship matching:** compares your record with each notice's conditions and says how far off you are.
- **Course import:** reads a screenshot of your timetable or grades on your own device. The image isn't uploaded.
- **Chat:** answers a set of common questions with numbers from the rule code. The wording is pre-written. No language model is connected.

## How it decides

```mermaid
flowchart LR
    A["Your courses<br/>(kept in the browser)"] --> B["Rules<br/>src/lib/rules.ts"]
    S["School notices<br/>(quote, link, date checked)"] --> B
    B --> C["Met / Not met /<br/>Needs checking"]
    B --> D["Spreadsheets for<br/>people to check"]
    C --> E["Screens and chat"]
```

- **Rules do the math.** Every verdict comes from plain functions, and the screens only explain the result.
- **When it doesn't know, it says so.** Missing information shows as "needs checking" (확인 필요), never as a pass.
- **Every result shows its source:** the sentence from the notice, a link, and the date it was last checked.
- **You don't need to read code to check it.** 23 forfeit cases and 10 graduation cases are exported to [spreadsheets](정답표) with columns for marking each answer right or wrong. The tests fail if the rules stop matching those files.

## Limits

This is a prototype. Don't use it for a real decision.

- It covers one combination: English Linguistics and Language Technology with a Business Administration double major, 2023 and 2024 entry.
- Some elective names and credit counts are placeholders, listed at the top of [`src/lib/data.ts`](src/lib/data.ts).
- The rules were last checked on November 11, 2026, and the review columns in the spreadsheets here are still blank.
- The scholarship notices are three made-up examples. The school's `robots.txt` blocks automated collection from its notice boards, so there isn't any.

## Run it

Needs Node.js 22.13 or newer.

```bash
npm install
npm run dev    # http://localhost:3000
npm test       # 34 tests
```

Built with Next.js 16, React 19, TypeScript, Tailwind CSS 4, Tesseract.js, SQLite and Vitest.

## Credits

Entered in the 2026 HUFS AI Campus vibe-coding contest by a student team. Minseo Kim built the app with Claude Code.

This isn't an official HUFS service. Boo©한국외국어대학교 지식출판콘텐츠원. The Boo images and the HUFS logo belong to the university and can't be reused from here.
