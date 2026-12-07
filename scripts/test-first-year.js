#!/usr/bin/env node
'use strict';

/**
 * Deterministic first-year regression check.
 *
 * Read-only: it never rewrites files. It proves four things:
 *   1. the reviewed source transcriptions still expand to the expected counts;
 *   2. pyq-data.js holds exactly those records, in order, field-for-field;
 *   3. the generated browser banks and runtime index are in sync; and
 *   4. regeneration would be a no-op (the generated block is byte-identical).
 *
 * Run with `npm run verify:first-year`.
 */

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.join(__dirname, '..');
const { expand, formatRecords, splitQuestionRow, TARGET_IDS, BEGIN_MARKER, END_MARKER } = require('./apply-first-year-questions.js');
const { SUBJECTS_DATA, NOTES_DATA, QUESTIONS_DATABASE } = require(path.join(root, 'pyq-data.js'));

const EXPECTED = { PPS: 225, EC: 214, EDC: 25, ENG: 74, AEP: 0, EGCAD: 46 };
const TOTAL_FIRST_YEAR = 584;
const SUBJECT_TO_CATALOG_KEY = {
  PPS: 's1-pps',
  EC: 's1-chemistry',
  EDC: 's1-electronics',
  ENG: 's2-english',
  AEP: 's2-physics',
  EGCAD: 's2-graphics'
};

let checks = 0;
function assert(condition, message) {
  checks += 1;
  if (!condition) throw new Error('[first-year] ' + message);
}

function sameJson(actual, expected) {
  return JSON.stringify(actual) === JSON.stringify(expected);
}

function loadBrowserFile(relativePath) {
  const context = { window: {} };
  vm.createContext(context);
  vm.runInContext(fs.readFileSync(path.join(root, relativePath), 'utf8'), context, { filename: relativePath });
  return context.window;
}

