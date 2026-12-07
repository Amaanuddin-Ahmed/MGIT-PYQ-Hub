#!/usr/bin/env node
'use strict';

/**
 * Expand data/first-year/*.source.js into canonical QUESTIONS_DATABASE records
 * inside pyq-data.js, then refresh the target-subject counts.
 *
 * pyq-data.js remains the canonical runtime data file. This script only exists
 * so a 450+ question transcription can be reviewed, diffed and regenerated
 * without hand-editing JSON. Regenerate the browser banks afterwards with
 * `npm run build:runtime-data`.
 */

const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const dataPath = path.join(root, 'pyq-data.js');
const catalogPath = path.join(root, 'data', 'semesters-catalog.js');
const source = require(path.join(root, 'data', 'first-year', 'index.js'));

const TARGET_IDS = ['PPS', 'EC', 'EDC', 'ENG', 'AEP', 'EGCAD'];
const SUBJECT_NAMES = {
  PPS: 'PPS',
  EC: 'EC',
  EDC: 'EDC',
  ENG: 'ENG',
  AEP: 'AEP',
  EGCAD: 'EGCAD'
};

function fail(message) {
  throw new Error('[first-year] ' + message);
}

function cleanText(value) {
  return String(value == null ? '' : value).replace(/\s+/g, ' ').trim();
}

function splitPipeFields(text) {
  const fields = [];
  let current = '';
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === '\\' && text[i + 1] === '|') {
      current += '|';
      i += 1;
      continue;
    }
    if (ch === '|') {
      fields.push(current);
      current = '';
      continue;
    }
    current += ch;
  }
  fields.push(current);
  return fields;
}

function splitQuestionRow(row, paperId, index) {
  if (typeof row === 'string') {
    const parts = splitPipeFields(row);
    if (parts.length < 6) {
      fail(paperId + ' row ' + (index + 1) + ' needs at least six fields: ' + JSON.stringify(row));
    }
    return {
      qno: parts[0].trim(),
      part: (parts[1] || '').trim().toUpperCase(),
      marks: Number(parts[2]),
      chapter: Number(parts[3]),
      page: Number(parts[4]),
      question: parts[5],
      orGroup: (parts[6] || '').trim(),
      orRole: (parts[7] || '').trim().toUpperCase(),
      figure: (parts[8] || '').trim(),
      figureNote: (parts[9] || '').trim(),
      // Some photographed papers keep page 2 in a separate Drive image.
      // `file` overrides the paper-level Drive id for that printed page.
      file: (parts[10] || '').trim(),
      locationHint: (parts[11] || '').trim(),
      id: (parts[12] || '').trim()
    };
  }
  return Object.assign({}, row, {
    qno: String(row.qno || '').trim(),
    part: String(row.part || '').trim().toUpperCase(),
    marks: Number(row.marks),
    chapter: Number(row.chapter),
    page: Number(row.page),
    question: String(row.question || ''),
    orGroup: row.orGroup ? String(row.orGroup).trim() : '',
    orRole: row.orRole ? String(row.orRole).trim().toUpperCase() : '',
    figure: row.figure ? String(row.figure).trim() : '',
    figureNote: row.figureNote ? String(row.figureNote).trim() : '',
    file: row.file ? String(row.file).trim() : '',
    locationHint: row.locationHint ? String(row.locationHint).trim() : '',
    choiceInstruction: row.choiceInstruction ? String(row.choiceInstruction).trim() : '',
    id: row.id ? String(row.id).trim() : ''
  });
}

function validateQuestion(q, paper, index) {
  const where = paper.id + ' row ' + (index + 1);
  if (!q.qno) fail(where + ': missing printed question number');
  if (q.part !== 'A' && q.part !== 'B' && q.part !== 'ALL') fail(where + ': part must be A, B, or ALL');
  if (!Number.isFinite(q.marks) || q.marks <= 0) fail(where + ': invalid marks ' + q.marks);
  if (!Number.isInteger(q.chapter) || q.chapter < 1 || q.chapter > 5) fail(where + ': invalid unit ' + q.chapter);
  if (!Number.isInteger(q.page) || q.page < 1) fail(where + ': invalid page ' + q.page);
  if (!q.question || !String(q.question).trim()) fail(where + ': empty question');
  if (q.orGroup && !['A', 'B'].includes(q.orRole)) fail(where + ': OR group needs orRole A/B');
  if (!q.orGroup && q.orRole) fail(where + ': orRole without orGroup');
  if (q.file && !/^[A-Za-z0-9_-]{20,}$/.test(q.file)) fail(where + ': invalid per-question Drive id');
}

