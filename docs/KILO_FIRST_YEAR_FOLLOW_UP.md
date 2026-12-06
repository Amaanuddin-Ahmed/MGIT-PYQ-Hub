# Kilo follow-up: finish and independently verify the MGIT first-year library

**Owner verdict, 6 December 2026.** The first-year navigation and 42 linked note records are a usable starting point. Six out of six new question banks are empty. The live Drive inventory contains 32 files in the six paper folders. Kilo missed 16 images, two same-named chemistry files collided during download, and the draft shows six first-year subjects in Semester 3. The draft needs corrections before production.

## Message Amaan can paste into Kilo

> Continue your existing six-subject implementation on `codex/kilo-sem12-audit` in `Amaanuddin-Ahmed/MGIT-PYQ-Hub`. Your original draft is preserved at `1fffa60`. Read this entire handoff and my original `MGIT_PYQ_Hub_Master_Prompt.txt`. Use this independent audit to correct your previous report. Work through the six subjects in the order below. Perform the extraction, academic review, website integration and browser tests yourself. Commit your corrections and send me the preview, source reconciliation, and remaining exceptions. Keep production on the working version until the Semester 3 regression and the release checks below are resolved. Give me actual counts and evidence for each subject, including anything you could not verify.

## 1. Verified starting point

| Subject | Course | Unique note files in Drive / linked in draft | Draft notes by unit I–V | Files in the paper folder | Indexed questions |
|---|---|---:|---|---|---:|
| Programming for Problem Solving | CS101ES | 18 / 18 | 6, 3, 2, 4, 3 | 15 JPEGs | 0 |
| Engineering Chemistry | CH101BS | 9 / 9 | 2, 2, 1, 3, 1 | 5 PDFs | 0 |
| Electronic Devices and Circuits | EC101ES | 5 / 5 | 1, 1, 1, 1, 1 | 1 JPEG | 0 |
| Advanced Engineering Physics | PH201BS | 9 / 9 | 1, 3, 5, 0, 0 | 0 | 0 |
| English for Skill Enhancement | EN201HS | 0 / 0 | 0, 0, 0, 0, 0 | 2 PDFs and 2 DOCX | 0 |
| Engineering Graphics and Computer Aided Drafting | ME201ES | 1 / 1 | 0, 1, 0, 0, 0 | 7 PDFs | 0 |
| **Total** | | **42 / 42** | | **32 source files** | **0** |

The 32 files comprise 16 JPEGs, 14 PDFs and 2 Word documents. A photo may contain part of a paper. Two files may be pages from one sitting, a model question set, or duplicate copies. Unique eligible papers, verified question occurrences, and Part A/B totals require source review. The table reports current draft placements. It does not certify every academic unit assignment. The 42 entries each carry a distinct Drive ID that matched the appropriate live Notes folder. A signed-out request returned the expected PDF, JPEG, or DOCX file signature for all 74 sources.

**Evidence to keep.** On Amaan’s machine the accompanying private inventory is at `../scratch/kilo-audit-2026-12-06/drive-snapshot.json`, relative to the website checkout. It contains the six folder pairs, all 74 provider IDs, filenames, MIME types and each note’s draft unit. It stays outside the website repo. If working from a different machine, rebuild it using the folder links below. List all pages and descendants, record the verification date, and reconcile by file ID. Keep raw documents, OCR drafts and the page-level working ledger outside the public web bundle.