function run() {
  const first = expand();
  const second = expand();

  // 1. Source expansion: counts, ordering and determinism.
  for (const subjectId of TARGET_IDS) {
    assert(Array.isArray(first.bySubject[subjectId]), subjectId + ': missing expanded list');
    assert(
      first.bySubject[subjectId].length === EXPECTED[subjectId],
      subjectId + ': expected ' + EXPECTED[subjectId] + ' records, got ' + first.bySubject[subjectId].length
    );
  }
  const flat = TARGET_IDS.flatMap((id) => first.bySubject[id]);
  assert(flat.length === TOTAL_FIRST_YEAR, 'expected ' + TOTAL_FIRST_YEAR + ' first-year records, got ' + flat.length);
  assert(sameJson(first, second), 'expand() is not deterministic across two runs');

  // 2. Canonical records must equal the source expansion, in order.
  const canonical = QUESTIONS_DATABASE.filter((q) => TARGET_IDS.includes(q.subjectId));
  assert(
    canonical.length === flat.length,
    'canonical first-year count ' + canonical.length + ' does not match sources ' + flat.length
  );
  canonical.forEach((record, index) => {
    const expected = flat[index];
    assert(
      sameJson(record, expected),
      'canonical record ' + index + ' (' + record.id + ') differs from its source transcription'
    );
  });

  // 3. Generated block must be byte-identical to what a fresh run would write.
  const dataText = fs.readFileSync(path.join(root, 'pyq-data.js'), 'utf8').replace(/\r\n/g, '\n');
  const begin = dataText.indexOf(BEGIN_MARKER);
  const end = dataText.indexOf(END_MARKER);
  assert(begin >= 0 && end > begin, 'pyq-data.js is missing the generated first-year block markers');
  const expectedBlock = BEGIN_MARKER + '\n' + formatRecords(flat) + '\n' + END_MARKER;
  assert(
    dataText.slice(begin, end + END_MARKER.length) === expectedBlock,
    'generated block in pyq-data.js is stale or hand-edited; re-run the generator'
  );

  // 4. Global hygiene: unique ids, valid units/parts/marks.
  const ids = new Set();
  QUESTIONS_DATABASE.forEach((q) => {
    assert(!ids.has(q.id), 'duplicate question id ' + q.id);
    ids.add(q.id);
    assert(q.chapter >= 1 && q.chapter <= 5, q.id + ': invalid unit ' + q.chapter);
    assert(q.part === 'A' || q.part === 'B' || q.part === 'ALL', q.id + ': invalid part ' + q.part);
    assert(Number.isFinite(q.marks) && q.marks > 0, q.id + ': invalid marks ' + q.marks);
    assert(q.question && String(q.question).trim(), q.id + ': empty question text');
  });
  assert(ids.size === QUESTIONS_DATABASE.length, 'duplicate question ids found');

  // 5. Every first-year record keeps honest provenance. Only the undated model
  // paper may have an empty years list, and it must carry year: null.
  canonical.forEach((q) => {
    assert(Array.isArray(q.appearances) && q.appearances.length === 1, q.id + ': expected exactly one appearance');
    const a = q.appearances[0];
    assert(a.driveFileId && q.driveFileId && a.driveFileId === q.driveFileId, q.id + ': source id mismatch');
    assert(a.page === q.pageNumber, q.id + ': page mismatch between record and appearance');
    assert(a.qno === q.questionNumber, q.id + ': question number mismatch');
    assert(a.marks === q.marks, q.id + ': marks mismatch');
    if (q.years.length === 0) {
      assert(a.year === null, q.id + ': undated record must not claim a year');
      assert(/model/i.test(q.examType || a.examType || ''), q.id + ': only a model paper may be undated');
    } else {
      assert(q.years.length === 1 && Number.isFinite(q.years[0]), q.id + ': invalid years list');
      assert(a.year === q.years[0], q.id + ': appearance year mismatch');
    }
    if (q.orGroup) {
      assert(q.orRole === 'A' || q.orRole === 'B', q.id + ': invalid OR role');
    } else {
      assert(!q.orRole, q.id + ': orRole without orGroup');
    }
  });

  // 6. Browser banks and runtime index are in sync with the canonical file.
  for (const subjectId of TARGET_IDS) {
    const bankPath = path.join(root, 'data', 'questions', subjectId.toLowerCase() + '.json');
    const bank = JSON.parse(fs.readFileSync(bankPath, 'utf8'));
    assert(
      sameJson(bank, first.bySubject[subjectId]),
      'data/questions/' + subjectId.toLowerCase() + '.json is stale; run npm run build:runtime-data'
    );
  }
  const runtime = loadBrowserFile('data/pyq-runtime.js');
  for (const subjectId of TARGET_IDS) {
    const meta = runtime.SUBJECTS_DATA[subjectId];
    assert(meta, 'runtime SUBJECTS_DATA is missing ' + subjectId);
    assert(
      meta.questionCount === EXPECTED[subjectId],
      'runtime ' + subjectId + ' questionCount ' + meta.questionCount + ' != ' + EXPECTED[subjectId]
    );
  }
  assert(Array.isArray(runtime.QUESTIONS_DATABASE) && runtime.QUESTIONS_DATABASE.length === 0,
    'runtime index must start with an empty lazy question array');

  // 7. Catalog cards advertise the verified counts.
  const catalog = loadBrowserFile('data/semesters-catalog.js').SEMESTERS_CATALOG;
  const catalogSubjects = {};
  catalog.forEach((semester) => semester.subjects.forEach((subject) => {
    catalogSubjects[subject.key] = subject;
  }));
  for (const subjectId of TARGET_IDS) {
    const key = SUBJECT_TO_CATALOG_KEY[subjectId];
    const card = catalogSubjects[key];
    assert(card, 'catalog is missing ' + key);
    assert(
      card.indexedPyqs === EXPECTED[subjectId],
      'catalog ' + key + ' indexedPyqs ' + card.indexedPyqs + ' != ' + EXPECTED[subjectId]
    );
    assert(
      card.indexedNotes === NOTES_DATA.filter((n) => n.subjectId === subjectId).length,
      'catalog ' + key + ' indexedNotes is stale'
    );
  }

  // 8. The Drive note filenames that were corrected must not regress.
  const staleNames = ['File_Handling_in_C.pdf', 'Searching_Alg.pdf', 'ASSIGNMENT 1&2 QUESTIONS.pdf'];
  const noteNames = NOTES_DATA.map((n) => n.fileName);
  staleNames.forEach((name) => {
    assert(!noteNames.includes(name), 'stale note filename returned: ' + name);
  });

  // 9. Specific transcription and provenance regressions found during review.
  // Page 2 of a photographed paper can live in a separate Drive image; those
  // records must cite that image, not the page-1 file.
  const byId = new Map(flat.map((q) => [q.id, q]));
  const mustCite = {
    'PPS-2026-JJ-SUP-6-c': '1ZleE5WTosX-9C33CUDM1KgLmSu4HWFmJ',
    'PPS-2025-JF-SUP-5-a': '1OBIhHod5a4q5PVlgeGrFQAJESGKXvYc8',
    'PPS-2025-JF-REG-5-c': '1Q-Phtm46hwlwa5UqLe8B492t7ncXI22B',
    'PPS-2024-JA-SUP-4-c': '1Tsq8e9CoCMjNLNJ4hDch4F80_aJ5KmyG',
    'PPS-2024-JF-REG-5-a': '17JRo30hRIXP_kDLLM16P0uGp17ky7eIk',
    'PPS-2023-AS-SUP-5-c': '1zzwuAT_-_EAXcB4goRyrFb5IcJa8XTsP',
    'PPS-2023-MAR-SEM2-SUP-4-a': '1m_Wyi3uHvE4D4218EM5TZvEuco6eiGR3',
    'EGCAD-2025-MID2-ECE-7': '1FGKxXEs34wOebh9TXKjy4UtGKmQTpHj8'
  };
  Object.entries(mustCite).forEach(([id, fileId]) => {
    const q = byId.get(id);
    assert(q, 'expected reviewed record is missing: ' + id);
    assert(q.driveFileId === fileId, id + ' cites the wrong source file');
    assert(q.pageNumber === 1, id + ' should cite page 1 of its own source file');
  });
  const mustNotExist = [
    'PPS-2024-JF-REG-4-c', // not printed in the photographed paper
    'PPS-2024-JF-REG-4-d',
    'PPS-2023-AS-SUP-5-a', // page 2 starts at 5.c
    'PPS-2023-AS-SUP-5-b',
    'PPS-2023-MAR-REG-5-c', // photographed paper ends at 5.b
    'PPS-2023-MAR-REG-6-a'
  ];
  mustNotExist.forEach((id) => {
    assert(!byId.has(id), 'unverified record should not be published: ' + id);
  });
  assert(byId.get('PPS-2024-JA-SUP-1-j'), 'PPS 2024 Jul/Aug is missing printed question 1.j');
  assert(byId.get('PPS-2023-AS-SUP-1-a').examType === 'Supplementary', 'PPS Aug/Sep 2023 must be labelled Supplementary');

  // 10. Source-audit regressions: Chemistry compilation p10, EDC Q5(b), EGCAD unsplit & grouped sitting, pipe safety.
  const ecNov4b = byId.get('EC-2023-NOV-MID1B-4-b');
  assert(ecNov4b, 'missing November 2023 Mid-I Chemistry Q4(b)');
  assert(ecNov4b.driveFileId === '1ft9p1hE5rQYpCTSiHCRi7bLas3AreDdy', 'EC Nov 2023 Q4(b) must link to compilation PDF');
  assert(ecNov4b.pageNumber === 10, 'EC Nov 2023 Q4(b) must cite page 10');
  assert(
    ['14.6 mg/L', '44.4 mg/L', '36 mg/L', '19.0 mg/L', '30 mg/L', 'ppm', '°Clarke'].every((s) => ecNov4b.question.includes(s)),
    'EC Nov 2023 Q4(b) must contain all five salts and units'
  );
  assert(byId.get('EC-2024-MID1-4-b').pageNumber === 11, 'EC Nov 2024 Q4(b) must remain on page 11');

  const edc5b = byId.get('EDC-2026-JAN-REG-5-b');
  assert(edc5b, 'missing EDC Q5(b)');
  assert(
    ['hib = 22Ω', 'hfb = -0.98', 'hob = 0.49μA/V', 'hrb = 2.9 x10^-4'].every((s) => edc5b.question.includes(s)),
    'EDC Q5(b) parameters do not match printed scan'
  );
  assert(/lower printed page/i.test(edc5b.locationHint || ''), 'EDC Q5(b) must carry lower-page hint');

  const egAug1a = byId.get('EGCAD-2023-AUGSEP-REG-1-a');
  assert(egAug1a && egAug1a.part === 'ALL', 'EG-CAD Aug/Sep 2023 must be unsplit (part ALL)');
  assert(!egAug1a.orGroup, 'EG-CAD Aug/Sep 2023 must not fabricate OR groups');
  assert(/five questions/i.test(egAug1a.choiceInstruction || ''), 'EG-CAD Aug/Sep 2023 must retain choice instruction');

  const egJf5a = byId.get('EGCAD-2024-JF-SUP-1-5-a');
  const egJf5b = byId.get('EGCAD-2024-JF-SUP-2-5-b');
  assert(egJf5a && egJf5b && egJf5a.paperName === egJf5b.paperName, 'Jan/Feb 2024 EG-CAD must group under one sitting');
  assert(egJf5a.driveFileId !== egJf5b.driveFileId, 'Jan/Feb 2024 Q5(a) and Q5(b) must retain their separate page PDFs');

  // Pipe-delimited parser fixture (escaped literal pipes & multiline text)
  const pipeParsed = splitQuestionRow('9|A|2|1|1|Evaluate (a \\| b) and (a \\|\\| b)\nwith truth table', 'FIXTURE', 0);
  assert(pipeParsed.question === 'Evaluate (a | b) and (a || b)\nwith truth table', 'splitQuestionRow mishandled escaped pipe/newline');

  // Home semester grouping: Sem 1-3 primary, Sem 4 upcoming
  const semById = Object.fromEntries(catalog.map((s) => [s.id, s]));
  assert(semById[2].homeGroup === 'primary', 'Semester 2 must be in primary homeGroup');
  assert(semById[4].homeGroup === 'upcoming', 'Semester 4 must remain in upcoming homeGroup');

  console.log(
    '✓ first-year data: ' + flat.length + ' records across ' + Object.keys(first.paperMeta).length +
    ' papers (' + TARGET_IDS.map((id) => id + ' ' + EXPECTED[id]).join(', ') + ')'
  );
  console.log('✓ canonical pyq-data.js matches sources field-for-field, in order');
  console.log('✓ generated block is byte-identical (regeneration is a no-op)');
  console.log('✓ ' + QUESTIONS_DATABASE.length + ' total questions have unique ids and valid units/parts/marks');
  console.log('✓ runtime banks, runtime index and catalog counts are in sync');
  console.log('ALL FIRST-YEAR CHECKS PASSED (' + checks + ' assertions).');
}

if (require.main === module) {
  try {
    run();
  } catch (error) {
    console.error('✗ ' + error.message);
    process.exit(1);
  }
}

module.exports = run;