function expand() {
  const bySubject = {};
  TARGET_IDS.forEach((id) => { bySubject[id] = []; });
  const paperMeta = {};

  for (const subjectId of Object.keys(source.subjects)) {
    const papers = source.subjects[subjectId] || [];
    if (!Array.isArray(papers)) fail(subjectId + ': papers must be an array');
    papers.forEach((paper, paperIndex) => {
      if (!paper.id || !paper.paperName || !paper.driveFileId) {
        fail(subjectId + ': paper is missing id/paperName/driveFileId');
      }
      if (paperMeta[paper.id]) fail('duplicate paper id ' + paper.id);
      paperMeta[paper.id] = { subjectId, paper };
      const seen = new Set();
      paper.questions.forEach((raw, index) => {
        const q = splitQuestionRow(raw, paper.id, index);
        validateQuestion(q, paper, index);
        if (seen.has(q.qno)) fail(paper.id + ': duplicate printed question number ' + q.qno);
        seen.add(q.qno);
        const safeQno = q.qno.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
        const id = q.id || (paper.id + '-' + safeQno);
        // Undated model papers keep an honest empty year list instead of
        // inventing a sitting. Every real paper still has a numeric year.
        const paperYear = Number.isFinite(paper.year) ? paper.year : null;
        const paperMonth = Number.isFinite(paper.month) ? paper.month : null;
        const sourceFileId = q.file || paper.driveFileId;
        const choiceInstr = q.choiceInstruction || paper.choiceInstruction || '';
        const locHint = q.locationHint || paper.locationHint || '';
        const appearance = {
          year: paperYear,
          month: paperMonth,
          session: paper.session || paper.label,
          examType: paper.examType,
          semester: paper.semester,
          label: paper.label,
          paperName: paper.paperName,
          driveFileId: sourceFileId,
          page: q.page,
          qno: q.qno,
          marks: q.marks,
          part: q.part
        };
        if (paper.branch) appearance.branch = paper.branch;
        if (paper.courseCode) appearance.courseCode = paper.courseCode;
        if (paper.regulation) appearance.regulation = paper.regulation;
        if (choiceInstr) appearance.choiceInstruction = choiceInstr;
        if (locHint) appearance.locationHint = locHint;

        const record = {
          id,
          subjectId,
          chapter: q.chapter,
          part: q.part,
          marks: q.marks,
          years: paperYear == null ? [] : [paperYear],
          frequency: 1,
          questionNumber: q.qno,
          topicTag: 'Unit ' + q.chapter,
          question: q.question,
          paperName: paper.paperName,
          driveFileId: sourceFileId,
          pageNumber: q.page,
          semester: paper.semester,
          examType: paper.examType,
          regulation: paper.regulation,
          paperOrder: paperIndex + 1,
          sourceOrder: index + 1,
          appearances: [appearance]
        };
        if (paper.branch) record.branch = paper.branch;
        if (paper.courseCode) record.courseCode = paper.courseCode;
        if (choiceInstr) record.choiceInstruction = choiceInstr;
        if (locHint) record.locationHint = locHint;
        if (q.orGroup) {
          record.orGroup = q.orGroup;
          record.orRole = q.orRole;
        }
        if (q.figure) record.figure = q.figure;
        if (q.figureNote) record.figureNote = q.figureNote;
        bySubject[subjectId].push(record);
      });
    });
  }

  const allIds = new Set();
  Object.values(bySubject).forEach((list) => list.forEach((q) => {
    if (allIds.has(q.id)) fail('duplicate question id ' + q.id);
    allIds.add(q.id);
  }));
  return { bySubject, paperMeta };
}

const BEGIN_MARKER = '// BEGIN GENERATED FIRST-YEAR QUESTIONS (scripts/apply-first-year-questions.js)';
const END_MARKER = '// END GENERATED FIRST-YEAR QUESTIONS';

function formatRecords(records) {
  return records
    .map((q) => JSON.stringify(q, null, 2).split('\n').map((line, i) => (i === 0 ? line : '  ' + line)).join('\n'))
    .join(',\n');
}

