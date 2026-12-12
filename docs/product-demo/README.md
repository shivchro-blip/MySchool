# TN Exam Coach — Product demo deck

| File | What it is |
|------|------------|
| `TN_Exam_Coach_Product_Demo.pptx` | 18-slide product walkthrough (16:9). Each slide's speaker notes hold the demo script for that slide |
| `TN_Exam_Coach_Product_Demo.pdf` | PDF render of the same deck |
| `tooling/build_demo.js` | pptxgenjs builder used to generate the deck |

## Scope

This deck is about the product only. It has no market size, pricing, business model, go-to-market, unit economics, financials, competition or fundraising content.
The investor deck and financial model in `docs/investor/` are **unchanged** and kept separately.

## Storyline

1. Cover
2. What the product does: the learning loop, with Live, Built and Planned labels
3. The demo path: eight steps
4. Sign in (step 1)
5. Dashboard and class choice (step 2)
6. Unit page (step 3)
7. Lesson sections (step 4)
8. Lesson sections, continued (step 4)
9. Chapter practice test (step 5)
10. Score and feedback (step 6)
11. Final Exam Prep and past papers (step 7)
12. Ask AI (step 8)
13. Phone and dark mode
14. Content available today
15. Admin panel (Built)
16. How it works
17. What comes next
18. Close

## Honesty notes

- **Screenshots are real, not mock-ups.** Every screenshot comes from the current web build, captured on 12 Dec 2026 in a scripted demo session. The session was run against the local Vite dev server with a test login and no backend.
- **The 18/20 practice score is real app scoring.** The app itself produced it from scripted answers, two of which were deliberately wrong.
- **Ask AI shows no answer.** The AI service was not running during capture, and the slide says so. Ask AI is live for +1 English on the web only.
- **Status labels.**
  - "Built" marks features whose backend exists but which have no student screen. That covers AI marking of written answers and the progress data.
  - "Planned" marks features with no code yet.
- **The admin panel has no screenshots.** It is described as Built.
- **The closing slide's contact line is a placeholder** for the founder to complete.