| Subject | Notes folder | Paper folder |
|---|---|---|
| PPS | [Notes](https://drive.google.com/drive/folders/1gjWkFhu5p0Nfa1fc5UxTOKw9KoNAlcNx) | [Paper sources](https://drive.google.com/drive/folders/1Qak8v8-wRgIcsRXglZyzS4fOl_QNLqVR) |
| EC | [Notes](https://drive.google.com/drive/folders/1boDk6AJOWmwxdzA_9R7-wB-VelDaIqFx) | [Paper sources](https://drive.google.com/drive/folders/1NEKsnx9Z2I7cbvnTkRmlAzOLLAES8Tae) |
| EDC | [Notes](https://drive.google.com/drive/folders/15k7osxmlsK60m_Krz48D4NN04gAHf0VX) | [Paper sources](https://drive.google.com/drive/folders/1P7lsriFs5WZohacW8SINJ3ZceLZJ6fqD) |
| AEP | [Notes](https://drive.google.com/drive/folders/1dBqc_yoD7wcrHiK0GLZ0r10_MOwISG_b) | [Paper sources](https://drive.google.com/drive/folders/1B6B0_yY0DN7JPMj9lMEXmMFaj1boKkED) |
| ENG | [Notes](https://drive.google.com/drive/folders/1Z8xERLff6DMAuyi-ma1kvIyUEwtdebxx) | [Paper sources](https://drive.google.com/drive/folders/1zw_emXnvPjvDndW4eUj55c1g1c-rOM1h) |
| EGCAD | [Notes](https://drive.google.com/drive/folders/15e4f175zjIsz4yHdzWVe0Mk7hv_Vappl) | [Paper sources](https://drive.google.com/drive/folders/1rzfPHmylh6j4UaC44J9spkqWsEeLzsxX) |

## 2. What the first pass actually delivered

The site is a static JavaScript application. The semester catalog supplies the home and first-year subject tiles. `pyq-data.js` is the authoring source. `scripts/split-runtime-data.js` emits the small index used on first load and a JSON question bank per subject under `data/questions/`. The browser starts with an empty in-memory question array and fetches a bank as needed. Editing only a generated JSON file risks losing the changes on the next build.

Kilo added six canonical course records, 42 note records, six empty banks, subject-card counts, five Notes accordions and a Part A/B view with five unit slots per part. The draft PPS card shows 18 Notes and 0 PYQs. The first PPS unit opens with Enter and exposes six individual Drive links. The new chooser uses existing site code. A real question from these six subjects has yet to exercise that flow.

The committed baseline before Kilo was `b064432`. On the production domain the inspected app script, runtime index and semester catalog matched that commit. Production showed seven Semester 3 subjects and a PPS tile with zero notes/PYQs. Local changes had therefore not reached production. Kilo’s `docs/SEMESTER1_2_IMPLEMENTATION_AUDIT.md` and `PROGRESS.md` describe the draft as originally written. Correct their inaccurate claims when you finish.

## 3. Fix these defects before release

### Semester 3 shows 13 subjects

Reproduce on the draft: Home → Semester 3 → Semester End. After DM, COA, OOPJ, DBMS, SE, ES and IE, the page also shows PPS, EC, EDC, AEP, ENG and EGCAD. Production renders the original seven. The older seven runtime subject records, their notes, all seven question-bank files and the Semester 4 catalog matched the baseline in a separate comparison. The bug is in how the UI enumerates the expanded registry.

Fix both `renderSubjectsGrid` in `app.js` and the Semester 3 adapter in `getSemesterSubjects` in `data/semesters-catalog.js`. Both iterate all keys in the shared registry. Use one semester-aware source of subjects. The original seven records have no explicit semester ID and must continue to resolve as Semester 3. Keep the six new records accessible via their correct catalog IDs. Test all three Semester 3 exam choices, home/back navigation, and restoring a subject after refresh. The legacy banks contain 2,370 existing question records. This audit verified preservation, not their transcription against every historical source.

### First-year PYQ banks are never fetched through their normal entry point

In `showPyqsView`, the target branch calls `renderTargetPyqsDivision` immediately. That renderer filters `QUESTIONS_DATABASE`. The generated runtime initializes that array empty. Only the legacy route calls `ensureSubjectQuestionData` here. A target bank can contain valid questions on disk and still appear empty on a fresh visit.

Load the bank via its canonical ID, such as `PPS`, even when the tile/route ID is `s1-pps`. Await the request, handle retry and visible errors, and guard against stale responses after switching courses, going back or changing mode. An inaccessible bank needs a load error and a working Drive link. A successfully loaded empty bank needs the existing empty message. Test from a fresh session with one independently verified real question, without preloading all subjects.

### The Drive inventory omitted images and two distinct downloads shared a filename

PPS has 15 JPEGs. EDC has one JPEG whose name has no usual file extension. Discover by provider MIME type and ID. An OCR spot-check of a PPS photo identified Programming for Problem Solving in its header. OCR of the EDC file identified Electronics and MR-25. These checks establish that the sources deserve review. They do not validate every question or establish the number of exam sittings.

Chemistry has two separate files called `B.pdf`. Kilo’s own download report records 62,090 and 53,986 bytes, two different IDs, and the same output path. Only one local `B.pdf` remained at inspection. Save by Drive ID with a suitable extension, retain the original display name, re-download both, then compare page contents before deduplicating. Use IDs for provenance even when two visible titles match.

### The AI buttons and question provenance need an end-to-end test

The existing chooser has the GPT → Gemini → built-in order. Opening it sets a prompt field and a GPT URL. Its clipboard attempt is attached to the manual Copy button and Gemini action. The original prompt requires an immediate copy attempt on opening the chooser. The current prompt builder cleans text, supplies two marks when missing and truncates at 3,500 characters. The target renderer also defaults missing part/unit to A/1 and falls back to the subject folder when a question file ID is missing.

For first-year questions, copy the complete selected source text on the student’s click. Preserve code, symbols, subparts and line breaks. Keep optional provider context separate from the exact text. Report copy success only on success, allow manual selection on denial, and keep a usable manual route for long prompts. Use the requested option labels. Selecting the built-in provider calls the existing query handler; opening the chooser alone must send nothing. Verify which provider behavior actually worked and distinguish clipboard success, navigation, and a generated response. Maintain existing Semester 3 behavior.

Validate individual source IDs, supported labels, page references and syllabus mapping before indexing questions. Only display marks and session details supported by the paper. Quarantine ambiguous records for review. Preserve explicitly labeled alternatives. A subject folder link is appropriate for the overall paper collection; an individual question needs its original file and, where available, page.

### File identity and syllabus evidence are separate checks

Five draft note filename fields differ from the corresponding Drive names. Three contain the literal `u0026` instead of an ampersand, and two PPS filenames drop the `Microsoft Word - ` prefix. The IDs matched. Repair source filename metadata from the ID-based inventory and retain student-friendly titles separately. Recheck EDC scanned notes against their actual pages. For AEP compare the PDF/DOCX pairs by content and check both units covered by the assignment labelled 1 & 2. Report unique files separately from placements.

The course codes and syllabus locations were checked against the owner's official PDF. Use the 1-based PDF pages beginning at 17 for PPS, 9 for Chemistry, 15 for EDC, 29 for AEP, 33 for English and 31 for EG-CAD. Draft headings include paraphrases. For example the PPS Unit III text starts with *Top-Down Design with Functions*. Record the official topic and the evidence that places each imported question under it. Older regulations and model materials require their own labels. [Official MGIT MR-25 CSE syllabus](https://drive.google.com/file/d/1Nm78gPf9DOLaM3Hnkv3wKSxSDw84XkYp/view)

## 4. Extraction work Kilo can do on this machine

The executable at `C:\Program Files\Tesseract-OCR\tesseract.exe` returned version 5.4.0.20240606; English and orientation data are installed. A local recognition test returned the expected text, and local OCR returned text on two real PPS photos and the EDC image. The previous “no OCR” statement cannot be used as a current blocker. Recognition still requires visual proofreading. PyMuPDF also opened the syllabus and Chemistry papers.

1. **PPS first.** Inventory all 15 images, preserve orientation and original resolution, read the printed page numbers and exam headers, and group pages only when there is evidence they belong together. Check question numbering, C punctuation, braces, subscripts and alternatives against the image. Record unreadable regions for review.
2. **Engineering Chemistry.** Reconcile all five PDF IDs. Start with native text extraction. The saved descriptive Mid‑2 paper yielded 1,933 text characters on one page. The Semester End paper yielded text on both pages. The 11-page Mid‑1 model file yielded no text on pages 1–10 and 1,951 characters on page 11. Apply OCR where needed and visually verify formulae, symbols and numericals. Keep model papers and historical exams distinguishable.
3. **EDC.** Read the JPEG under its provider ID, verify the header, exam part and numbering, and retain source-page evidence for circuits. If a question needs a diagram, link the exact image and flag that dependency. Finish the Semester 1 reconciliation before importing Semester 2.
4. **AEP.** There were no files in the paper folder at the audit date. Keep verified zero counts there unless new papers arrive. The note folder includes assignments, model questions and PDF/DOCX pairs. Check content and retain accurate resource types.
5. **English.** Read all four sources. The Word files `Eng Part A.docx` and `Eng Part B.docx` contain about 4,768 and 8,617 text characters in their main XML respectively; both include English and part labels. Start with the DOCX text and inspect images/tables as needed. Check EN201HS theory versus EN251HS lab and distinguish actual examinations from model or practice sets.
6. **EG-CAD.** Inspect all seven PDFs, including apparent page/part pairs. Reconcile the sitting, scale, projection method, dimensions and diagram references. Preserve the original drawing or point students to its exact source page. Verify the one indexed note against Unit II.

For each file record provider ID, original name, MIME, document classification, page count, inspected pages, text/OCR method, and disposition. For each occurrence record subject/course, source ID, page or image, original question/subquestion label, part, MR-25 unit, exact text, alternatives and review status. Record duplicate documents and repeated questions separately. Re-run ingestion once and show stable counts and IDs. Keep raw OCR and uncertified wording out of the public question banks.

## 5. Acceptance, regression and release

| Check | This audit | Evidence Kilo must return |
|---|---|---|
| Drive discovery | 42 note files and 32 paper-folder files identified | Refresh the twelve folders, reconcile every ID, and report additions/removals since this snapshot |
| Notes identity | 42/42 draft IDs match the correct folders; source files responded signed out | Per-file content/eligibility and unit review, corrected names, unit coverage, and duplicate/placement accounting |
| PYQ coverage | All six draft banks empty; zero verified occurrences published | Unique eligible paper count, pages reviewed, verified occurrences, per-part/per-unit totals, exclusions and unresolved items for each subject |
| Notes and empty PYQ screens | Implemented; local checks described below | Keyboard, phone/desktop, theme, back/refresh, direct opening and empty/error paths |
| Per-question actions | Source review found loader and clipboard defects; no real first-year end-to-end pass | Test at least one real occurrence from each nonempty subject, correct Drive file/page, clipboard allow/deny, long text, chooser selection and cancellation |
| Regression | Existing bank files and Semester 4 catalog preserved; Semester 3 subject list fails | Seven original Semester 3 cards in all three exam views, correct counts and content, normal navigation, unchanged excluded subjects and Semester 4 |
| Release | Original stable website identified; Kilo draft checkpoint saved separately | Feature-branch commit, preview URL and observed browser results. After fixes and release approval report the production SHA/domain and repeat student-path checks |

**Local commands and evidence.** `node --check app.js`, `node --check sw.js` and `npm run verify` passed. The existing verification script checks existing summaries, startup assets and syntax. It does not prove first-year coverage, correct Drive files, or the seven-subject boundary. Compare the legacy banks with `b064432`, regenerate with `npm run build:runtime-data`, and verify that authoring data, generated files, visible counters and the source ledger agree. Keep tests or fixtures out of the academic production data.

**Browser evidence.** Local Edge at 390 px and 1280 px opened all six target subjects via their semester tiles. Each Notes view had five unit rows and the expected number of individual source links. Each PYQ view had ten part/unit slots. Pressing Enter opened Part A and its Unit I empty state in each subject. No uncaught page errors occurred in these flows. Production and local were also compared in a fresh mobile-width browser for the 7-versus-13 Semester 3 regression. A complete back/forward, dark-mode, offline, real-question and external-provider test matrix remains outstanding.

**What to return to Amaan.** One row per subject with files discovered by type, eligible notes, distinct eligible papers, pages reviewed/total, published occurrences, Part A/B by unit, duplicates and exceptions. For each remaining blocker include the original source ID, page, specific uncertainty, and attempted verification. Include commits, preview, production status, observed browser checks and one reproducible source-to-question example per populated subject. An empty AEP paper folder is an explained outcome. An unreviewed PPS image is pending work.
