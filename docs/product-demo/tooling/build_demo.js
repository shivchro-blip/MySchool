const pptxgen = require("pptxgenjs");
const fs = require("fs");
const path = require("path");
const React = require("react");
const ReactDOMServer = require("react-dom/server");
const sharp = require("sharp");
const lu = require("react-icons/lu");
const { applyTheme } = require("/root/.claude/skills/synced/e9116094-471e-40bc-b730-d5579f0fc943_b59fcfa0-077c-4975-b309-09d02d70dc13/pptx/scripts/apply_theme.js");

const DIR = __dirname;
const OUT = process.env.OUT || "/home/user/MySchool/docs/product-demo/TN_Exam_Coach_Product_Demo.pptx";

const THEME = {
  name: "TN Exam Coach",
  headFontFace: "Cambria",
  bodyFontFace: "Calibri",
  colors: {
    dk1: "1C2B28", lt1: "FFFFFF", dk2: "0E3B33", lt2: "EAF3F0",
    accent1: "2A7B6F", accent2: "C8962E", accent3: "7FA89E", accent4: "B4483C",
    accent5: "2F5F8A", accent6: "5F6F6B", hlink: "2A7B6F", folHlink: "0E3B33",
  },
};
const HX = THEME.colors;

const pres = new pptxgen();
pres.layout = "LAYOUT_WIDE";
pres.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };
pres.title = "TN Exam Coach — Product demo";
pres.subject = "Product demo walkthrough, December 2026";
pres.author = "TN Exam Coach founder";
const C = pres.SchemeColor;

const W = 13.333, H = 7.5, MX = 0.6;
const FOOT = "TN Exam Coach  ·  Product demo  ·  December 2026";
const CAP = "Real screens from the current web build, captured 12 Dec 2026 in a scripted demo session. No mock-ups.";

pres.defineSlideMaster({
  title: "DARK",
  background: { color: C.text2 },
  objects: [],
  slideNumber: { x: W - 1.1, y: H - 0.5, w: 0.6, h: 0.3, fontSize: 10, color: C.accent3, align: "right" },
});
pres.defineSlideMaster({
  title: "CONTENT",
  background: { color: C.background1 },
  objects: [
    { placeholder: { options: { name: "title", type: "title", x: MX, y: 0.35, w: W - 2 * MX, h: 0.85, fontFace: THEME.headFontFace, fontSize: 32, bold: true, color: C.text2, valign: "middle", align: "left", margin: 0 }, text: "" } },
    { text: { text: FOOT, options: { x: MX, y: H - 0.5, w: 9, h: 0.3, fontSize: 10, color: C.accent6, margin: 0 } } },
  ],
  slideNumber: { x: W - 1.1, y: H - 0.5, w: 0.5, h: 0.3, fontSize: 10, color: C.accent6, align: "right" },
});

// ---------- Helpers ----------
const icoCache = {};
async function icon(name, color, size = 256) {
  const key = name + color;
  if (icoCache[key]) return icoCache[key];
  const svg = ReactDOMServer.renderToStaticMarkup(React.createElement(lu[name], { color: "#" + color, size: String(size) }));
  const buf = await sharp(Buffer.from(svg)).png().toBuffer();
  return (icoCache[key] = "image/png;base64," + buf.toString("base64"));
}
function img(file) { return "image/" + (file.endsWith(".png") ? "png" : "jpeg") + ";base64," + fs.readFileSync(path.join(DIR, file)).toString("base64"); }
function T(slide, text, o) { slide.addText(text, Object.assign({ isTextBox: true, margin: 0, valign: "top", color: C.text1, fontSize: 14 }, o)); }
function card(slide, x, y, w, h, fill, name) {
  slide.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h, rectRadius: 0.12, fill: { color: fill || C.background2 }, line: { color: fill || C.background2, width: 0 }, objectName: name });
}
async function iconCircle(slide, x, y, d, name, bg, fg) {
  slide.addShape(pres.shapes.OVAL, { x, y, w: d, h: d, fill: { color: bg }, line: { color: bg, width: 0 } });
  const pad = d * 0.24;
  slide.addImage({ data: await icon(name, fg), x: x + pad, y: y + pad, w: d - 2 * pad, h: d - 2 * pad });
}
function numCircle(slide, x, y, d, n, bg) {
  slide.addShape(pres.shapes.OVAL, { x, y, w: d, h: d, fill: { color: bg || HX.accent1 }, line: { color: bg || HX.accent1, width: 0 } });
  T(slide, String(n), { x, y, w: d, h: d, fontSize: d > 0.5 ? 18 : 13, bold: true, color: "FFFFFF", align: "center", valign: "middle" });
}
const STATUS = { Live: HX.accent1, Built: HX.accent2, Planned: HX.accent6 };
function chip(slide, x, y, label, w = 1.05) {
  slide.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h: 0.3, rectRadius: 0.15, fill: { color: STATUS[label] }, line: { color: STATUS[label], width: 0 } });
  T(slide, label, { x, y, w, h: 0.3, fontSize: 11, bold: true, color: "FFFFFF", align: "center", valign: "middle" });
}
function caption(slide, text, y = H - 0.92) { T(slide, text, { x: MX, y, w: W - 2 * MX, h: 0.3, fontSize: 10, italic: true, color: C.accent6, valign: "bottom" }); }
// framed screenshot: thin border so white app screens separate from the white slide
function shot(slide, file, x, y, w, h, alt) {
  slide.addShape(pres.shapes.RECTANGLE, { x: x - 0.02, y: y - 0.02, w: w + 0.04, h: h + 0.04, fill: { color: "D5DFDC" }, line: { color: "D5DFDC", width: 0 } });
  slide.addImage({ data: img(file), x, y, w, h, altText: alt });
}
function label(slide, text, x, y, w) { T(slide, text, { x, y, w, h: 0.3, fontSize: 12, bold: true, color: C.accent1 }); }
function bullets(slide, items, o) {
  T(slide, items.map((t, k) => (typeof t === "string"
    ? { text: t, options: { bullet: { indent: 16 }, breakLine: k < items.length - 1 } }
    : { text: t[0], options: Object.assign({ bullet: { indent: 16 }, breakLine: k < items.length - 1 }, t[1]) })),
  Object.assign({ fontSize: 15, paraSpaceAfter: 8 }, o));
}
// step badge to the right of the title
function step(slide, n, total = 8) {
  T(slide, `STEP ${n} OF ${total}`, { x: W - MX - 2.9, y: 0.14, w: 1.7, h: 0.26, fontSize: 10, bold: true, color: C.accent2, align: "right", charSpacing: 1.5 });
}
function addContent(section, title) {
  const s = pres.addSlide({ masterName: "CONTENT", sectionTitle: section });
  s.addText(title, { placeholder: "title" });
  return s;
}