function patchPyqData(bySubject) {
  let text = fs.readFileSync(dataPath, 'utf8');
  const records = [];
  TARGET_IDS.forEach((id) => { records.push(...(bySubject[id] || [])); });
  const block = records.length
    ? BEGIN_MARKER + '\n' + formatRecords(records) + '\n' + END_MARKER
    : BEGIN_MARKER + '\n' + END_MARKER;

  const markedStart = text.indexOf(BEGIN_MARKER);
  const markedEnd = text.indexOf(END_MARKER);
  if (markedStart >= 0 && markedEnd > markedStart) {
    text = text.slice(0, markedStart) + block + text.slice(markedEnd + END_MARKER.length);
    fs.writeFileSync(dataPath, text, 'utf8');
    return;
  }

  // First run: the legacy 48-record block starts at the first PPS record and
  // ends immediately before the QUESTIONS_DATABASE array closer.
  const startMarker = '\n{\n  "id": "PPS-A1-0001"';
  const relativeStart = text.indexOf(startMarker);
  if (relativeStart < 0) fail('cannot locate the legacy first-year block');
  const start = relativeStart + 1;
  // Line endings may be LF or CRLF; only the array closer is significant.
  const closing = text.indexOf('\n];', start);
  if (closing < 0) fail('cannot locate the end of QUESTIONS_DATABASE');
  text = text.slice(0, start) + block + text.slice(closing);
  fs.writeFileSync(dataPath, text, 'utf8');
}

function patchCatalog(bySubject) {
  let text = fs.readFileSync(catalogPath, 'utf8');
  const counts = {};
  TARGET_IDS.forEach((id) => { counts[id] = (bySubject[id] || []).length; });
  const subjectToKey = { PPS: 's1-pps', EC: 's1-chemistry', EDC: 's1-electronics', ENG: 's2-english', AEP: 's2-physics', EGCAD: 's2-graphics' };

  Object.entries(subjectToKey).forEach(([subjectId, key]) => {
    const marker = `key: '${key}'`;
    const at = text.indexOf(marker);
    if (at < 0) fail('catalog entry not found: ' + key);
    const nextEntry = text.indexOf('\n        {', at + marker.length);
    const sliceEnd = nextEntry < 0 ? text.length : nextEntry;
    const block = text.slice(at, sliceEnd);
    const updated = block
      .replace(/indexedNotes: \d+/, 'indexedNotes: ' + countNotes(subjectId))
      .replace(/indexedPyqs: \d+/, 'indexedPyqs: ' + counts[subjectId]);
    text = text.slice(0, at) + updated + text.slice(sliceEnd);
  });
  fs.writeFileSync(catalogPath, text, 'utf8');
}

function countNotes(subjectId) {
  const { NOTES_DATA } = require(dataPath);
  return NOTES_DATA.filter((n) => n.subjectId === subjectId).length;
}

function patchSubjectsData(bySubject) {
  let text = fs.readFileSync(dataPath, 'utf8');
  TARGET_IDS.forEach((id) => {
    const marker = `"id": "${id}",`;
    const at = text.indexOf(marker);
    if (at < 0) fail('SUBJECTS_DATA entry not found: ' + id);
    const blockEnd = text.indexOf('\n  },', at);
    const block = text.slice(at, blockEnd);
    const papers = new Set((bySubject[id] || []).map((q) => q.paperName)).size;
    const updated = block
      .replace(/"paperCount": \d+/, '"paperCount": ' + papers)
      .replace(/"questionCount": \d+/, '"questionCount": ' + (bySubject[id] || []).length);
    text = text.slice(0, at) + updated + text.slice(blockEnd);
  });
  fs.writeFileSync(dataPath, text, 'utf8');
}

function patchNoteFilenames() {
  let text = fs.readFileSync(dataPath, 'utf8');
  const fixes = [
    ['"fileName": "File_Handling_in_C.pdf"', '"fileName": "Microsoft Word - File_Handling_in_C.pdf"'],
    ['"fileName": "Searching_Alg.pdf"', '"fileName": "Microsoft Word - Searching_Alg.pdf"'],
    ['"fileName": "ASSIGNMENT 1&2 QUESTIONS.pdf"', '"fileName": "ASSIGNMENT 1&2  QUESTIONS.pdf"']
  ];
  let changed = 0;
  fixes.forEach(([from, to]) => {
    if (text.includes(from)) {
      text = text.replace(from, to);
      changed += 1;
    }
  });
  fs.writeFileSync(dataPath, text, 'utf8');
  return changed;
}

function main() {
  const { bySubject } = expand();
  patchPyqData(bySubject);
  patchSubjectsData(bySubject);
  const notesFixed = patchNoteFilenames();
  patchCatalog(bySubject);

  TARGET_IDS.forEach((id) => {
    console.log(id.padEnd(6), String((bySubject[id] || []).length).padStart(4), 'questions');
  });
  console.log('Note filename fixes applied:', notesFixed);
  console.log('Wrote canonical records to pyq-data.js and target counts to semesters-catalog.js.');
  console.log('Next: npm run build:runtime-data && npm run verify');
}

if (require.main === module) main();

module.exports = { expand, formatRecords, splitQuestionRow, TARGET_IDS, BEGIN_MARKER, END_MARKER };