(async () => {
  // ===== 1 Cover =====
  pres.addSection({ title: "Opening" });
  let s = pres.addSlide({ masterName: "DARK", sectionTitle: "Opening" });
  card(s, 8.55, 1.25, 4.1, 4.1, "FFFFFF", "Logo card");
  s.addImage({ data: img("logo_live.png"), x: 8.75, y: 1.45, w: 3.7, h: 3.7, altText: "Yadhum logo as used in the live app" });
  T(s, "PRODUCT DEMO  ·  DECEMBER 2026", { x: MX, y: 1.0, w: 7.5, h: 0.35, fontSize: 13, bold: true, color: C.accent2, charSpacing: 2 });
  T(s, "TN Exam Coach", { x: MX, y: 1.5, w: 7.6, h: 1.1, fontSize: 54, bold: true, color: "FFFFFF", fontFace: THEME.headFontFace });
  T(s, "Study, practise and prepare for the board exam, chapter by chapter, for Tamil Nadu State Board +1 and +2 students", { x: MX, y: 2.75, w: 7.4, h: 1.0, fontSize: 22, color: C.background2 });
  T(s, [
    { text: "Learn  →  Ask  →  Practise  →  Improve", options: { bold: true, color: C.accent2 } },
  ], { x: MX, y: 4.1, w: 7.3, h: 0.45, fontSize: 20 });
  T(s, "A walkthrough of the working product using real screens  ·  Brand shown in the app: Yadhum", { x: MX, y: 5.75, w: 12, h: 0.4, fontSize: 12, color: C.accent3 });
  s.addNotes("Opening (30 seconds). This is a product walkthrough, not a business pitch. Everything you will see is the real web app as it runs today, captured from the current build on 12 December 2026. Where something is built but not yet on screen, or only planned, the slide says so with a coloured label: Live, Built or Planned. The brand shown inside the app is Yadhum.");

  // ===== 2 What it does =====
  s = addContent("Opening", "One place to learn each chapter and practise for the exam");
  T(s, "TN Exam Coach follows the Tamil Nadu State Board textbooks and exam pattern for +1 (Class XI) and +2 (Class XII). A student opens a prescribed chapter, studies it, tests themselves in the board format, and checks their answers.", { x: MX, y: 1.4, w: 11.6, h: 0.95, fontSize: 18 });
  const loop = [
    ["Learn", "LuBookOpen", "Live"], ["Ask", "LuMessageCircleQuestion", "Live"], ["Practise", "LuListChecks", "Live"],
    ["Write", "LuPenLine", "Built"], ["Evaluate", "LuClipboardCheck", "Built"], ["Improve", "LuTrendingUp", "Planned"],
  ];
  for (let i = 0; i < loop.length; i++) {
    const x = MX + 0.25 + i * 2.0, y = 2.85;
    await iconCircle(s, x + 0.35, y, 1.1, loop[i][1], STATUS[loop[i][2]], "FFFFFF");
    T(s, loop[i][0], { x: x - 0.1, y: y + 1.25, w: 2.0, h: 0.4, fontSize: 18, bold: true, align: "center", color: C.text2 });
    chip(s, x + 0.375, y + 1.75, loop[i][2]);
    if (i < loop.length - 1) s.addImage({ data: await icon("LuChevronRight", HX.accent3), x: x + 1.62, y: y + 0.38, w: 0.36, h: 0.36 });
  }
  T(s, [
    { text: "Live ", options: { bold: true, color: C.accent1 } }, { text: "students can use it today.   " },
    { text: "Built ", options: { bold: true, color: C.accent2 } }, { text: "the engine exists, the student screen does not yet.   " },
    { text: "Planned ", options: { bold: true, color: C.accent6 } }, { text: "not built yet." },
  ], { x: MX, y: 5.35, w: 11.8, h: 0.4, fontSize: 14 });
  T(s, "Ask AI is live for +1 English on the web. Written-answer marking by AI runs in the backend but has no student screen yet.", { x: MX, y: 5.85, w: 11.8, h: 0.4, fontSize: 14, color: C.accent6 });
  s.addNotes("The idea in one line: a study companion built around the board's own textbook and exam pattern. The learning loop is Learn, Ask, Practise, Write, Evaluate, Improve. Learn, Ask and Practise are live. Write and Evaluate, meaning AI marking of a student's written answer, exist as a backend service but the student cannot reach them yet. Improve, meaning progress tracking over time, has a page but nothing feeds it yet. I will only demo what is live.");

  // ===== 3 Demo path =====
  s = addContent("Opening", "Today's demo: one student, one chapter, start to finish");
  const path8 = [
    ["LuLogIn", "Sign in"], ["LuLayoutDashboard", "Choose class and subject"], ["LuLayers", "Open a unit"], ["LuBookOpen", "Study the lesson"],
    ["LuListChecks", "Take the chapter test"], ["LuAward", "Score and feedback"], ["LuFileText", "Final exam prep"], ["LuMessageCircleQuestion", "Ask the AI tutor"],
  ];
  for (let i = 0; i < path8.length; i++) {
    const col = i % 4, row = Math.floor(i / 4);
    const x = MX + col * 3.08, y = 1.6 + row * 2.05;
    card(s, x, y, 2.85, 1.75, C.background2, "Step " + (i + 1));
    numCircle(s, x + 0.2, y + 0.2, 0.5, i + 1);
    await iconCircle(s, x + 2.05, y + 0.2, 0.6, path8[i][0], "FFFFFF", HX.accent1);
    T(s, path8[i][1], { x: x + 0.2, y: y + 0.95, w: 2.5, h: 0.65, fontSize: 17, bold: true, color: C.text2 });
  }
  T(s, [
    { text: "Demo student: ", options: { bold: true, color: C.text2 } },
    { text: "+2 (Class XII), English, Unit 1 Prose: Two Gentlemen of Verona by A. J. Cronin. Ask AI is shown on the +1 chapter The Portrait of a Lady, where it is live." },
  ], { x: MX, y: 5.85, w: 12.1, h: 0.6, fontSize: 14 });
  s.addNotes("Here is the route we will take. Eight steps, about one minute each. We follow one +2 student through one English chapter: Two Gentlemen of Verona. For the AI tutor we switch to a +1 chapter, because Ask AI is currently switched on for +1 English only.");

  // ===== 4 Step 1 Sign in =====
  pres.addSection({ title: "Demo walkthrough" });
  s = addContent("Demo walkthrough", "Sign in with email or Google");
  step(s, 1); chip(s, W - MX - 1.05, 0.12, "Live");
  shot(s, "demo/login.jpg", MX + 0.2, 1.45, 4.6, 4.9, "Screenshot: login card with Yadhum logo, Continue with Google, and email and password fields");
  bullets(s, [
    "Email and password, or one-tap Google sign-in",
    "New students sign up, confirm their age band for consent, and pick their class",
    "The student stays signed in on that device",
    "The same account works on the web app and the Flutter app",
  ], { x: 6.0, y: 1.7, w: 6.6, h: 3.4, fontSize: 17 });
  card(s, 6.0, 5.15, 6.7, 1.0, C.background2, "Note");
  T(s, "Accounts are handled by Supabase Auth, a managed sign-in service, rather than custom code.", { x: 6.25, y: 5.27, w: 6.3, h: 0.8, fontSize: 14, color: C.text2, valign: "middle" });
  caption(s, CAP);
  s.addNotes("Step 1. The student lands on the login card. They can sign in with email and password or with Google. A new student signs up, confirms an age band for consent, and chooses their class during onboarding. For the demo we are already signed in as a +2 student.");

  // ===== 5 Step 2 Dashboard =====
  s = addContent("Demo walkthrough", "The dashboard leads straight to the student's class");
  step(s, 2); chip(s, W - MX - 1.05, 0.12, "Live");
  shot(s, "demo/dashboard.jpg", MX, 1.65, 5.9, 3.69, "Screenshot: dashboard greeting the student, with Class XII course card");
  shot(s, "demo/year2.jpg", MX + 6.23, 1.65, 5.9, 3.69, "Screenshot: Class XII page with English and Mathematics subject cards");
  label(s, "Dashboard", MX, 1.3, 5.9); label(s, "Class XII: choose a subject", MX + 6.23, 1.3, 5.9);
  T(s, "The dashboard shows the student's class and lesson count. One click opens Class XII, where each subject card shows its units. English has full lessons today; Mathematics shows its structure.", { x: MX, y: 5.55, w: 12.1, h: 0.7, fontSize: 15 });
  caption(s, CAP);
  s.addNotes("Step 2. After sign-in the dashboard greets the student and shows their course: Class XII, with its subjects and lessons. The left sidebar gives Courses, Assignments, Progress, Activity, Certificate and Messages; some of those pages are still placeholders. We click into Class XII and pick English. Mathematics is there with its unit structure, but its lessons are not written yet.");

  // ===== 6 Step 3 Unit page =====
  s = addContent("Demo walkthrough", "Units follow the textbook: prose, poem, supplementary");
  step(s, 3); chip(s, W - MX - 1.05, 0.12, "Live");
  shot(s, "demo/unit.jpg", MX, 1.45, 7.4, 4.63, "Screenshot: +2 English page with Final Exam Prep card, previous-year paper buttons and Unit 1 lessons");
  const u = [
    ["LuLayers", "Three lessons per unit", "Each unit holds a Prose, a Poem and a Supplementary reader lesson"],
    ["LuMousePointerClick", "Learn or Practise", "Every lesson row has both buttons, so a student can jump straight to a test"],
    ["LuFileText", "Exam prep on the same page", "Final Exam Prep and previous-year papers sit at the top of the subject"],
  ];
  for (let i = 0; i < u.length; i++) {
    const y = 1.5 + i * 1.5;
    await iconCircle(s, 8.35, y, 0.6, u[i][0], HX.accent1, "FFFFFF");
    T(s, u[i][1], { x: 9.15, y: y - 0.02, w: 3.6, h: 0.35, fontSize: 16, bold: true, color: C.text2 });
    T(s, u[i][2], { x: 9.15, y: y + 0.36, w: 3.6, h: 0.9, fontSize: 14 });
  }
  caption(s, CAP);
  s.addNotes("Step 3. This is the +2 English subject page. It mirrors the textbook: six units, and each unit has a prose lesson, a poem and a supplementary reader. Each lesson row has a Learn button and a Practice button. Above the units are the Final Exam Prep entry and the previous-year paper buttons, which we come back to in step 7. We open Unit 1 Prose: Two Gentlemen of Verona.");

  // ===== 7 Step 4 Lesson =====
  s = addContent("Demo walkthrough", "Inside a lesson: 11 sections in a fixed order");
  step(s, 4); chip(s, W - MX - 1.05, 0.12, "Live");
  shot(s, "demo/lesson.jpg", MX, 1.45, 7.4, 4.63, "Screenshot: Two Gentlemen of Verona lesson, About the Author section with contents list");
  card(s, 8.35, 1.45, 4.38, 4.63, C.background2, "Sections");
  T(s, "Every English lesson", { x: 8.6, y: 1.6, w: 3.9, h: 0.35, fontSize: 16, bold: true, color: C.text2 });
  const secs = ["About the Author", "Introduction", "The Text Explained", "Key Lines", "Glossary", "Themes & Devices", "Comprehension Q&A", "Activities", "Practice", "Attempt History", "Ask AI"];
  T(s, secs.map((t, k) => ({ text: `${String(k + 1).padStart(2, "0")}   ${t}`, options: { breakLine: k < secs.length - 1 } })), { x: 8.6, y: 2.05, w: 3.9, h: 3.9, fontSize: 14, paraSpaceAfter: 3 });
  caption(s, CAP);
  s.addNotes("Step 4. Inside the lesson. The header gives the title, author and theme tags: Love, Devotion, Sacrifice, Maturity. The left-hand contents list and the tabs show the same 11 sections, always in the same order, so a student always knows where to find things. We start on About the Author. The Next button walks the student through the sections in order.");

  // ===== 8 Lesson sections gallery =====
  s = addContent("Demo walkthrough", "Written for the exam, not just for reading");
  step(s, 4); chip(s, W - MX - 1.05, 0.12, "Live");
  const tabs = [
    ["demo/tab_text.jpg", "The Text Explained", "Screenshot: The Text Explained section"],
    ["demo/tab_keylines.jpg", "Key Lines", "Screenshot: Key Lines section with quotations and their meaning"],
    ["demo/tab_glossary.jpg", "Glossary", "Screenshot: Glossary section with textbook word meanings"],
    ["demo/tab_themes.jpg", "Themes & Devices", "Screenshot: Themes and Devices section"],
  ];
  const tw = 3.55, th = 2.2;
  tabs.forEach((t, i) => {
    const x = MX + (i % 2) * (tw + 0.3), y = 1.35 + Math.floor(i / 2) * 2.63;
    shot(s, t[0], x, y, tw, th, t[2]);
    label(s, t[1], x, y + th + 0.06, tw);
  });
  card(s, 8.35, 1.35, 4.38, 5.18, C.background2, "Why");
  T(s, "What the student gets", { x: 8.6, y: 1.5, w: 3.3, h: 0.35, fontSize: 16, bold: true, color: C.text2 });
  bullets(s, [
    "The chapter explained part by part in plain English",
    "Key lines with what they mean and why they matter",
    "Word meanings exactly as printed in the textbook",
    "Themes and literary devices the exam asks about",
    "Comprehension Q&A and activities to check understanding",
  ], { x: 8.6, y: 1.95, w: 3.95, h: 4.4, fontSize: 15 });
  caption(s, CAP);
  s.addNotes("Still step 4: a quick tour of the sections. The Text Explained breaks the story into parts. Key Lines pulls out the lines a question is likely to quote. The Glossary gives word meanings exactly as the textbook prints them, which matters for synonym and fill-in-the-blank questions. Themes and Devices covers what essay questions ask for. Comprehension Q&A and Activities follow. Every English lesson, 36 in total, has this full set.");

  // ===== 9 Step 5 Practice =====
  s = addContent("Demo walkthrough", "Chapter test in the real board-exam pattern");
  step(s, 5); chip(s, W - MX - 1.05, 0.12, "Live");
  label(s, "One question at a time", MX, 1.3, 5.9); label(s, "Review before submitting", MX + 6.23, 1.3, 5.9);
  shot(s, "demo/practice.jpg", MX, 1.65, 5.9, 3.69, "Screenshot: chapter practice test, question 1 multiple choice");
  shot(s, "demo/review.jpg", MX + 6.23, 1.65, 5.9, 3.69, "Screenshot: Review Your Answers panel showing 47 questions, 20 answered, 27 unanswered");
  const pat = [["20", "MCQs", "1 mark each"], ["10", "Reference to context", "2 marks each"], ["10", "Short answers", "3 marks each"], ["7", "Essays", "5 marks each"]];
  pat.forEach((p, i) => {
    const x = MX + i * 3.08;
    T(s, p[0], { x, y: 5.5, w: 0.75, h: 0.6, fontSize: 30, bold: true, color: C.accent1, fontFace: THEME.headFontFace, valign: "middle" });
    T(s, [{ text: p[1], options: { bold: true, color: C.text2, breakLine: true } }, { text: p[2], options: { color: C.accent6 } }], { x: x + 0.8, y: 5.5, w: 2.25, h: 0.6, fontSize: 14, valign: "middle" });
  });
  caption(s, CAP + " Answers save automatically as the student works.");
  s.addNotes("Step 5. The student clicks Practice. This chapter test has 47 questions in the same pattern as the board paper: 20 one-mark multiple-choice questions, 10 reference-to-context questions, 10 short answers and 7 essays. Questions come one at a time with Previous and Next. Drafts save automatically, so closing the tab loses nothing. Before submitting, Review Your Answers shows a map of every question: answered, unanswered, or needing correction. In this scripted session the student answered the 20 MCQs and left the written answers for self-review.");

  // ===== 10 Step 6 Results =====
  s = addContent("Demo walkthrough", "Instant score, with the right answer and a hint");
  step(s, 6); chip(s, W - MX - 1.05, 0.12, "Live");
  shot(s, "demo/result.jpg", MX, 1.45, 4.8, 4.36, "Screenshot: Exam Submitted, MCQ score 18 out of 20, 90 per cent");
  shot(s, "demo/feedback.jpg", MX + 5.1, 1.45, 3.49, 4.36, "Screenshot: MCQ review, question 4 answered wrongly with correct option and hint shown");
  const r = [
    ["LuAward", "MCQs scored instantly", "18 / 20 (90%) in this demo session"],
    ["LuCircleCheck", "Every MCQ reviewed", "Wrong choices struck through, the right one marked, plus a hint"],
    ["LuPenLine", "Written answers", "Shown beside model answers for self-checking"],
    ["LuHistory", "Attempt history", "Each attempt saved with score and date"],
  ];
  for (let i = 0; i < r.length; i++) {
    const y = 1.45 + i * 1.12;
    await iconCircle(s, 9.0, y, 0.55, r[i][0], HX.accent1, "FFFFFF");
    T(s, r[i][1], { x: 9.7, y: y - 0.03, w: 3.05, h: 0.32, fontSize: 15, bold: true, color: C.text2 });
    T(s, r[i][2], { x: 9.7, y: y + 0.3, w: 3.05, h: 0.7, fontSize: 13 });
  }
  T(s, [{ text: "Built, not yet on screen: ", options: { bold: true, color: C.accent2 } }, { text: "AI marking of written answers with feedback and an improved answer." }], { x: MX, y: 6.0, w: 12.1, h: 0.35, fontSize: 14 });
  caption(s, CAP);
  s.addNotes("Step 6. On submit the MCQs are scored at once: 18 out of 20, 90 per cent, in this scripted run, where two answers were deliberately wrong. The review below lists every MCQ. Here question 4 is wrong: the chosen answer is struck through, the correct one, Nearly 12, is marked, and a hint appears: Jacopo was nearly 12. The 27 written answers are shown next to model answers so the student can compare. The attempt is saved to Attempt History. Be clear with the audience: AI marking of written answers exists in the backend but is not on this screen yet.");

  // ===== 11 Step 7 Final exam prep =====
  s = addContent("Demo walkthrough", "Final Exam Prep: past papers and full model papers");
  step(s, 7); chip(s, W - MX - 1.05, 0.12, "Live");
  label(s, "Final Exam Prep (+1 English)", MX, 1.3, 5.9); label(s, "2024 annual paper, in practice mode", MX + 6.23, 1.3, 5.9);
  shot(s, "demo/fep.jpg", MX, 1.65, 5.9, 3.69, "Screenshot: Final Exam Prep page with 2022 to 2025 annual papers, five model papers and high-priority lessons");
  shot(s, "demo/exam.jpg", MX + 6.23, 1.65, 5.9, 3.69, "Screenshot: 2024 annual exam paper, 3 hours, 90 marks, question 1");
  bullets(s, [
    "Past annual papers 2022–2025: view the paper, or practise it with the same test screen",
    "Five full-syllabus model papers per class, each with its own attempt history",
    "High-priority lessons flagged High or Medium to guide revision",
  ], { x: MX, y: 5.5, w: 12.1, h: 1.0, fontSize: 15, paraSpaceAfter: 4 });
  caption(s, CAP);
  s.addNotes("Step 7. Close to the exam, the student opens Final Exam Prep. This is +1 English. It lists the annual board papers for 2022 to 2025, each of which can be viewed or practised; five full-syllabus model papers; and a list of high-priority lessons marked High or Medium. On the right is the 2024 annual paper in practice mode: three hours, 90 marks, the same question-by-question screen and the same scoring. For +2 the papers are still marked as placeholders in the prep list.");

  // ===== 12 Step 8 Ask AI =====
  s = addContent("Demo walkthrough", "Ask the AI tutor about the chapter");
  step(s, 8); chip(s, W - MX - 1.05, 0.12, "Live");
  shot(s, "demo/askai.jpg", MX, 1.45, 8.0, 3.88, "Screenshot: Ask AI tab on The Portrait of a Lady with the AI tutor greeting and a typed question");
  card(s, 8.95, 1.45, 3.78, 3.88, C.background2, "Ask AI");
  bullets(s, [
    "Questions in the student's own words",
    "Answers draw on the prescribed chapter, not the open web",
    "Tamil translation of the answer",
    "Live for +1 English on the web today",
  ], { x: 9.2, y: 1.65, w: 3.35, h: 3.6, fontSize: 15 });
  T(s, "The answer is not shown: these screens were captured without the AI service running. In a live demo the answer appears below the question.", { x: MX, y: 5.55, w: 12.1, h: 0.6, fontSize: 14, color: C.accent6 });
  caption(s, CAP);
  s.addNotes("Step 8. Every lesson ends with Ask AI. Here, on the +1 chapter The Portrait of a Lady, the tutor greets the student and the student types: Why did the grandmother stop talking to the sparrows? The backend looks up the relevant part of the prescribed chapter and the model answers from it; the student can switch the answer to Tamil. The screenshot has no answer because it was captured without the AI service running. In a live demo, run the backend and Ollama first so the answer appears. Ask AI is live for +1 English on the web only.");

  // ===== 13 Phone and dark mode =====
  s = addContent("Demo walkthrough", "Works on a phone and in dark mode");
  chip(s, W - MX - 1.05, 0.12, "Live");
  shot(s, "demo/phone_unit.jpg", MX + 0.1, 1.4, 2.31, 4.7, "Screenshot: +2 English page on a phone-sized screen");
  shot(s, "demo/phone_lesson.jpg", MX + 2.75, 1.4, 2.31, 4.7, "Screenshot: lesson page on a phone-sized screen");
  shot(s, "demo/dark.jpg", 6.33, 1.4, 6.4, 4.0, "Screenshot: lesson Glossary section in dark mode");
  label(s, "Phone-sized screen (Pixel 7)", MX + 0.1, 6.17, 5.2);
  label(s, "Dark mode", 6.33, 5.48, 6.4);
  T(s, "The layout switches to a bottom tab bar on small screens. Dark mode is one click away in the top bar.", { x: 6.33, y: 5.85, w: 6.4, h: 0.6, fontSize: 14 });
  caption(s, CAP);
  s.addNotes("Most students will use a phone. The same web app adapts: on a phone-sized screen it gets a bottom tab bar with Home, Courses, Progress and Certs, and lessons read comfortably on a narrow screen. Dark mode is one click from the top bar, useful for late-night revision. The Flutter app currently ships as a web build; a native Android build is planned.");

  // ===== 14 Content today =====
  pres.addSection({ title: "Under the hood" });
  s = addContent("Under the hood", "What content is in the product today");
  const st = [
    ["36", "English chapters with full lessons and a practice test", "18 for +1, 18 for +2"],
    ["11", "sections in every English lesson", "from About the Author to Ask AI"],
    ["4", "+1 annual board papers to view or practise", "2022, 2023, 2024 and 2025"],
    ["10", "full-syllabus model papers", "5 for +1, 5 for +2"],
  ];
  st.forEach((v, i) => {
    const x = MX + i * 3.08;
    card(s, x, 1.45, 2.85, 2.9, C.background2, "Stat " + (i + 1));
    T(s, v[0], { x: x + 0.25, y: 1.6, w: 2.4, h: 0.95, fontSize: 52, bold: true, color: C.accent1, fontFace: THEME.headFontFace });
    T(s, v[1], { x: x + 0.25, y: 2.6, w: 2.4, h: 0.95, fontSize: 15, bold: true, color: C.text2 });
    T(s, v[2], { x: x + 0.25, y: 3.6, w: 2.4, h: 0.55, fontSize: 13, color: C.accent6 });
  });
  const gaps = [
    ["Planned", "Maths and Science lessons", "Subjects and units are set up; lesson content is not written yet"],
    ["Planned", "+2 annual papers", "Listed in Final Exam Prep but still marked as placeholders"],
  ];
  gaps.forEach((g, i) => {
    const y = 4.75 + i * 0.75;
    chip(s, MX, y + 0.05, g[0]);
    T(s, [{ text: g[1] + ":  ", options: { bold: true, color: C.text2 } }, { text: g[2] }], { x: MX + 1.3, y, w: 10.8, h: 0.4, fontSize: 15, valign: "middle" });
  });
  s.addNotes("What is in the product today. English is complete for both years: 36 chapters, each with all 11 sections and a chapter practice test. Exam prep has the four +1 annual board papers from 2022 to 2025 and five model papers for each class. Two gaps to be upfront about: Maths and Science have their subjects and units set up but no lessons yet, and the +2 annual papers are still placeholders.");

  // ===== 15 Admin =====
  s = addContent("Under the hood", "Behind the scenes: an admin panel keeps content correct");
  chip(s, W - MX - 1.05, 0.12, "Built");
  const ad = [
    ["LuShieldCheck", "Content validation", "Reviewers check each chapter's content and approve or reject it before release"],
    ["LuFileUp", "Question import", "Question banks authored as HTML are imported as structured questions with mark values"],
    ["LuUserCheck", "Human review of AI marks", "Staff can check and override any mark the AI gives"],
    ["LuWorkflow", "Content pipeline", "Textbook PDFs → structured chapter data → a searchable index the AI tutor reads from"],
  ];
  for (let i = 0; i < ad.length; i++) {
    const x = MX + (i % 2) * 6.15, y = 1.55 + Math.floor(i / 2) * 2.05;
    card(s, x, y, 5.9, 1.75, C.background2, ad[i][1]);
    await iconCircle(s, x + 0.3, y + 0.3, 0.75, ad[i][0], HX.accent2, "FFFFFF");
    T(s, ad[i][1], { x: x + 1.3, y: y + 0.3, w: 4.4, h: 0.4, fontSize: 18, bold: true, color: C.text2 });
    T(s, ad[i][2], { x: x + 1.3, y: y + 0.78, w: 4.35, h: 1.0, fontSize: 14 });
  }
  T(s, "The admin panel is a separate internal app for the content team. It is built but not shown here as screens; it is not part of the student experience.", { x: MX, y: 5.85, w: 12.1, h: 0.45, fontSize: 14, color: C.accent6 });
  s.addNotes("Students do not see this, but it is how the content stays accurate. A separate admin panel, built but internal, lets reviewers validate chapter content before release, import question banks, review and override any marks the AI gives, and run the content pipeline that turns textbook PDFs into the structured data and search index the AI tutor uses. No admin screenshots are included in this deck.");

  // ===== 16 How it works =====
  s = addContent("Under the hood", "How it works");
  const box = (x, y, w, h, lbl, sub, fill, fsz) => {
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h, rectRadius: 0.08, fill: { color: fill }, line: { color: fill, width: 0 } });
    T(s, [{ text: lbl, options: { bold: true, breakLine: !!sub } }].concat(sub ? [{ text: sub, options: { fontSize: 11 } }] : []), { x: x + 0.05, y, w: w - 0.1, h, fontSize: fsz || 14, color: "FFFFFF", align: "center", valign: "middle" });
  };
  const arrow = (x1, y1, x2, y2) => s.addShape(pres.shapes.LINE, { x: x1, y: y1, w: x2 - x1, h: y2 - y1, line: { color: HX.accent6, width: 1.25, endArrowType: "triangle" } });
  box(MX, 1.6, 2.3, 0.8, "Web app", "React", HX.accent1);
  box(MX, 2.65, 2.3, 0.8, "Flutter app", "web build today", HX.accent1);
  box(MX, 3.7, 2.3, 0.8, "Admin panel", "internal", HX.accent1);
  box(3.55, 2.4, 2.1, 1.35, "Backend API", "FastAPI", HX.dk2);
  [2.0, 3.05, 4.1].forEach(y => arrow(MX + 2.3, y, 3.55, 3.07));
  box(6.1, 1.6, 2.5, 0.8, "Supabase", "accounts and data", HX.accent5);
  box(6.1, 2.65, 2.5, 0.8, "Syllabus index", "ChromaDB", HX.accent5);
  box(6.1, 3.7, 2.5, 0.8, "AIGate", "one door for all AI calls", HX.accent2);
  [2.0, 3.05, 4.1].forEach(y => arrow(5.65, 3.07, 6.1, y));
  box(6.1, 4.95, 1.2, 0.8, "Local model", "Mistral 7B", HX.accent6, 12);
  box(7.4, 4.95, 1.2, 0.8, "Fallback", "hosted model", HX.accent6, 12);
  arrow(7.35, 4.5, 6.7, 4.95); arrow(7.35, 4.5, 8.0, 4.95);
  card(s, 8.95, 1.6, 3.78, 4.15, C.background2, "Why answers stay on syllabus");
  T(s, "Why answers stay on the syllabus", { x: 9.2, y: 1.75, w: 3.3, h: 0.35, fontSize: 15, bold: true, color: C.accent1 });
  bullets(s, [
    "The AI is given passages from the prescribed chapter before it answers",
    "Board rules such as mark levels live in one place and feed every prompt",
    "Every AI request passes through AIGate, which applies limits and reuses cached answers",
    "Lessons and tests load with the app, so studying works without the AI",
  ], { x: 9.2, y: 2.2, w: 3.35, h: 3.45, fontSize: 13, paraSpaceAfter: 6 });
  T(s, "Lesson content and practice tests ship with the app itself; the backend is needed for accounts and the AI tutor.", { x: MX, y: 6.0, w: 8.0, h: 0.5, fontSize: 13, color: C.accent6 });
  s.addNotes("For technical audiences, one slide on how it works. The student apps and the admin panel talk to one FastAPI backend. Supabase holds accounts and data. The textbook chapters are indexed in ChromaDB so the AI tutor can be given the right passages before it answers. All AI calls go through a single gate, AIGate, which applies usage limits and caches answers; by default it uses a local Mistral 7B model, with a hosted model as fallback. Lessons and tests ship inside the app, so studying does not depend on the AI being up.");

  // ===== 17 What's next =====
  pres.addSection({ title: "Next" });
  s = addContent("Next", "What comes next in the product");
  const nx = [
    ["LuClipboardCheck", "AI marking on screen", "Put the built evaluation engine in front of students: marks, feedback and an improved answer", "Built"],
    ["LuCalculator", "Maths and Science lessons", "Fill the subjects and units already set up", "Planned"],
    ["LuFileText", "+2 annual papers", "Replace the placeholders in +2 Final Exam Prep", "Planned"],
    ["LuSmartphone", "Android app", "Native build of the Flutter app, which ships as web today", "Planned"],
    ["LuTrendingUp", "Progress tracking", "Feed real attempts into the Progress page", "Built"],
    ["LuUsers", "Teacher view", "Let a teacher follow a class's practice and results", "Planned"],
  ];
  for (let i = 0; i < nx.length; i++) {
    const x = MX + (i % 3) * 4.1, y = 1.45 + Math.floor(i / 3) * 2.5;
    card(s, x, y, 3.85, 2.25, C.background2, nx[i][1]);
    await iconCircle(s, x + 0.25, y + 0.25, 0.65, nx[i][0], STATUS[nx[i][3]], "FFFFFF");
    chip(s, x + 2.55, y + 0.42, nx[i][3]);
    T(s, nx[i][1], { x: x + 0.25, y: y + 1.0, w: 3.4, h: 0.38, fontSize: 17, bold: true, color: C.text2 });
    T(s, nx[i][2], { x: x + 0.25, y: y + 1.4, w: 3.4, h: 0.75, fontSize: 13 });
  }
  T(s, "Built = backend exists, student screen to come.  Planned = not started.", { x: MX, y: 6.5, w: 12.1, h: 0.3, fontSize: 12, color: C.accent6 });
  s.addNotes("What comes next, product only. First, put AI marking of written answers on screen: the engine is built, the student screen is not. Second, Maths and Science lessons. Third, the +2 annual papers. Fourth, a native Android build of the Flutter app. Fifth, connect the Progress page to real attempt data; the backend for it exists. Sixth, a teacher view of a class's practice. No dates are given here on purpose.");

  // ===== 18 Close =====
  s = pres.addSlide({ masterName: "DARK", sectionTitle: "Next" });
  card(s, 8.55, 1.25, 4.1, 4.1, "FFFFFF", "Logo card");
  s.addImage({ data: img("logo_live.png"), x: 8.75, y: 1.45, w: 3.7, h: 3.7, altText: "Yadhum logo as used in the live app" });
  T(s, "THANK YOU", { x: MX, y: 1.0, w: 7.5, h: 0.35, fontSize: 13, bold: true, color: C.accent2, charSpacing: 2 });
  T(s, "See it live", { x: MX, y: 1.5, w: 9, h: 1.0, fontSize: 48, bold: true, color: "FFFFFF", fontFace: THEME.headFontFace });
  T(s, "The full walkthrough runs in a browser in about ten minutes: sign in, study a chapter, take its test, see the score, and ask the AI tutor a question.", { x: MX, y: 2.7, w: 7.5, h: 1.0, fontSize: 20, color: C.background2 });
  const recap = [["LuBookOpen", "Learn"], ["LuMessageCircleQuestion", "Ask"], ["LuListChecks", "Practise"], ["LuAward", "Improve"]];
  for (let i = 0; i < recap.length; i++) {
    const x = MX + i * 1.95;
    await iconCircle(s, x, 4.15, 0.75, recap[i][0], HX.accent1, "FFFFFF");
    T(s, recap[i][1], { x: x + 0.88, y: 4.15, w: 1.05, h: 0.75, fontSize: 17, bold: true, color: "FFFFFF", valign: "middle" });
  }
  T(s, "Contact: founder name, email and phone to be added", { x: MX, y: 6.2, w: 12, h: 0.4, fontSize: 13, color: C.accent3 });
  s.addNotes("Close. Offer to run the same walkthrough live. Before a live demo: start the backend and the local model so Ask AI answers appear, sign in with a demo account set to +2, and keep Two Gentlemen of Verona and The Portrait of a Lady open in tabs. Contact details still need to be added to this slide.");

  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  await pres.writeFile({ fileName: OUT });
  await applyTheme(OUT, THEME);
  console.log("wrote", OUT);
})().catch(e => { console.error(e); process.exit(1); });
