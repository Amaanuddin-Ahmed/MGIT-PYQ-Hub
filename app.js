
  function lockModalScroll() {
    document.body.classList.add('modal-scroll-locked');
  }

  function unlockModalScroll() {
    const modals = ['solutionModal', 'askWithModal', 'questionModal', 'geminiModal', 'notesReaderModal'];
    const anyOpen = modals.some(id => {
      const el = document.getElementById(id);
      return el && (el.open === true || (el.style.display !== 'none' && el.style.display !== ''));
    });
    if (!anyOpen) {
      document.body.classList.remove('modal-scroll-locked');
    }
  }

// Version Stamp
/**
 * MGIT PYQ Hub - Client Application Logic
 * Adheres strictly to Master Specification & User Requirements:
 * - 7 Subjects (DM, COA, OOPJ, DBMS, SE, ES, IE)
 * - 2-Column Responsive Grid with Large Icons
 * - Dynamic Top Drive Link based on selected Subject
 * - Two Division Boxes: Notes (Chapter Dropdown) & PYQs (Year Checkbox Filter & Part A/B)
 * - Question Detail Modal with Repetition, Drive Paper Reference & Tip
 * - Contribution warning + WhatsApp hand-off dialog
 * - AI Study Assistant (server-side only)
 */

(function () {
  'use strict';

  // -------------------------------------------------------------
  // Application State
  // -------------------------------------------------------------
  
  function safeLoadJson(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      if (parsed === null || parsed === undefined) return fallback;
      if (Array.isArray(fallback) && !Array.isArray(parsed)) return fallback;
      if (typeof fallback === 'object' && !Array.isArray(fallback) && (typeof parsed !== 'object' || Array.isArray(parsed))) return fallback;
      return parsed;
    } catch (err) {
      console.warn(`[Storage] Failed to parse ${key}:`, err);
      return fallback;
    }
  }

  const solutionsInFlight = {};
  const aiDraftsCache = {};
  let currentSolutionRequestId = 0;
  let activeSolutionAbortController = null;

  const state = {
    currentSubject: null,
    currentMode: null, // 'notes' or 'pyqs'
    questionDataLoading: false,
    questionDataSubject: null,
    filteredQuestions: [],
    notesChapterFilter: 'all',
    selectedYears: null,
    selectedSemesters: null,
    selectedPart: 'all', // 'all', 'A', 'B'
    repeatedOnly: false,
    pyqSearchQuery: '',
    expandedChapters: { 1: false, 2: false, 3: false, 4: false, 5: false },
    activeSemester: null, // null on Home, or 1, 2, 3, 4
    activeExam: (function() {
      try {
        const saved = localStorage.getItem('mgit_active_exam');
        return ['mid1', 'mid2', 'sem'].includes(saved) ? saved : 'sem';
      } catch (e) {
        return 'sem';
      }
    })(),
    currentView: 'home',
    appHistoryIndex: 0,
    maxAppHistoryIndex: 0,
    selectedFiles: [],
    homeScrollY: 0,
    scrollMemory: {},
    currentTourStep: 0,
    tourActive: false,
    tourTimers: [],

    // AI Chat & Sessions State
    activeChatId: null,
    geminiChats: safeLoadJson('mgit_gemini_chats', []),
    pendingGeminiImage: null,
    aiBusy: false,
    isSpeechListening: false,
    speechRecognition: null
  };

  const DRIVE_ROOT_URL = (typeof window !== 'undefined' && window.DRIVE_HUB_ROOT_URL)
    ? window.DRIVE_HUB_ROOT_URL
    : "https://drive.google.com/drive/folders/1ACP5xm7NUdgXR7Go0sUV_5lULXVKGzrF?usp=sharing";
  const SEM3_DRIVE_URL = "https://drive.google.com/drive/folders/1v_S2vjhz1mAkgfUk1WHkxIcyEMS_RlNr";

  // -------------------------------------------------------------
  // DOM Elements
  // -------------------------------------------------------------
  const el = {
    brandHomeLink: document.getElementById('brandHomeLink'),
    brandSubText: document.getElementById('brandSubText'),
    headerActions: document.querySelector('.header-actions'),
    themeToggleBtn: document.getElementById('themeToggleBtn'),
    topDriveBtn: document.getElementById('topDriveBtn'),
    topDriveBtnText: document.getElementById('topDriveBtnText'),
    appBreadcrumb: document.getElementById('appBreadcrumb'),

    semesterEntranceSection: document.getElementById('semesterEntranceSection'),
    primarySemesterGrid: document.getElementById('primarySemesterGrid'),
    upcomingSemesterGrid: document.getElementById('upcomingSemesterGrid'),

    subjectsSection: document.getElementById('subjectsSection'),
    subjectsSectionTitle: document.getElementById('subjectsSectionTitle'),
    subjectsSectionSubtitle: document.getElementById('subjectsSectionSubtitle'),
    subjectsGrid: document.getElementById('subjectsGrid'),
    mobileHeaderHistory: document.getElementById('mobileHeaderHistory'),
    attributionDivision: document.getElementById('attributionDivision'),

    // Exam Selector & Scoping Elements
    examSelectorSection: document.getElementById('examSelectorSection'),
    examCardsGrid: document.getElementById('examCardsGrid'),
    examActiveBanner: document.getElementById('examActiveBanner'),
    bannerExamTag: document.getElementById('bannerExamTag'),
    bannerExamSubtitle: document.getElementById('bannerExamSubtitle'),
    bannerChangeExamBtn: document.getElementById('bannerChangeExamBtn'),
    continueExamChipWrap: document.getElementById('continueExamChipWrap'),
    continueExamChip: document.getElementById('continueExamChip'),
    continueChipText: document.getElementById('continueChipText'),
    practiceFunDivision: document.getElementById('practiceFunDivision'),
    practiceFunCard: document.getElementById('practiceFunCard'),
    practiceSelectorModal: document.getElementById('practiceSelectorModal'),
    closePracticeModalBtn: document.getElementById('closePracticeModalBtn'),

    subjectDetailSection: document.getElementById('subjectDetailSection'),
    backToSubjectsBtn: document.getElementById('backToSubjectsBtn'),
    detailSubjectTitle: document.getElementById('detailSubjectTitle'),

    // Two-step Mode Selection Elements
    modeSelectorWrapper: document.getElementById('modeSelectorWrapper'),
    chooseNotesCard: document.getElementById('chooseNotesCard'),
    choosePyqsCard: document.getElementById('choosePyqsCard'),
    modeNotesCountText: document.getElementById('modeNotesCountText'),
    modePyqsCountText: document.getElementById('modePyqsCountText'),
    modeSwitcherBar: document.getElementById('modeSwitcherBar'),
    switchModeToSelectorBtn: document.getElementById('switchModeToSelectorBtn'),
    tabSwitchToNotes: document.getElementById('tabSwitchToNotes'),
    tabSwitchToPyqs: document.getElementById('tabSwitchToPyqs'),

    // Division Containers
    notesDivisionBox: document.getElementById('notesDivisionBox'),
    pyqsDivisionBox: document.getElementById('pyqsDivisionBox'),

    notesChapterSelect: document.getElementById('notesChapterSelect'),
    notesListContainer: document.getElementById('notesListContainer'),

    // In-site Notes Reader
    notesReaderModal: document.getElementById('notesReaderModal'),
    notesReaderBadge: document.getElementById('notesReaderBadge'),
    notesReaderTitle: document.getElementById('notesReaderTitle'),
    notesReaderMeta: document.getElementById('notesReaderMeta'),
    notesReaderDriveLink: document.getElementById('notesReaderDriveLink'),
    notesReaderSearch: document.getElementById('notesReaderSearch'),
    notesReaderSearchCount: document.getElementById('notesReaderSearchCount'),
    notesReaderWarning: document.getElementById('notesReaderWarning'),
    notesReaderBody: document.getElementById('notesReaderBody'),
    notesReaderFooterMeta: document.getElementById('notesReaderFooterMeta'),
    notesReaderTopBtn: document.getElementById('notesReaderTopBtn'),
    closeNotesReaderBtn: document.getElementById('closeNotesReaderBtn'),

    toggleAllChaptersBtn: document.getElementById('toggleAllChaptersBtn'),
    toggleAllChaptersText: document.getElementById('toggleAllChaptersText'),
    viewSubjectDrivePapersBtn: document.getElementById('viewSubjectDrivePapersBtn'),
    pyqSearchInput: document.getElementById('pyqSearchInput'),
    clearPyqSearchBtn: document.getElementById('clearPyqSearchBtn'),
    pyqFilterToggle: document.getElementById('pyqFilterToggle'),
    pyqFilterPanel: document.getElementById('pyqFilterPanel'),
    yearFilterOptions: document.getElementById('yearFilterOptions'),
    semesterFilterOptions: document.getElementById('semesterFilterOptions'),
    activeFilterCount: document.getElementById('activeFilterCount'),
    repeatedOnlyFilter: document.getElementById('repeatedOnlyFilter'),
    resetFiltersBtn: document.getElementById('resetFiltersBtn'),
    applyFiltersBtn: document.getElementById('applyFiltersBtn'),
    pyqCountBanner: document.getElementById('pyqCountBanner'),
    chapterAccordionsContainer: document.getElementById('chapterAccordionsContainer'),

    // Question Modal
    questionModal: document.getElementById('questionModal'),
    closeQuestionModalBtn: document.getElementById('closeQuestionModalBtn'),
    modalSubjectBadge: document.getElementById('modalSubjectBadge'),
    modalPartBadge: document.getElementById('modalPartBadge'),
    modalUnitBadge: document.getElementById('modalUnitBadge'),
    modalSemesterBadge: document.getElementById('modalSemesterBadge'),
    modalQuestionTitle: document.getElementById('modalQuestionTitle'),
    modalYearsAppeared: document.getElementById('modalYearsAppeared'),
    modalRecurrence: document.getElementById('modalRecurrence'),
    modalPaperName: document.getElementById('modalPaperName'),
    modalPaperInlineLink: document.getElementById('modalPaperInlineLink'),
    modalOutcome: document.getElementById('modalOutcome'),
    modalTipText: document.getElementById('modalTipText'),
    modalOpenDrivePaperBtn: document.getElementById('modalOpenDrivePaperBtn'),
    modalSolveAiBtn: document.getElementById('modalSolveAiBtn'),

    // Contribute Warning Modal
    contribWarningModal: document.getElementById('contribWarningModal'),
    closeWarningModalBtn: document.getElementById('closeWarningModalBtn'),
    cancelContribBtn: document.getElementById('cancelContribBtn'),
    agreeContribBtn: document.getElementById('agreeContribBtn'),

    // Contribute Upload Modal
    contribUploadModal: document.getElementById('contribUploadModal'),
    closeUploadModalBtn: document.getElementById('closeUploadModalBtn'),
    cancelUploadBtn: document.getElementById('cancelUploadBtn'),
    contribUploadForm: document.getElementById('contribUploadForm'),
    uploadSubjectSelect: document.getElementById('uploadSubjectSelect'),
    uploadResourceType: document.getElementById('uploadResourceType'),
    uploadChapterSelect: document.getElementById('uploadChapterSelect'),
    uploadExamYear: document.getElementById('uploadExamYear'),
    uploadContributorName: document.getElementById('uploadContributorName'),
    filePickerBox: document.getElementById('filePickerBox'),
    contribFilesInput: document.getElementById('contribFilesInput'),
    selectedFilesList: document.getElementById('selectedFilesList'),
    contribHandoffPanel: document.getElementById('contribHandoffPanel'),
    contribHandoffNote: document.getElementById('contribHandoffNote'),
    copyContribMessageBtn: document.getElementById('copyContribMessageBtn'),
    contribDoneBtn: document.getElementById('contribDoneBtn'),

    // AI Assistant Modal Elements
    floatingGeminiBtn: document.getElementById('floatingGeminiBtn'),
    geminiModal: document.getElementById('geminiModal'),
    closeGeminiModalBtn: document.getElementById('closeGeminiModalBtn'),
    geminiSidebar: document.getElementById('geminiSidebar'),
    closeGeminiSidebarBtn: document.getElementById('closeGeminiSidebarBtn'),
    toggleGeminiSidebarBtn: document.getElementById('toggleGeminiSidebarBtn'),
    newChatBtn: document.getElementById('newChatBtn'),
    clearAllHistoryBtn: document.getElementById('clearAllHistoryBtn'),
    geminiHistoryList: document.getElementById('geminiHistoryList'),
    geminiCurrentChatTitle: document.getElementById('geminiCurrentChatTitle'),
    geminiWelcomeScreen: document.getElementById('geminiWelcomeScreen'),
    toggleSuggestionsBtn: document.getElementById('toggleSuggestionsBtn'),
    geminiSuggestionsScrollBox: document.getElementById('geminiSuggestionsScrollBox'),
    suggestionsChevron: document.getElementById('suggestionsChevron'),
    geminiChatOutput: document.getElementById('geminiChatOutput'),
    geminiQueryForm: document.getElementById('geminiQueryForm'),
    geminiQueryInput: document.getElementById('geminiQueryInput'),
    geminiSendBtn: document.getElementById('geminiSendBtn'),
    geminiCameraBtn: document.getElementById('geminiCameraBtn'),
    geminiCameraInput: document.getElementById('geminiCameraInput'),
    geminiMicBtn: document.getElementById('geminiMicBtn'),
    geminiImagePreviewStrip: document.getElementById('geminiImagePreviewStrip'),
    geminiPreviewImg: document.getElementById('geminiPreviewImg'),
    removeGeminiImgBtn: document.getElementById('removeGeminiImgBtn'),
    geminiModeIndicator: document.getElementById('geminiModeIndicator'),
    geminiLivePill: document.getElementById('geminiLivePill'),
    geminiModelLabel: document.getElementById('geminiModelLabel'),
    geminiUserPillText: document.getElementById('geminiUserPillText'),
    geminiPromptGrid: document.getElementById('geminiPromptGrid'),

    // Toast & Onboarding Tour
    toastContainer: document.getElementById('toastContainer'),
    tourOverlay: document.getElementById('tourOverlay'),
    tourSpotlight: document.getElementById('tourSpotlight'),
    tourTooltip: document.getElementById('tourTooltip'),
    tourStepBadge: document.getElementById('tourStepBadge'),
    tourTitle: document.getElementById('tourTitle'),
    tourDesc: document.getElementById('tourDesc'),
    tourSkipBtn: document.getElementById('tourSkipBtn'),
    tourPrevBtn: document.getElementById('tourPrevBtn'),
    tourNextBtn: document.getElementById('tourNextBtn')
  };

  // Temp holder for contribute context
  let pendingContribContext = {
    subjectId: 'DM',
    resourceType: 'PYQ'
  };
  let lastContributionMessage = '';

  // -------------------------------------------------------------
  // Semester Registry & Subject Helpers
  // -------------------------------------------------------------
  function getSemesterInfo(semesterId) {
    if (typeof window.getSemesterEntry === 'function') {
      return window.getSemesterEntry(semesterId);
    }
    return null;
  }

  function isSem3Subject(sub) {
    if (!sub) return false;
    if (Number(sub.semesterId) === 3) return true;
    if (!sub.semesterId && typeof SUBJECTS_DATA !== 'undefined' && SUBJECTS_DATA[sub.id]) return true;
    return false;
  }

  function isTargetSubject(sub) {
    if (!sub) return false;
    return !!getTargetSubjectEntry(sub);
  }

  // Resolve the canonical SUBJECTS_DATA entry for a Semester 1/2 target subject,
  // whether the passed object comes from the semester catalog (id like 's1-pps')
  // or directly from SUBJECTS_DATA (id like 'PPS'). Match by notes/drive URL.
  function getTargetSubjectEntry(sub) {
    if (!sub || typeof SUBJECTS_DATA === 'undefined') return null;
    if (SUBJECTS_DATA[sub.id] && SUBJECTS_DATA[sub.id].semesterId && (Number(SUBJECTS_DATA[sub.id].semesterId) === 1 || Number(SUBJECTS_DATA[sub.id].semesterId) === 2)) {
      return SUBJECTS_DATA[sub.id];
    }
    const url = sub.notesUrl || sub.notesActionUrl || sub.driveUrl || '';
    for (const k of Object.keys(SUBJECTS_DATA)) {
      const s = SUBJECTS_DATA[k];
      if ((s.semesterId === 1 || s.semesterId === 2) && (s.notesUrl === url || s.driveUrl === url || s.notesFolderId === sub.notesFolderId || s.pyqsFolderId === sub.pyqsFolderId)) {
        return s;
      }
    }
    return null;
  }

  function getSubjectById(subjectId, semesterId) {
    if (!subjectId) return null;
    if (semesterId != null && typeof window.findSemesterSubject === 'function') {
      const found = window.findSemesterSubject(semesterId, subjectId);
      if (found) return found;
    }
    if (state.activeSemester != null && typeof window.findSemesterSubject === 'function') {
      const foundActive = window.findSemesterSubject(state.activeSemester, subjectId);
      if (foundActive) return foundActive;
    }
    if (typeof SUBJECTS_DATA !== 'undefined' && SUBJECTS_DATA[subjectId]) {
      return Object.assign({ semesterId: 3, hasExamSelector: true }, SUBJECTS_DATA[subjectId]);
    }
    if (Array.isArray(window.SEMESTERS_CATALOG)) {
      for (const sem of window.SEMESTERS_CATALOG) {
        if (typeof window.findSemesterSubject === 'function') {
          const match = window.findSemesterSubject(sem.id, subjectId);
          if (match) return match;
        }
      }
    }
    return null;
  }

  function clearSubjectTransientState() {
    state.currentSubject = null;
    state.currentMode = null;
    state.questionDataLoading = false;
    state.questionDataSubject = null;
    state.filteredQuestions = [];
    state.currentQuestion = null;
    state.notesChapterFilter = 'all';
    state.selectedYears = null;
    state.selectedSemesters = null;
    state.selectedPart = 'all';
    state.repeatedOnly = false;
    state.pyqSearchQuery = '';
    state.expandedChapters = { 1: false, 2: false, 3: false, 4: false, 5: false };
    if (el.pyqsDivisionBox) el.pyqsDivisionBox.setAttribute('aria-busy', 'false');
    if (el.toggleAllChaptersBtn) el.toggleAllChaptersBtn.style.display = '';
  }

  function updateBrandSubtitle() {
    const sem = state.activeSemester ? getSemesterInfo(state.activeSemester) : null;
    if (el.brandSubText) {
      el.brandSubText.textContent = sem
        ? `CSE Semester ${sem.roman} • MR-25`
        : 'CSE • MR-25';
    }
    if (el.geminiUserPillText) {
      el.geminiUserPillText.textContent = sem
        ? `MGIT CSE Sem ${sem.roman}`
        : 'MGIT CSE Hub';
    }
  }

  function renderSemesterEntrance() {
    if (!el.primarySemesterGrid || !el.upcomingSemesterGrid) return;
    const catalog = Array.isArray(window.SEMESTERS_CATALOG) ? window.SEMESTERS_CATALOG.slice() : [];
    catalog.sort((a, b) => (a.homeOrder || 99) - (b.homeOrder || 99));

    el.primarySemesterGrid.innerHTML = '';
    el.upcomingSemesterGrid.innerHTML = '';

    catalog.forEach(sem => {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = `exam-card semester-card semester-card-${sem.id}` + (sem.homeGroup === 'upcoming' ? ' semester-card-upcoming' : '');
      card.setAttribute('data-semester-id', String(sem.id));
      card.setAttribute('aria-label', `${sem.title}, ${sem.subtitle}`);

      const upcomingPill = sem.homeGroup === 'upcoming'
        ? '<span class="semester-upcoming-pill">Upcoming</span>'
        : '';

      card.innerHTML = `
        <span class="exam-card-icon-wrap semester-icon-wrap semester-icon-${sem.id}"><i class="${sem.icon || 'fa-solid fa-book'}" aria-hidden="true"></i></span>
        <span class="exam-card-name">${escapeHtml(sem.title)}</span>
        <span class="exam-card-meta">${escapeHtml(sem.subtitle || '')}</span>
        ${upcomingPill}
        <span class="exam-open-arrow" aria-hidden="true">&nearr;</span>
      `;

      card.addEventListener('click', () => openSemester(sem.id));
      if (sem.homeGroup === 'upcoming') {
        el.upcomingSemesterGrid.appendChild(card);
      } else {
        el.primarySemesterGrid.appendChild(card);
      }
    });
  }

  // -------------------------------------------------------------
  // Initialization
  // -------------------------------------------------------------
  function init() {
    try { localStorage.removeItem('mgit_user_gemini_key'); } catch (_) {}
    renderSemesterEntrance();
    renderGeminiSuggestions();
    initExamSelector();
    updatePracticeButtonsForExam(state.activeExam);
    setupEventListeners();
    loadGeminiChats();
    setupImageAndCameraAttachment();
    setupSpeechRecognition();
    initRatingPopup();
    window.setTimeout(maybeStartOnboardingTour, 900);
  }

  // -------------------------------------------------------------
  // Render Subjects in 2-Column Grid
  // -------------------------------------------------------------
  function renderSubjectsGrid() {
    if (!el.subjectsGrid) return;
    el.subjectsGrid.innerHTML = '';

    const semId = Number(state.activeSemester || 3);
    const sem = getSemesterInfo(semId);

    if (semId !== 3) {
      const subjects = typeof window.getSemesterSubjects === 'function'
        ? window.getSemesterSubjects(semId)
        : [];
      const semLabel = sem ? sem.title : `Semester ${semId}`;

      subjects.forEach((sub, idx) => {
        const card = document.createElement('button');
        card.className = `subject-card subject-${String(sub.id).toLowerCase()} subject-card-new-sem`;
        card.type = 'button';
        card.setAttribute('aria-label', `${sub.title} (${semLabel})`);
        card.setAttribute('data-subject', sub.id);
        card.setAttribute('data-semester', String(semId));
        card.style.setProperty('--sub-accent', sub.accentColor || '#2563eb');
        card.style.setProperty('--sub-bg', sub.bgColor || '#eff6ff');

        const nTotal = Number(sub.indexedNotes) || 0;
        const pTotal = Number(sub.indexedPyqs) || 0;

        card.innerHTML = `
          <span class="subject-card-header-bar">
            <span class="subject-exam-tag">${escapeHtml(semLabel)}</span>
          </span>
          <span class="subject-icon-box" style="background-color: ${sub.bgColor || '#eff6ff'}; --subject-accent: ${sub.accentColor || '#2563eb'};">
            <i class="${sub.icon || 'fa-solid fa-book'}" aria-hidden="true"></i>
          </span>
          <span class="subject-info">
            <span class="subject-short-name subject-course-title">${escapeHtml(sub.title)}</span>
            <span class="subject-meta-tags">
              <span class="subject-meta-item"><i class="fa-regular fa-file-lines" aria-hidden="true"></i> ${nTotal} Notes</span>
              <span class="subject-meta-item"><i class="fa-brands fa-google-drive" aria-hidden="true"></i> ${pTotal} PYQs</span>
            </span>
          </span>
        `;

        card.addEventListener('click', () => selectSubject(sub));
        el.subjectsGrid.appendChild(card);
      });
      return;
    }

    const examKey = state.activeExam || 'sem';
    const examConfig = getExamConfig(examKey);

    const subjectKeys = Object.keys(SUBJECTS_DATA).filter(function (key) {
      var sub = SUBJECTS_DATA[key];
      // Semester 3 renders only the legacy records with no explicit semester ID.
      // First-year records carry semesterId 1 or 2 and belong to Semester 1/2 tiles.
      return !(sub.semesterId && Number(sub.semesterId) !== 3);
    });
    subjectKeys.forEach(key => {
      const sub = Object.assign({ semesterId: 3, hasExamSelector: true }, SUBJECTS_DATA[key]);
      const card = document.createElement('button');
      card.className = `subject-card subject-${sub.id.toLowerCase()}`;
      card.type = 'button';
      card.setAttribute('aria-label', `${sub.shortName} - ${sub.title}`);
      card.setAttribute('data-subject', sub.id);
      card.style.setProperty('--sub-accent', sub.accentColor);
      card.style.setProperty('--sub-bg', sub.bgColor);

      // Notes count is exam-scoped (Mid-1: Units 1-3, Mid-2: Units 3-5, Sem: Units 1-5)
      const nTotal = NOTES_DATA.filter(n => n.subjectId === sub.id && (typeof window.isNoteInScope === 'function' ? window.isNoteInScope(n, examKey) : true)).length;

      card.innerHTML = `
        <span class="subject-card-header-bar">
          <span class="subject-exam-tag">${escapeHtml(examConfig.name)}</span>
        </span>
        <span class="subject-icon-box" style="background-color: ${sub.bgColor}; --subject-accent: ${sub.accentColor};">
          <i class="${sub.icon}"></i>
        </span>
        <span class="subject-info">
          <span class="subject-short-name">${escapeHtml(sub.shortName)}</span>
          <span class="subject-full-title">${escapeHtml(sub.title)}</span>
          <span class="subject-meta-tags">
            <span class="subject-meta-item"><i class="fa-regular fa-file-lines"></i> ${nTotal} Notes</span>
            <span class="subject-meta-item"><i class="fa-brands fa-google-drive"></i> ${sub.paperCount} Papers</span>
          </span>
        </span>
      `;

      card.addEventListener('click', () => selectSubject(sub));
      el.subjectsGrid.appendChild(card);
    });
  }

  // -------------------------------------------------------------
  // Subject Selection & Detail View
  // -------------------------------------------------------------
  
  // -------------------------------------------------------------
  // Solution Modal & Ask With AI Functions
  // -------------------------------------------------------------
  function copyTextSynchronous(text) {
    let success = false;
    let ta = null;
    try {
      ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.left = '-9999px';
      ta.style.top = '0';
      ta.setAttribute('readonly', '');
      (document.querySelector('dialog[open]') || document.body).appendChild(ta);
      ta.select();
      ta.setSelectionRange(0, 99999);
      success = document.execCommand('copy');
    } catch (e) {
      success = false;
    } finally {
      if (ta && ta.parentNode) ta.parentNode.removeChild(ta);
    }

    return success;
  }

  // The clipboard must receive the full printed question exactly as shown, with
  // no appended instructions and no character cap. Provider instructions live
  // only in the in-built assistant prompt, never in the copied text.
  function exactQuestionText(q) {
    return String((q && q.question) || '').replace(/\r\n/g, '\n').trim();
  }

  function buildAskWithAiPrompt(q) {
    return exactQuestionText(q);
  }

  function buildProviderPrompt(q, provider) {
    const sub = SUBJECTS_DATA[q.subjectId] || state.currentSubject;
    const subName = sub ? sub.title : (q.subjectId || 'Subject');
    const subCode = sub ? (sub.code || sub.shortName || '') : (q.subjectId || '');
    const unitName = sub && sub.chapters && sub.chapters[q.chapter]
      ? sub.chapters[q.chapter]
      : ('Unit ' + (q.chapter || 1));
    const partLabel = q.part === 'ALL' || q.part === 'UNSPLIT'
      ? 'Single section (no Part A/B split)'
      : ('Part ' + (q.part || 'A'));
    const context = [
      'Subject: ' + subName + (subCode ? ' (' + subCode + ')' : ''),
      'Unit ' + (q.chapter || 1) + ': ' + unitName,
      'Section: ' + partLabel,
      'Printed question number: ' + (q.questionNumber || 'not printed'),
      'Marks: ' + marksLabel(q.marks),
      q.paperName ? 'Paper: ' + q.paperName : '',
      q.branch ? 'Printed branch: ' + q.branch : '',
      q.choiceInstruction ? 'Paper instruction: ' + q.choiceInstruction : '',
      (q.figure || q.figureNote)
        ? 'Diagram/figure reference: ' + [q.figure, q.figureNote].filter(Boolean).join(' — ') + ' (Note: this assistant sees only text unless you attach a diagram photo with +.)'
        : ''
    ].filter(Boolean).join('\n');

    const instructions = {
      chatgpt: 'Act as an MGIT examiner. Answer the printed question below for the marks shown.',
      gemini: 'You are an MGIT examiner. Answer the printed question below for the marks shown.',
      builtin: 'You are the in-built MGIT study assistant. Answer the printed question below for the marks shown. Structure the answer with definitions, steps, a diagram description or formula where useful, and the key points needed for full marks.'
    };

    return (instructions[provider] || instructions.builtin) + '\n\n' + context + '\n\nQuestion:\n' + exactQuestionText(q);
  }

  let askModalGeneration = 0;

  function resizeGeminiComposer() {
    if (!el.geminiQueryInput || el.geminiQueryInput.tagName !== 'TEXTAREA') return;
    el.geminiQueryInput.style.height = 'auto';
    el.geminiQueryInput.style.height = Math.min(150, Math.max(32, el.geminiQueryInput.scrollHeight)) + 'px';
  }

  function openAskWithModal(q) {
    if (!q) return;
    const modal = document.getElementById('askWithModal');
    const promptText = buildAskWithAiPrompt(q);
    const chatgpt = document.getElementById('askOptionChatgpt');
    const gemini = document.getElementById('askOptionGemini');
    const promptField = document.getElementById('askCopyFallbackText');
    const copyButton = document.getElementById('askCopyFallbackBtn');
    const builtin = document.getElementById('askOptionBuiltin');
    const status = document.getElementById('askCopyStatus');
    const chatgptSub = document.getElementById('chatgptSub');
    const geminiSub = document.getElementById('geminiSub');
    const myGen = ++askModalGeneration;

    promptField.value = promptText;
    promptField.hidden = true;
    status.textContent = 'Copying question…';
    chatgpt.href = 'https://chatgpt.com/';
    gemini.href = 'https://gemini.google.com/app';
    if (chatgptSub) chatgptSub.textContent = 'Copying question to paste into ChatGPT…';
    if (geminiSub) geminiSub.textContent = 'Copying question to paste into Gemini…';
    modal.showModal();
    lockModalScroll();

    async function copyPrompt() {
      if (myGen !== askModalGeneration) return false;
      try {
        await writeClipboardText(promptText);
        if (myGen !== askModalGeneration) return false;
        status.textContent = 'Question copied. Paste it into the AI you choose.';
        if (chatgptSub) chatgptSub.textContent = 'Question copied — open ChatGPT and paste';
        if (geminiSub) geminiSub.textContent = 'Question copied — open Gemini and paste';
        promptField.hidden = true;
        return true;
      } catch {
        if (myGen !== askModalGeneration) return false;
        status.textContent = 'Copy was blocked. Copy the selected text below manually before opening an AI.';
        if (chatgptSub) chatgptSub.textContent = 'Copy blocked — copy the text above first, then open ChatGPT';
        if (geminiSub) geminiSub.textContent = 'Copy blocked — copy the text above first, then open Gemini';
        promptField.hidden = false;
        promptField.focus();
        promptField.select();
        return false;
      }
    }

    copyButton.onclick = copyPrompt;
    // Re-attempt the copy for users who kept the chooser open. Navigation is
    // never cancelled, so external providers still open on the original click.
    chatgpt.onclick = () => { copyPrompt(); };
    gemini.onclick = () => { copyPrompt(); };
    builtin.onclick = () => {
      if (state.aiBusy) {
        status.textContent = 'An answer is already being generated. Try again when it finishes.';
        return;
      }
      modal.close();
      closeSolutionModal();
      if (el.questionModal?.style.display === 'flex') closeQuestionModal();
      openGeminiModal();
      if (state.geminiChats.find(chat => chat.id === state.activeChatId)?.messages?.length) createNewGeminiChat();
      clearImagePreview();
      if (el.geminiQueryInput) {
        el.geminiQueryInput.value = buildProviderPrompt(q, 'builtin');
        resizeGeminiComposer();
        el.geminiQueryInput.focus();
        if (typeof el.geminiQueryInput.setSelectionRange === 'function') {
          const end = el.geminiQueryInput.value.length;
          el.geminiQueryInput.setSelectionRange(end, end);
        }
      }
    };

    // The chooser click is the user gesture that permits clipboard access.
    copyPrompt();
  }

  const solutionsCache = {};

  function isStaleFallbackSolution(text) {
    if (!text || typeof text !== 'string') return true;
    return text.includes('Establish the given mathematical assumptions') ||
           text.includes('Core Principle & Formal Definitions') ||
           text.includes('State the standard mathematical definitions') ||
           text.includes('State boundary conditions or edge cases') ||
           text.includes('Step 1: Establish the given mathematical') ||
           text.includes('Core Engineering Definition & Architectural Principle') ||
           text.includes('Adhering to structured architectural design ensures optimal throughput') ||
           text.includes('Direct Meaning: Precise operational behavior as dictated by standard') ||
           text.includes('Methodological Rigor: Adheres to established engineering standards') ||
           text.includes('Applying standard software engineering paradigms guarantees') ||
           text.includes('Verified Academic Examination Solution for');
  }

  // Purge any stale generic fallback solutions from localStorage immediately
  try {
    for (let i = localStorage.length - 1; i >= 0; i--) {
      const k = localStorage.key(i);
      if (k && k.startsWith('mgit_sol_')) {
        const val = localStorage.getItem(k);
        if (isStaleFallbackSolution(val)) {
          localStorage.removeItem(k);
        }
      }
    }
  } catch (e) {}


  async function getSolutionForQuestion(q) {
    if (!q || !q.subjectId) return null;
    const subId = q.subjectId.toUpperCase();

    // 1. Check published solutions bank with in-flight request sharing and standard caching
    if (!solutionsCache[subId]) {
      if (!solutionsInFlight[subId]) {
        solutionsInFlight[subId] = fetch(`data/solutions/${subId}.json`)
          .then(res => {
            if (res.status === 404) return {};
            if (res.ok) return res.json();
            throw new Error(`HTTP ${res.status}`);
          })
          .then(json => {
            solutionsCache[subId] = json.solutions || json || {};
            return solutionsCache[subId];
          })
          .catch(err => {
            console.warn(`[Solutions Cache] Failed to load published solutions for ${subId}:`, err);
            // Do not permanently cache failure so future network retries succeed
            return null;
          })
          .finally(() => {
            delete solutionsInFlight[subId];
          });
      }
      await solutionsInFlight[subId];
    }

    const subSolutions = solutionsCache[subId] || {};
    const normKey = subId.toLowerCase() + '|' + (q.question || '').toLowerCase().replace(/[^a-z0-9]/g, ' ').replace(/\s+/g, ' ').trim();
    
    // Priority P0: Check exact ID first, then fall back to normalized text key in PUBLISHED solutions
    const candidate = (q.id && subSolutions[q.id]) ? subSolutions[q.id] : (subSolutions[normKey] || null);
    if (candidate) {
      const text = typeof candidate === 'string' ? candidate : (candidate.answerMd || candidate.solution || candidate.answer || '');
      if (text && !isStaleFallbackSolution(text)) {
        return {
          answerMd: text,
          question: q.question,
          subjectId: q.subjectId,
          isReviewed: true,
          provenance: 'reviewed',
          isModelAcademic: true
        };
      }
    }

    // 2. Check in-memory AI drafts cache (strictly unreviewed / AI-assisted)
    const subDrafts = aiDraftsCache[subId] || {};
    const draftCandidate = (q.id && subDrafts[q.id]) ? subDrafts[q.id] : (subDrafts[normKey] || null);
    if (draftCandidate) {
      const draftText = typeof draftCandidate === 'string' ? draftCandidate : (draftCandidate.answerMd || '');
      if (draftText && !isStaleFallbackSolution(draftText)) {
        return {
          answerMd: draftText,
          question: q.question,
          subjectId: q.subjectId,
          isReviewed: false,
          provenance: 'ai_draft',
          isModelAcademic: false
        };
      }
    }

    // 3. Check localStorage cache for previously AI-generated answers
    try {
      const localStored = localStorage.getItem('mgit_sol_' + normKey);
      if (localStored) {
        const parsed = JSON.parse(localStored);
        const text = parsed ? (typeof parsed === 'string' ? parsed : (parsed.answerMd || parsed.solution || parsed.answer || '')) : '';
        if (text && !isStaleFallbackSolution(text)) {
          return {
            answerMd: text,
            question: q.question,
            subjectId: q.subjectId,
            isReviewed: false,
            provenance: 'ai_draft',
            isModelAcademic: false
          };
        } else {
          localStorage.removeItem('mgit_sol_' + normKey);
        }
      }
    } catch (e) {}

    return null;
  }

  async function openSolutionModal(q) {
    const modal = document.getElementById('solutionModal');
    if (!modal || !q) return;
    lockModalScroll();

    const reqId = ++currentSolutionRequestId;
    if (activeSolutionAbortController) {
      try { activeSolutionAbortController.abort(); } catch (_) {}
    }
    activeSolutionAbortController = new AbortController();

    const subBadge = document.getElementById('solSubjectBadge');
    const marksBadge = document.getElementById('solMarksBadge');
    const unitBadge = document.getElementById('solUnitBadge');
    const titleEl = document.getElementById('solQuestionTitle');
    const bodyEl = document.getElementById('solAnswerBody');
    const statusChip = document.getElementById('solStatusChip');
    const paperNotice = document.getElementById('solPaperNotice');

    const sub = SUBJECTS_DATA[q.subjectId] || state.currentSubject;
    if (subBadge) subBadge.textContent = sub ? sub.shortName : (q.subjectId || 'CSE');
    if (marksBadge) marksBadge.textContent = marksLabel(q.marks);
    if (unitBadge) unitBadge.textContent = 'Unit ' + (q.chapter || 1);
    if (titleEl) titleEl.innerHTML = cleanHumanFriendlyQuestion(q.question);
    
    // Explicit initial status while loading answer
    if (statusChip) statusChip.textContent = 'Loading answer…';
    if (paperNotice) paperNotice.style.display = 'none';

    modal.style.display = 'flex';
    modal.style.zIndex = '100003';

    if (bodyEl) {
      bodyEl.innerHTML = `
        <div class="sol-loading-container" style="padding: 30px 0; text-align: center; color: #475569;">
          <div class="spinner-border" style="display: inline-block; width: 32px; height: 32px; border: 3px solid #e2e8f0; border-top-color: #2563eb; border-radius: 50%; animation: spin 0.8s linear infinite; margin-bottom: 14px;"></div>
          <p style="margin: 0; font-size: 15px; font-weight: 700; color: #1e293b;">Loading examination solution…</p>
          <p style="margin: 6px 0 0; font-size: 13px; color: #64748b;">Checking published solutions and saved answers</p>
        </div>
      `;
    }

    const askDeeperBtn = document.getElementById('solAskAiDeeperBtn');
    if (askDeeperBtn) {
      askDeeperBtn.onclick = () => {
        openAskWithModal(q);
      };
    }

    // Solution Modal Navigation Handlers
    const prevBtn = document.getElementById('solPrevQuestionBtn');
    const nextBtn = document.getElementById('solNextQuestionBtn');

    if (prevBtn && nextBtn) {
      const qList = (state.filteredQuestions && state.filteredQuestions.length > 0)
        ? state.filteredQuestions
        : (QUESTIONS_DATABASE.filter(x => x.subjectId === (q.subjectId || 'DM')));
      const curIdx = qList.findIndex(x => (q.id && x.id === q.id) || (x.question === q.question));
      
      prevBtn.disabled = (curIdx <= 0);
      nextBtn.disabled = (curIdx < 0 || curIdx >= qList.length - 1);
      
      prevBtn.onclick = () => {
        if (curIdx > 0) openSolutionModal(qList[curIdx - 1]);
      };
      nextBtn.onclick = () => {
        if (curIdx >= 0 && curIdx < qList.length - 1) openSolutionModal(qList[curIdx + 1]);
      };
    }

    const subId = (q.subjectId || 'CSE').toUpperCase();
    const normKey = subId.toLowerCase() + '|' + (q.question || '').toLowerCase().replace(/[^a-z0-9]/g, ' ').replace(/\s+/g, ' ').trim();

    // 1. Check exact pre-saved solution or local memory cache
    let preSolution = null;
    try {
      preSolution = await getSolutionForQuestion(q);
    } catch (err) {
      console.warn('[Solution Library] Lookup error:', err);
    }

    // Guard against race condition: student navigated to another question while loading
    if (reqId !== currentSolutionRequestId) return;

    const solutionText = preSolution ? (preSolution.answerMd || (typeof preSolution === 'string' ? preSolution : '')) : '';
    if (solutionText && !isStaleFallbackSolution(solutionText)) {
      if (bodyEl) bodyEl.innerHTML = formatGeminiResponse(solutionText);
      if (statusChip) {
        statusChip.textContent = preSolution.isReviewed
          ? 'Model Academic Solution (Reviewed)'
          : 'AI-Assisted Solution';
      }
      return;
    }

    // 2. Not in pre-saved files: Automatically solve using AI and save to local memory (localStorage)!
    if (statusChip) statusChip.textContent = 'Generating AI Solution…';
    if (bodyEl) {
      bodyEl.innerHTML = `
        <div class="sol-loading-container" style="padding: 30px 0; text-align: center; color: #475569;">
          <div class="spinner-border" style="display: inline-block; width: 32px; height: 32px; border: 3px solid #e2e8f0; border-top-color: #2563eb; border-radius: 50%; animation: spin 0.8s linear infinite; margin-bottom: 14px;"></div>
          <p style="margin: 0; font-size: 15px; font-weight: 700; color: #1e293b;">Generating complete examination solution with AI…</p>
          <p style="margin: 6px 0 0; font-size: 13px; color: #64748b;">Formulating step-by-step academic answer with formulas and examples</p>
        </div>
      `;
    }

    try {
      const prompt = `Solve this university examination question for MGIT CSE Semester III (${sub ? sub.title : q.subjectId}, Unit ${q.chapter || 1}, ${marksLabel(q.marks)}):
"${q.question}"

Write the complete, verified, academic solution exactly as required in the examination for full marks:
- State formal definitions, mathematical principles, and notation.
- Provide step-by-step derivations, calculations, or algorithmic steps.
- Include a clear concrete illustrative example.
- Include a clear diagram (ASCII or Mermaid) or comparison table if applicable.
- Conclude with the final result or takeaway (∴ ...).
Do not provide meta-advice, revision hints, or disclaimers—write the actual worked examination answer.`;

      const res = await fetch('/api/gemini', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: prompt, history: [] }),
        signal: activeSolutionAbortController ? activeSolutionAbortController.signal : undefined
      });

      if (reqId !== currentSolutionRequestId) return;

      if (res.ok) {
        const data = await res.json();
        if (reqId !== currentSolutionRequestId) return;
        const text = data.text || (data.candidates && data.candidates[0]?.content?.parts[0]?.text);
        if (text && bodyEl) {
          bodyEl.innerHTML = formatGeminiResponse(text);
          if (statusChip) statusChip.textContent = 'AI-Assisted Solution';
          
          // STRICT SEPARATION: Save into aiDraftsCache and localStorage ONLY (never solutionsCache!)
          try {
            const draftObj = {
              answerMd: text,
              question: q.question,
              subjectId: q.subjectId,
              chapter: q.chapter,
              marks: q.marks,
              isReviewed: false,
              provenance: 'ai_draft'
            };
            localStorage.setItem('mgit_sol_' + normKey, JSON.stringify(draftObj));
            if (!aiDraftsCache[subId]) aiDraftsCache[subId] = {};
            aiDraftsCache[subId][normKey] = draftObj;
            if (q.id) aiDraftsCache[subId][q.id] = draftObj;
          } catch (e) {}
          return;
        }
      }
    } catch (err) {
      if (err.name === 'AbortError') return;
      console.warn('[Solution Solver] On-demand solve failed:', err);
    }

    if (reqId !== currentSolutionRequestId) return;

    // 3. Fallback if AI API unavailable/rate-limited: keep modal open with Retry & Ask AI choices
    if (statusChip) statusChip.textContent = 'AI unavailable offline / busy';
    if (bodyEl) {
      bodyEl.innerHTML = `
        <div class="sol-missing-box">
          <div class="sol-missing-icon"><i class="fa-solid fa-wand-magic-sparkles" aria-hidden="true"></i></div>
          <h4>Answer not cached yet</h4>
          <p>Could not generate an AI answer right now (connection issue or temporary rate limit). You can retry below or ask directly using ChatGPT, Google Gemini, or the In-Built Assistant.</p>
          <div class="sol-missing-actions">
            <button type="button" class="btn-action-primary" id="solRetryAiBtn">
              <i class="fa-solid fa-rotate-right"></i> <span>Retry AI Answer</span>
            </button>
            <button type="button" class="btn-secondary-flat" id="solOpenAskAiFromFallbackBtn">
              <i class="fa-solid fa-up-right-from-square"></i> <span>Open ChatGPT / Gemini</span>
            </button>
          </div>
        </div>`;
      const retryBtn = bodyEl.querySelector('#solRetryAiBtn');
      if (retryBtn) retryBtn.addEventListener('click', () => openSolutionModal(q));
      const askBtn = bodyEl.querySelector('#solOpenAskAiFromFallbackBtn');
      if (askBtn) askBtn.addEventListener('click', () => openAskWithModal(q));
    }
  }

  function closeSolutionModal() {
    currentSolutionRequestId++;
    if (activeSolutionAbortController) {
      try { activeSolutionAbortController.abort(); } catch (_) {}
      activeSolutionAbortController = null;
    }
    const modal = document.getElementById('solutionModal');
    if (modal) modal.style.display = 'none';
    unlockModalScroll();
  }

  // Global helper to jump to a specific subject's unit notes
  window.showNotesForUnit = function(subjectId, unit) {
    const sub = SUBJECTS_DATA[subjectId];
    if (sub) {
      selectSubject(sub);
      showNotesView();
      state.notesChapterFilter = String(unit);
      if (el.notesChapterSelect) el.notesChapterSelect.value = String(unit);
      if (!state.expandedNotesUnits) state.expandedNotesUnits = {};
      state.expandedNotesUnits[unit] = true;
      renderNotesDivision();
      requestAnimationFrame(() => {
        const accordion = document.getElementById('notesUnitAccordion-' + unit);
        if (accordion) {
          const header = accordion.querySelector('.chapter-accordion-header');
          if (header) header.focus();
          accordion.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth', block: 'nearest' });
        }
      });
    }
  };

  function selectSubject(sub, options) {
    const opts = options || {};
    const semId = Number(sub.semesterId || state.activeSemester || 3);
    state.activeSemester = semId;

    if (!opts.fromHistory && (!state.currentSubject || state.currentSubject.id !== sub.id)) {
      state.homeScrollY = window.scrollY || 0;
      pushAppState('subject', {
        semester: semId,
        exam: semId === 3 ? state.activeExam : null,
        subject: sub.id,
        mode: opts.mode || null
      });
    }
    state.currentSubject = sub;
    state.currentView = 'subject';
    state.currentMode = null;
    state.questionDataLoading = false;
    state.questionDataSubject = null;
    state.filteredQuestions = [];
    state.currentQuestion = null;
    state.notesChapterFilter = 'all';

    // Reset PYQ filters when moving to a different subject
    state.selectedYears = null;
    state.selectedSemesters = null;
    state.selectedPart = 'all';
    state.repeatedOnly = false;
    state.pyqSearchQuery = '';
    state.expandedChapters = { 1: false, 2: false, 3: false, 4: false, 5: false };
    state._yearOptionsSignature = null;
    state._semesterOptionsSignature = null;
    if (el.pyqSearchInput) el.pyqSearchInput.value = '';
    if (el.clearPyqSearchBtn) el.clearPyqSearchBtn.style.display = 'none';
    if (el.repeatedOnlyFilter) el.repeatedOnlyFilter.checked = false;
    const allPartInput = document.querySelector('input[name="partFilter"][value="all"]');
    if (allPartInput) allPartInput.checked = true;
    closeFilterPanel();
    updateActiveFilterCount();

    updateBrandSubtitle();
    updateTopDriveBtnLabel();

    // Update Header in Detail Section (Zero Course Codes!)
    if (isSem3Subject(sub)) {
      el.detailSubjectTitle.textContent = `${sub.shortName} — ${sub.title}`;
    } else {
      el.detailSubjectTitle.textContent = sub.title;
    }

    if (isSem3Subject(sub)) {
      // Update counts on the Mode Choice Cards. Notes are scoped per target exam and
      // are always shown in full; only PYQs are scoped to the active exam.
      const examKey = state.activeExam || 'sem';
      const allNotes = NOTES_DATA.filter(n => n.subjectId === sub.id && (typeof window.isNoteInScope === 'function' ? window.isNoteInScope(n, examKey) : true));
      const questionCounts = sub.questionCountsByExam || {};
      const scopedQuestionCount = Number.isFinite(Number(questionCounts[examKey]))
        ? Number(questionCounts[examKey])
        : (Number(sub.questionCount) || 0);
      if (el.modeNotesCountText) {
        el.modeNotesCountText.textContent = `${allNotes.length} Note${allNotes.length === 1 ? '' : 's'}`;
      }
      if (el.modePyqsCountText) {
        el.modePyqsCountText.textContent = `${scopedQuestionCount} PYQ${scopedQuestionCount === 1 ? '' : 's'}`;
      }
    } else {
      const nCount = Number(sub.indexedNotes) || 0;
      const pCount = Number(sub.indexedPyqs) || 0;
      if (el.modeNotesCountText) {
        el.modeNotesCountText.textContent = `${nCount} Note${nCount === 1 ? '' : 's'}`;
      }
      if (el.modePyqsCountText) {
        el.modePyqsCountText.textContent = `${pCount} PYQ${pCount === 1 ? '' : 's'}`;
      }
    }

    // Reset notes chapter dropdown
    if (el.notesChapterSelect) {
      el.notesChapterSelect.value = 'all';
    }

    // Toggle main sections
    if (el.semesterEntranceSection) el.semesterEntranceSection.style.display = 'none';
    if (el.examSelectorSection) el.examSelectorSection.style.display = 'none';
    if (el.examActiveBanner) el.examActiveBanner.style.display = semId === 3 ? 'flex' : 'none';
    el.subjectsSection.style.display = 'none';
    el.subjectDetailSection.style.display = 'block';
    if (el.practiceFunDivision) el.practiceFunDivision.style.display = 'none';
    updateFooterAttribution();

    if (opts.mode === 'notes') {
      showNotesView({ fromHistory: true });
    } else if (opts.mode === 'pyqs') {
      showPyqsView({ fromHistory: true });
    } else {
      showModeSelector({ fromHistory: true });
    }

    updateBreadcrumb();
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  }

  function updateTopDriveBtnLabel() {
    if (!el.topDriveBtn) return;
    const isMobile = window.innerWidth <= 640;

    if (state.currentSubject) {
      const sub = state.currentSubject;
      const sem = getSemesterInfo(state.activeSemester || sub.semesterId || 3);
      const shortLabel = sub.shortName || sub.title || 'Subject';
      const useShort = shortLabel.length <= (isMobile ? 12 : 20);
      let targetUrl = sub.driveUrl || (sem && sem.folderUrl) || DRIVE_ROOT_URL;
      let titleText = `Open ${sub.title} Google Drive Folder`;
      let btnLabel = isMobile
        ? (useShort ? `${shortLabel} Drive` : 'Subject Drive')
        : (useShort ? `View ${shortLabel} Drive Folder` : 'View Subject Drive Folder');

      if (state.currentMode === 'notes') {
        targetUrl = sub.notesActionUrl || sub.notesUrl || sub.driveUrl || DRIVE_ROOT_URL;
        titleText = `Open ${sub.title} Notes in Google Drive`;
        btnLabel = isMobile
          ? (useShort ? `${shortLabel} Notes` : 'Notes Drive')
          : (useShort ? `View ${shortLabel} Notes Folder` : 'View Notes Folder');
      } else if (state.currentMode === 'pyqs') {
        targetUrl = sub.pyqsActionUrl || sub.pyqsUrl || sub.driveUrl || DRIVE_ROOT_URL;
        titleText = `Open ${sub.title} PYQs in Google Drive`;
        btnLabel = isMobile
          ? (useShort ? `${shortLabel} PYQs` : 'PYQs Drive')
          : (useShort ? `View ${shortLabel} PYQs Folder` : 'View PYQs Folder');
      }

      el.topDriveBtn.href = targetUrl;
      el.topDriveBtn.title = titleText;
      if (el.topDriveBtnText) el.topDriveBtnText.textContent = btnLabel;
      return;
    }

    if (state.activeSemester) {
      const sem = getSemesterInfo(state.activeSemester);
      const semUrl = (sem && sem.folderUrl) || DRIVE_ROOT_URL;
      const semTitle = (sem && sem.title) || `Semester ${state.activeSemester}`;
      const semShort = (sem && sem.shortTitle) || `Sem ${state.activeSemester}`;
      el.topDriveBtn.href = semUrl;
      el.topDriveBtn.title = `Open ${semTitle} Google Drive Folder`;
      if (el.topDriveBtnText) {
        el.topDriveBtnText.textContent = isMobile ? `${semShort} Drive` : `View ${semTitle} Folder`;
      }
      return;
    }

    el.topDriveBtn.href = DRIVE_ROOT_URL;
    el.topDriveBtn.title = 'Open WEBSITE Google Drive Folder';
    if (el.topDriveBtnText) {
      el.topDriveBtnText.textContent = 'View entire folder';
    }
  }

  function showModeSelector(options) {
    const opts = options || {};
    const changed = state.currentMode !== null;
    state.currentMode = null;
    state.questionDataLoading = false;
    state.questionDataSubject = null;
    if (el.modeSelectorWrapper) el.modeSelectorWrapper.style.display = 'block';
    if (el.modeSwitcherBar) el.modeSwitcherBar.style.display = 'none';
    if (el.notesDivisionBox) el.notesDivisionBox.style.display = 'none';
    if (el.pyqsDivisionBox) el.pyqsDivisionBox.style.display = 'none';

    if (!opts.fromHistory && changed && state.currentSubject) {
      const semId = Number(state.activeSemester || state.currentSubject.semesterId || 3);
      pushAppState('subject', {
        semester: semId,
        exam: semId === 3 ? state.activeExam : null,
        subject: state.currentSubject.id,
        mode: null
      });
    }

    updateTopDriveBtnLabel();
    updateBreadcrumb();
  }

  function showNotesView(options) {
    const opts = options || {};
    const changed = state.currentMode !== 'notes';
    state.currentMode = 'notes';
    state.questionDataLoading = false;
    state.questionDataSubject = null;
    if (el.modeSelectorWrapper) el.modeSelectorWrapper.style.display = 'none';
    if (el.modeSwitcherBar) el.modeSwitcherBar.style.display = 'flex';
    if (el.tabSwitchToNotes) el.tabSwitchToNotes.classList.add('active');
    if (el.tabSwitchToPyqs) el.tabSwitchToPyqs.classList.remove('active');
    if (el.notesDivisionBox) el.notesDivisionBox.style.display = 'block';
    if (el.pyqsDivisionBox) el.pyqsDivisionBox.style.display = 'none';

    if (!opts.fromHistory && changed && state.currentSubject) {
      const semId = Number(state.activeSemester || state.currentSubject.semesterId || 3);
      pushAppState('subject', {
        semester: semId,
        exam: semId === 3 ? state.activeExam : null,
        subject: state.currentSubject.id,
        mode: 'notes'
      });
    }

    if (state.currentSubject) {
      updateTopDriveBtnLabel();
      renderNotesDivision();
    }
    updateBreadcrumb();
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  }

  function showPyqsView(options) {
    const opts = options || {};
    const changed = state.currentMode !== 'pyqs';
    state.currentMode = 'pyqs';
    state.expandedChapters = { 1: false, 2: false, 3: false, 4: false, 5: false };
    if (el.modeSelectorWrapper) el.modeSelectorWrapper.style.display = 'none';
    if (el.modeSwitcherBar) el.modeSwitcherBar.style.display = 'flex';
    if (el.tabSwitchToNotes) el.tabSwitchToNotes.classList.remove('active');
    if (el.tabSwitchToPyqs) el.tabSwitchToPyqs.classList.add('active');
    if (el.notesDivisionBox) el.notesDivisionBox.style.display = 'none';
    if (el.pyqsDivisionBox) el.pyqsDivisionBox.style.display = 'block';

    if (!opts.fromHistory && changed && state.currentSubject) {
      const semId = Number(state.activeSemester || state.currentSubject.semesterId || 3);
      pushAppState('subject', {
        semester: semId,
        exam: semId === 3 ? state.activeExam : null,
        subject: state.currentSubject.id,
        mode: 'pyqs'
      });
    }

    if (state.currentSubject) {
      const sub = state.currentSubject;
      const subjectId = sub.id;
      updateTopDriveBtnLabel();

      if (isTargetSubject(sub)) {
        const entry = getTargetSubjectEntry(sub) || sub;
        const bankId = entry.id || sub.id;
        state.questionDataSubject = bankId;
        state.questionDataLoading = true;
        state.filteredQuestions = [];
        if (el.pyqsDivisionBox) el.pyqsDivisionBox.setAttribute('aria-busy', 'true');
        if (el.toggleAllChaptersBtn) el.toggleAllChaptersBtn.style.display = 'none';
        const questionList = el.chapterAccordionsContainer;
        if (questionList) {
          questionList.innerHTML = `
            <div class="notes-reader-loading" role="status" aria-live="polite">
              <i class="fa-solid fa-circle-notch fa-spin" aria-hidden="true"></i>
              <span>Loading question bank…</span>
            </div>`;
        }

        const loadQuestions = typeof window.ensureSubjectQuestionData === 'function'
          ? window.ensureSubjectQuestionData(bankId)
          : Promise.resolve();

        loadQuestions.then(function () {
          if (state.questionDataSubject !== bankId) return; // stale response guard
          state.questionDataLoading = false;
          if (state.currentSubject?.id !== sub.id || state.currentMode !== 'pyqs') return;
          if (el.pyqsDivisionBox) el.pyqsDivisionBox.setAttribute('aria-busy', 'false');
          renderTargetPyqsDivision(sub);
        }).catch(function (error) {
          if (state.questionDataSubject !== bankId) return; // stale response guard
          state.questionDataLoading = false;
          if (state.currentSubject?.id !== sub.id || state.currentMode !== 'pyqs') return;
          if (el.pyqsDivisionBox) el.pyqsDivisionBox.setAttribute('aria-busy', 'false');
          if (!questionList) return;
          const driveUrl = sub.pyqsActionUrl || sub.pyqsUrl || sub.driveUrl || DRIVE_ROOT_URL;
          questionList.innerHTML = `
            <div class="empty-state-box" role="alert" style="padding: 22px; margin: 8px 0;">
              <div class="empty-state-title">Could not load this question bank</div>
              <div class="empty-state-sub">Check your connection and try again. The original papers are still available in Google Drive.</div>
              <div class="empty-notes-actions">
                <button type="button" class="btn-action-primary" id="retryQuestionBankBtn">Try again</button>
                <a class="btn-secondary-flat" href="${escapeHtml(driveUrl)}" target="_blank" rel="noopener noreferrer">Open Drive folder</a>
              </div>
            </div>`;
          const retryButton = document.getElementById('retryQuestionBankBtn');
          if (retryButton) retryButton.addEventListener('click', () => showPyqsView({ fromHistory: true }));
          console.error('[PYQ bank load error]', bankId, error);
        });
      } else if (!isSem3Subject(sub)) {
        state.questionDataSubject = null;
        state.questionDataLoading = false;
        state.filteredQuestions = [];
        if (el.pyqsDivisionBox) el.pyqsDivisionBox.setAttribute('aria-busy', 'false');
        if (el.toggleAllChaptersBtn) el.toggleAllChaptersBtn.style.display = 'none';
        renderEmptySemesterPyqs(sub);
      } else {
        if (el.toggleAllChaptersBtn) el.toggleAllChaptersBtn.style.display = '';
        const questionList = el.chapterAccordionsContainer;
        state.questionDataSubject = subjectId;
        state.questionDataLoading = true;
        if (el.pyqsDivisionBox) el.pyqsDivisionBox.setAttribute('aria-busy', 'true');
        if (questionList) {
          questionList.innerHTML = `
            <div class="notes-reader-loading" role="status" aria-live="polite">
              <i class="fa-solid fa-circle-notch fa-spin" aria-hidden="true"></i>
              <span>Loading question bank…</span>
            </div>`;
        }

        const loadQuestions = typeof window.ensureSubjectQuestionData === 'function'
          ? window.ensureSubjectQuestionData(subjectId)
          : Promise.resolve();

        loadQuestions.then(() => {
          if (state.activeSemester !== 3 || state.questionDataSubject !== subjectId) return;
          state.questionDataLoading = false;
          if (state.currentSubject?.id !== subjectId || state.currentMode !== 'pyqs') return;
          if (el.pyqsDivisionBox) el.pyqsDivisionBox.setAttribute('aria-busy', 'false');
          renderPyqsDivision();
        }).catch(() => {
          if (state.activeSemester !== 3 || state.questionDataSubject !== subjectId) return;
          state.questionDataLoading = false;
          if (state.currentSubject?.id !== subjectId || state.currentMode !== 'pyqs') return;
          if (el.pyqsDivisionBox) el.pyqsDivisionBox.setAttribute('aria-busy', 'false');
          if (!questionList) return;
          const driveUrl = state.currentSubject.pyqsActionUrl || state.currentSubject.pyqsUrl || state.currentSubject.driveUrl || DRIVE_ROOT_URL;
          questionList.innerHTML = `
            <div class="empty-state-box" role="alert" style="padding: 22px; margin: 8px 0;">
              <div class="empty-state-title">Could not load this question bank</div>
              <div class="empty-state-sub">Check your connection and try again. The original papers are still available in Google Drive.</div>
              <div class="empty-notes-actions">
                <button type="button" class="btn-action-primary" id="retryQuestionBankBtn">Try again</button>
                <a class="btn-secondary-flat" href="${escapeHtml(driveUrl)}" target="_blank" rel="noopener noreferrer">Open Drive folder</a>
              </div>
            </div>`;
          const retryButton = document.getElementById('retryQuestionBankBtn');
          if (retryButton) retryButton.addEventListener('click', () => showPyqsView({ fromHistory: true }));
        });
      }
    }
    updateBreadcrumb();
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  }


  // -------------------------------------------------------------
  // Exam Selector & Syllabus Scoping Engine (Feature 2)
  // -------------------------------------------------------------

  // The app owns its own history. The address bar always stays clean ("/")
  // and the current view is stored in history.state.
  function appBasePath() {
    return window.location.pathname || '/';
  }

  function updateFooterAttribution() {
    if (!el.attributionDivision) return;
    el.attributionDivision.style.display = 'flex';
  }

  function pushAppState(view, extra) {
    if (typeof history.pushState !== 'function') return;
    const nextIndex = (state.appHistoryIndex || 0) + 1;
    const nextState = Object.assign({ app: 'mgit-pyq-hub', view, appIndex: nextIndex }, extra || {});
    history.pushState(nextState, '', appBasePath());
    state.appHistoryIndex = nextIndex;
    state.maxAppHistoryIndex = Math.max(state.maxAppHistoryIndex || 0, nextIndex);
    syncHistoryUi();
  }

  function replaceAppState(view, extra) {
    if (typeof history.replaceState !== 'function') return;
    const nextState = Object.assign({
      app: 'mgit-pyq-hub',
      view,
      appIndex: state.appHistoryIndex || 0
    }, extra || {});
    history.replaceState(nextState, '', appBasePath());
  }

  function syncHistoryUi() {
    const atStart = (state.appHistoryIndex || 0) <= 0;
    const atEnd = (state.appHistoryIndex || 0) >= (state.maxAppHistoryIndex || 0);
    ['headerNavBackBtn', 'mobileNavBackBtn'].forEach(id => {
      const btn = document.getElementById(id);
      if (btn) btn.disabled = atStart;
    });
    ['headerNavForwardBtn', 'mobileNavForwardBtn'].forEach(id => {
      const btn = document.getElementById(id);
      if (btn) btn.disabled = atEnd;
    });
  }

  function getExamConfig(examId) {
    const map = (typeof window !== 'undefined' && window.EXAM_CONFIG) ? window.EXAM_CONFIG : null;
    if (map && map[examId]) return map[examId];
    const fallbackLabels = {
      mid1: { name: 'Mid-1', bannerSubtitle: "Only what’s in your Mid-1 syllabus", unitsLabel: 'Units 1–2 + Unit 3 (1st half)' },
      mid2: { name: 'Mid-2', bannerSubtitle: "Only what’s in your Mid-2 syllabus", unitsLabel: 'Unit 3 (2nd half) + Units 4–5' },
      sem: { name: 'Semester End', bannerSubtitle: "Complete semester-end syllabus", unitsLabel: 'All 5 Units' }
    };
    return Object.assign({ id: examId, bannerSubtitle: "Only what’s in your syllabus" }, fallbackLabels[examId] || fallbackLabels.sem);
  }

  function updateBreadcrumb() {
    if (!el.appBreadcrumb) return;
    const items = [];
    const isNarrowViewport = window.innerWidth <= 480;

    if (state.currentView === 'home' || !state.activeSemester) {
      items.push({ label: 'Home', action: () => showSemesterEntrance() });
      items.push({ label: 'Choose semester' });
    } else {
      const semId = Number(state.activeSemester);
      const sem = getSemesterInfo(semId);
      const semLabel = (sem && sem.title) || `Semester ${semId}`;

      items.push({ label: 'Home', action: () => showSemesterEntrance() });

      if (semId === 3) {
        if (state.currentView === 'sem3-exam') {
          items.push({ label: semLabel });
        } else {
          items.push({ label: semLabel, action: () => showExamSelector() });
          const cfg = getExamConfig(state.activeExam);
          const examCrumbLabel = (isNarrowViewport && cfg.id === 'sem' && state.currentSubject) ? 'Sem End' : cfg.name;
          if (state.currentSubject) {
            items.push({ label: examCrumbLabel, action: () => returnToSubjectsList(), crumbClass: 'crumb-exam' });
          } else {
            items.push({ label: examCrumbLabel, crumbClass: 'crumb-exam' });
          }
        }
      } else {
        if (state.currentSubject) {
          items.push({ label: semLabel, action: () => returnToSubjectsList() });
        } else {
          items.push({ label: semLabel });
        }
      }

      if (state.currentSubject) {
        const subLabel = state.currentSubject.shortName || state.currentSubject.title;
        items.push({
          label: subLabel,
          action: state.currentMode ? () => showModeSelector() : null
        });
        if (state.currentMode === 'notes') items.push({ label: 'Notes' });
        if (state.currentMode === 'pyqs') items.push({ label: 'PYQs' });
      }
    }

    el.appBreadcrumb.innerHTML = '';
    el.appBreadcrumb.classList.toggle('has-current-crumb', items.some(item => !item.action));
    el.appBreadcrumb.classList.toggle('has-mode-crumb', !!state.currentMode);
    items.forEach((item, index) => {
      if (index > 0) {
        const sep = document.createElement('span');
        sep.className = 'crumb-sep';
        sep.setAttribute('aria-hidden', 'true');
        sep.textContent = '›';
        el.appBreadcrumb.appendChild(sep);
      }
      if (item.action) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'crumb-link' + (item.crumbClass ? ' ' + item.crumbClass : '');
        btn.textContent = item.label;
        btn.addEventListener('click', item.action);
        el.appBreadcrumb.appendChild(btn);
      } else {
        const span = document.createElement('span');
        span.className = 'crumb-current';
        span.setAttribute('aria-current', 'page');
        span.textContent = item.label;
        el.appBreadcrumb.appendChild(span);
      }
    });
  }

  function rememberScroll(key) {
    if (!key) return;
    state.scrollMemory[key] = window.scrollY || 0;
  }

  function restoreScroll(key) {
    if (!key) return;
    const y = Number(state.scrollMemory[key]) || 0;
    requestAnimationFrame(() => {
      window.scrollTo({ top: y, left: 0, behavior: 'auto' });
    });
  }

  
  function updatePracticeButtonsForExam(examId) {
    const quizBtn = document.getElementById('quizTimeQuizBtn');
    const flashBtn = document.getElementById('quizTimeFlashBtn');
    const funTitle = document.querySelector('.practice-fun-title');
    const modeQuiz = document.getElementById('modeCardQuiz');
    const modeFcTitle = document.querySelector('#modeCardFlashcards .practice-mode-name');

    if (examId === 'sem') {
      if (quizBtn) quizBtn.style.display = 'none';
      if (funTitle) funTitle.textContent = 'Fast Recap';
      if (flashBtn) {
        flashBtn.innerHTML = `
          <span class="quiz-choice-icon"><i class="fa-solid fa-bolt"></i></span>
          <span class="quiz-choice-text"><strong>Fast Recap</strong><small>High-yield definitions, formulas &amp; rapid recall</small></span>
          <i class="fa-solid fa-arrow-right quiz-choice-arrow" aria-hidden="true"></i>
        `;
      }
      if (modeQuiz) modeQuiz.style.display = 'none';
      if (modeFcTitle) modeFcTitle.textContent = 'Fast Recap';
    } else {
      if (quizBtn) quizBtn.style.display = 'flex';
      if (funTitle) funTitle.textContent = 'Quiz Time';
      if (flashBtn) {
        flashBtn.innerHTML = `
          <span class="quiz-choice-icon"><i class="fa-solid fa-layer-group"></i></span>
          <span class="quiz-choice-text"><strong>Revise with Flash Cards</strong><small>Definitions, formulas &amp; high-yield recall</small></span>
          <i class="fa-solid fa-arrow-right quiz-choice-arrow" aria-hidden="true"></i>
        `;
      }
      if (modeQuiz) modeQuiz.style.display = 'flex';
      if (modeFcTitle) modeFcTitle.textContent = 'Revise with Flash Cards';
    }
  }

  function applyExamSelection(examId, navigateToSubjects, options) {
    const opts = options || {};
    const cfg = getExamConfig(examId);

    // Update Active Banner (the header badge has been removed deliberately)
    if (el.examActiveBanner) {
      el.examActiveBanner.style.display = 'flex';
      if (el.bannerExamTag) el.bannerExamTag.textContent = cfg.name;
      if (el.bannerExamSubtitle) {
        el.bannerExamSubtitle.textContent = cfg.bannerSubtitle || cfg.subtitle || "Only what’s in your syllabus";
      }
    }

    // Update Continue Chip
    if (el.continueExamChipWrap && el.continueChipText) {
      el.continueChipText.textContent = 'Continue with ' + cfg.name;
      el.continueExamChipWrap.style.display = 'inline-block';
    }

    // Highlight selected card in hero section
    document.querySelectorAll('.exam-card').forEach(c => {
      if (c.getAttribute('data-exam-id') === examId) {
        c.classList.add('selected');
      } else {
        c.classList.remove('selected');
      }
    });

    // Update Practice Fun Card for active exam scope (Fast Recap in Sem End vs Quiz Time in Mids)
    updatePracticeButtonsForExam(examId);
    if (el.practiceFunDivision) {
      el.practiceFunDivision.style.display = 'block';
    }

    // Show subjects section
    if (el.semesterEntranceSection) el.semesterEntranceSection.style.display = 'none';
    if (el.subjectDetailSection) el.subjectDetailSection.style.display = 'none';
    if (el.subjectsSectionTitle) el.subjectsSectionTitle.textContent = 'Subjects';
    if (el.subjectsSectionSubtitle) el.subjectsSectionSubtitle.textContent = 'Find notes and past questions by subject.';
    if (el.subjectsSection) {
      el.subjectsSection.style.display = 'block';
    }

    if (navigateToSubjects) {
      if (el.examSelectorSection) el.examSelectorSection.style.display = 'none';
      window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    }

    // Re-render subjects grid to reflect new exam unit scope tags and counts
    updateBrandSubtitle();
    updateTopDriveBtnLabel();
    renderSubjectsGrid();
    updateBreadcrumb();

    // If inside subject detail, re-render divisions
    if (state.currentSubject) {
      if (state.currentMode === 'notes') renderNotesDivision();
      if (state.currentMode === 'pyqs') renderPyqsDivision();
    }

    // Hiding the hero changes document height; scroll anchoring can otherwise
    // leave a small offset (seen at 360 px). Snap back after the re-render.
    if (navigateToSubjects) {
      requestAnimationFrame(() => {
        window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
      });
    }
  }

  function setExam(examId, navigateToSubjects, options) {
    if (!['mid1', 'mid2', 'sem'].includes(examId)) examId = 'sem';
    const opts = options || {};
    const changed = state.activeSemester !== 3 || state.activeExam !== examId || state.currentView !== 'exam';

    state.activeSemester = 3;
    state.activeExam = examId;
    state.currentView = 'exam';
    try { localStorage.setItem('mgit_active_exam', examId); } catch (e) {}

    if (!opts.fromHistory && navigateToSubjects && changed) {
      pushAppState('exam', { semester: 3, exam: examId });
    }

    applyExamSelection(examId, navigateToSubjects, opts);
    updateFooterAttribution();
    syncHistoryUi();
  }

  function showSemesterEntrance(options) {
    const opts = options || {};
    clearSubjectTransientState();
    state.activeSemester = null;

    if (!opts.fromHistory && state.currentView !== 'home') {
      pushAppState('home', { semester: null });
    }
    state.currentView = 'home';

    if (el.semesterEntranceSection) {
      el.semesterEntranceSection.style.display = 'block';
    }
    if (el.examSelectorSection) el.examSelectorSection.style.display = 'none';
    if (el.examActiveBanner) el.examActiveBanner.style.display = 'none';
    if (el.practiceFunDivision) el.practiceFunDivision.style.display = 'none';
    if (el.subjectsSection) el.subjectsSection.style.display = 'none';
    if (el.subjectDetailSection) el.subjectDetailSection.style.display = 'none';
    if (el.welcomeSection) el.welcomeSection.style.display = 'none';

    updateBrandSubtitle();
    updateTopDriveBtnLabel();
    updateFooterAttribution();
    updateBreadcrumb();
    syncHistoryUi();
    if (!opts.noScroll) {
      window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    }
  }

  function openSemester(semesterId, options) {
    const opts = options || {};
    const semId = Number(semesterId);
    const sem = getSemesterInfo(semId);
    if (!sem) {
      showSemesterEntrance(opts);
      return;
    }

    clearSubjectTransientState();
    state.activeSemester = sem.id;

    if (sem.hasExamSelector) {
      showExamSelector(opts);
      return;
    }

    if (!opts.fromHistory && (state.currentView !== 'semester' || Number(state.activeSemester) !== sem.id)) {
      pushAppState('semester', { semester: sem.id });
    }
    state.currentView = 'semester';

    if (el.semesterEntranceSection) el.semesterEntranceSection.style.display = 'none';
    if (el.examSelectorSection) el.examSelectorSection.style.display = 'none';
    if (el.examActiveBanner) el.examActiveBanner.style.display = 'none';
    if (el.practiceFunDivision) el.practiceFunDivision.style.display = 'none';
    if (el.subjectDetailSection) el.subjectDetailSection.style.display = 'none';
    if (el.subjectsSectionTitle) el.subjectsSectionTitle.textContent = `${sem.title} Subjects`;
    if (el.subjectsSectionSubtitle) el.subjectsSectionSubtitle.textContent = 'Explore subject notes and previous year papers in Google Drive.';
    if (el.subjectsSection) el.subjectsSection.style.display = 'block';

    updateBrandSubtitle();
    updateTopDriveBtnLabel();
    renderSubjectsGrid();
    updateFooterAttribution();
    updateBreadcrumb();
    syncHistoryUi();
    if (!opts.noScroll) {
      window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    }
  }

  function showExamSelector(options) {
    const opts = options || {};
    clearSubjectTransientState();
    state.activeSemester = 3;

    if (!opts.fromHistory && state.currentView !== 'sem3-exam') {
      pushAppState('sem3-exam', { semester: 3 });
    }
    state.currentView = 'sem3-exam';

    if (el.semesterEntranceSection) el.semesterEntranceSection.style.display = 'none';
    if (el.examSelectorSection) {
      el.examSelectorSection.style.display = 'block';
      if (!opts.noScroll) {
        window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
      }
    }
    if (el.continueExamChipWrap && el.continueChipText) {
      const cfg = getExamConfig(state.activeExam);
      el.continueChipText.textContent = 'Continue with ' + cfg.name;
      el.continueExamChipWrap.style.display = 'inline-block';
    }
    if (el.examActiveBanner) el.examActiveBanner.style.display = 'none';
    if (el.practiceFunDivision) el.practiceFunDivision.style.display = 'none';
    if (el.subjectsSection) el.subjectsSection.style.display = 'none';
    if (el.subjectDetailSection) el.subjectDetailSection.style.display = 'none';
    if (el.welcomeSection) el.welcomeSection.style.display = 'none';

    updateBrandSubtitle();
    updateTopDriveBtnLabel();
    updateFooterAttribution();
    updateBreadcrumb();
    syncHistoryUi();
  }

  function restoreFromHistoryState(navState) {
    if (!navState || navState.app !== 'mgit-pyq-hub' || !navState.view || navState.view === 'home') {
      showSemesterEntrance({ fromHistory: true, noScroll: true });
      return;
    }

    // Older supported study states lacking a semester are interpreted as Semester 3.
    const semId = Number(navState.semester || 3);
    const sem = getSemesterInfo(semId);
    if (!sem) {
      showSemesterEntrance({ fromHistory: true, noScroll: true });
      return;
    }

    if (navState.view === 'sem3-exam') {
      showExamSelector({ fromHistory: true, noScroll: true });
    } else if (navState.view === 'semester') {
      openSemester(semId, { fromHistory: true, noScroll: true });
    } else if (navState.view === 'exam') {
      setExam(navState.exam || state.activeExam, true, { fromHistory: true });
      returnToSubjectsList({ fromHistory: true });
    } else if (navState.view === 'subject') {
      const sub = getSubjectById(navState.subject, semId);
      if (!sub) {
        if (semId === 3) {
          setExam(navState.exam || state.activeExam, true, { fromHistory: true });
        } else {
          openSemester(semId, { fromHistory: true, noScroll: true });
        }
        return;
      }
      if (semId === 3) {
        setExam(navState.exam || state.activeExam, true, { fromHistory: true });
      } else {
        state.activeSemester = semId;
      }
      selectSubject(sub, { fromHistory: true, mode: navState.mode || null });
    } else {
      showSemesterEntrance({ fromHistory: true, noScroll: true });
    }
  }

  function initExamSelector() {
    const initialHistory = typeof history !== 'undefined' ? history.state : null;
    if (initialHistory && initialHistory.app === 'mgit-pyq-hub' && initialHistory.view) {
      state.appHistoryIndex = Number(initialHistory.appIndex) || 0;
      state.maxAppHistoryIndex = Math.max(state.maxAppHistoryIndex || 0, state.appHistoryIndex);
      restoreFromHistoryState(initialHistory);
    } else {
      replaceAppState('home', { semester: null });
      showSemesterEntrance({ fromHistory: true, noScroll: true });
    }

    // Event listeners on Semester 3 exam cards
    document.querySelectorAll('#examCardsGrid .exam-card').forEach(card => {
      const examId = card.getAttribute('data-exam-id');
      card.addEventListener('click', () => {
        setExam(examId, true);
      });
    });

    // Continue Chip button (inside Semester 3 exam selector)
    if (el.continueExamChip) {
      el.continueExamChip.addEventListener('click', () => {
        setExam(state.activeExam, true);
      });
    }

    // Change Exam button in the active-exam banner
    if (el.bannerChangeExamBtn) {
      el.bannerChangeExamBtn.addEventListener('click', () => showExamSelector());
    }

    // History API routing for browser back/forward buttons.
    window.addEventListener('popstate', (event) => {
      const navState = event.state;
      state.appHistoryIndex = (navState && Number(navState.appIndex)) || 0;
      restoreFromHistoryState(navState);
      syncHistoryUi();
    });
  }

  function returnToSubjectsList(options) {
    const opts = options || {};
    const semId = Number(state.activeSemester || (state.currentSubject && state.currentSubject.semesterId) || 3);
    const sem = getSemesterInfo(semId);

    if (!opts.fromHistory && state.currentSubject) {
      if (semId === 3) {
        pushAppState('exam', { semester: 3, exam: state.activeExam });
      } else {
        pushAppState('semester', { semester: semId });
      }
    }

    clearSubjectTransientState();
    state.activeSemester = semId;
    state.currentView = semId === 3 ? 'exam' : 'semester';

    updateBrandSubtitle();
    updateTopDriveBtnLabel();

    if (el.semesterEntranceSection) el.semesterEntranceSection.style.display = 'none';
    if (el.examSelectorSection) el.examSelectorSection.style.display = 'none';
    el.subjectDetailSection.style.display = 'none';

    if (semId === 3) {
      if (el.subjectsSectionTitle) el.subjectsSectionTitle.textContent = 'Subjects';
      if (el.subjectsSectionSubtitle) el.subjectsSectionSubtitle.textContent = 'Find notes and past questions by subject.';
      if (el.practiceFunDivision) el.practiceFunDivision.style.display = 'block';
      if (el.examActiveBanner) el.examActiveBanner.style.display = 'flex';
    } else {
      const semTitle = (sem && sem.title) || `Semester ${semId}`;
      if (el.subjectsSectionTitle) el.subjectsSectionTitle.textContent = `${semTitle} Subjects`;
      if (el.subjectsSectionSubtitle) el.subjectsSectionSubtitle.textContent = 'Explore subject notes and previous year papers in Google Drive.';
      if (el.practiceFunDivision) el.practiceFunDivision.style.display = 'none';
      if (el.examActiveBanner) el.examActiveBanner.style.display = 'none';
    }

    renderSubjectsGrid();
    el.subjectsSection.style.display = 'block';
    updateFooterAttribution();
    updateBreadcrumb();
    requestAnimationFrame(() => {
      window.scrollTo({ top: state.homeScrollY || 0, left: 0, behavior: 'auto' });
    });
    syncHistoryUi();
  }

  // -------------------------------------------------------------
  // Division 1: Notes Rendering
  // -------------------------------------------------------------
  function noteSeriesPart(note) {
    const text = ((note.title || '') + ' ' + (note.fileName || '')).toLowerCase();
    if (/\bpart\s*-?\s*(a|1)\b/.test(text)) return 1;
    if (/\bpart\s*-?\s*(b|2)\b/.test(text)) return 2;
    if (/\bpart\s*-?\s*(c|3)\b/.test(text)) return 3;
    return 0;
  }

  function noteKindRank(note) {
    const text = ((note.title || '') + ' ' + (note.fileName || '')).toLowerCase();
    const isRevision = /\b(question bank|q\.?b\.?|assignment|important question|mcq|model question|summary|revision map)\b/.test(text);
    const isSlides = /\.(ppt|pptx)$/.test(text) || /\b(slides|presentation)\b/.test(text);
    if (isRevision) return 3;
    if (isSlides) return 2;
    return 1;
  }

  function sortNotes(list) {
    return list.slice().sort((a, b) => {
      const uA = (window.getNoteUnits ? window.getNoteUnits(a) : [Number(a.chapter)])[0] || 99;
      const uB = (window.getNoteUnits ? window.getNoteUnits(b) : [Number(b.chapter)])[0] || 99;
      if (uA !== uB) return uA - uB;

      // Keep multi-part lecture series in A -> B -> C order after the
      // general unit notes, then surface question banks/slides last.
      const partDiff = noteSeriesPart(a) - noteSeriesPart(b);
      if (partDiff !== 0) return partDiff;

      const kindDiff = noteKindRank(a) - noteKindRank(b);
      if (kindDiff !== 0) return kindDiff;

      const aTitle = (a.title || a.fileName || '').toLowerCase();
      const bTitle = (b.title || b.fileName || '').toLowerCase();
      return aTitle.localeCompare(bTitle, undefined, { numeric: true, sensitivity: 'base' });
    });
  }

  
  function toggleTejaMain() {
    state.tejaMainOpen = !state.tejaMainOpen;
    const wrapper = document.getElementById('tejaAiNotesWrapper');
    if (!wrapper) return;
    const container = document.getElementById('tejaChaptersContainer');
    const mainRow = document.getElementById('tejaMainRow');

    if (state.tejaMainOpen) {
      wrapper.classList.add('open');
      if (container) container.style.display = 'block';
      if (mainRow) mainRow.setAttribute('aria-expanded', 'true');
    } else {
      wrapper.classList.remove('open');
      if (container) container.style.display = 'none';
      if (mainRow) mainRow.setAttribute('aria-expanded', 'false');
    }
  }

  function closeTejaMain() {
    state.tejaMainOpen = false;
    const wrapper = document.getElementById('tejaAiNotesWrapper');
    if (!wrapper) return;
    const container = document.getElementById('tejaChaptersContainer');
    const mainRow = document.getElementById('tejaMainRow');

    wrapper.classList.remove('open');
    if (container) container.style.display = 'none';
    if (mainRow) mainRow.setAttribute('aria-expanded', 'false');

    if (mainRow) {
      mainRow.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth', block: 'nearest' });
    }
  }

  function toggleTejaChapter(uKey) {
    if (!state.tejaOpenChapters) state.tejaOpenChapters = {};
    state.tejaOpenChapters[uKey] = !state.tejaOpenChapters[uKey];

    const item = document.getElementById(`tejaChapterItem-${uKey}`);
    if (!item) return;
    const body = document.getElementById(`tejaChapterBody-${uKey}`);
    const row = item.querySelector('.teja-chapter-row');
    const isOpen = Boolean(state.tejaOpenChapters[uKey]);

    if (isOpen) {
      item.classList.add('open');
      if (body) body.style.display = 'flex';
      if (row) row.setAttribute('aria-expanded', 'true');
    } else {
      item.classList.remove('open');
      if (body) body.style.display = 'none';
      if (row) row.setAttribute('aria-expanded', 'false');
    }
  }

  function toggleNotesUnitAccordion(unitKey) {
    if (!state.expandedNotesUnits) state.expandedNotesUnits = {};
    state.expandedNotesUnits[unitKey] = !state.expandedNotesUnits[unitKey];
    const card = document.getElementById('notesUnitAccordion-' + unitKey);
    if (!card) return;
    const body = card.querySelector('.chapter-accordion-body');
    const header = card.querySelector('.chapter-accordion-header');
    const isNowOpen = state.expandedNotesUnits[unitKey];

    if (isNowOpen) {
      card.classList.add('open');
      if (body) body.style.display = 'block';
      if (header) header.setAttribute('aria-expanded', 'true');
    } else {
      card.classList.remove('open');
      if (body) body.style.display = 'none';
      if (header) header.setAttribute('aria-expanded', 'false');
    }
  }

  function createNoteItemCard(note) {
    const item = document.createElement('div');
    item.className = 'note-item-card';

    const fileLink = note.driveFileId
      ? `https://drive.google.com/file/d/${note.driveFileId}/view?usp=sharing`
      : (note.folderUrl || (state.currentSubject ? state.currentSubject.notesUrl : DRIVE_ROOT_URL));

    const units = window.getNoteUnits ? window.getNoteUnits(note) : [Number(note.chapter)];
    const contiguous = units.length > 1 && units.every((u, i) => u === units[0] + i);
    const unitLabel = units.length > 1
      ? (contiguous ? `Units ${units[0]}–${units[units.length - 1]}` : `Units ${units.join(', ')}`)
      : `Unit ${units[0] || note.chapter}`;

    const fn = (note.fileName || '').toLowerCase();
    let iconClass = 'fa-solid fa-file-pdf';
    let iconColor = '#dc2626';
    if (fn.endsWith('.doc') || fn.endsWith('.docx')) {
      iconClass = 'fa-solid fa-file-word';
      iconColor = '#2563eb';
    } else if (fn.endsWith('.ppt') || fn.endsWith('.pptx')) {
      iconClass = 'fa-solid fa-file-powerpoint';
      iconColor = '#ea580c';
    }

    const contentIndex = window.NOTES_CONTENT_INDEX || {};
    const noteSummaries = window.NOTE_SUMMARIES || {};
    const hasNoteContent = Boolean(noteSummaries[note.id] || contentIndex[note.id] || note.hasSummary);
    const readButton = hasNoteContent
      ? `<button type="button" class="note-read-btn" data-note-id="${escapeHtml(note.id)}">
           <i class="fa-solid fa-book-open"></i>
           <span>Read</span>
         </button>`
      : '';

    item.innerHTML = `
      <div class="note-info">
        <div class="note-title">${escapeHtml(note.title)}</div>
        <div class="note-meta">
          <span><i class="${iconClass}" style="color: ${iconColor};"></i> ${escapeHtml(note.fileName)}</span> &bull; 
          <span>${escapeHtml(note.fileSize)}</span> &bull; 
          <span>${escapeHtml(unitLabel)}</span>
        </div>
      </div>
      <div class="note-actions">
        ${readButton}
        <a href="${fileLink}" target="_blank" rel="noopener noreferrer" class="note-open-btn">
          <i class="fa-solid fa-arrow-up-right-from-square"></i>
          <span>Open with Drive</span>
        </a>
      </div>
    `;

    return item;
  }

  function renderNotesDivision() {
    if (!el.notesListContainer || !state.currentSubject) return;
    el.notesListContainer.innerHTML = '';

    const sub = state.currentSubject;
    const subId = sub.id;
    const examKey = state.activeExam || 'sem';

    // Track unit open/collapsed state
    if (!state.expandedNotesUnits) {
      state.expandedNotesUnits = {};
    }

    if (isTargetSubject(sub)) {
      renderTargetNotesDivision(sub);
      return;
    }
    if (!isSem3Subject(sub)) {
      const notesDriveUrl = sub.notesActionUrl || sub.notesUrl || sub.driveUrl || DRIVE_ROOT_URL;
      const driveBtnText = (sub.shortName && sub.shortName.length <= 16)
        ? `Open ${sub.shortName} notes in Drive`
        : 'Open notes in Drive';
      el.notesListContainer.innerHTML = `
        <div class="empty-notes-card">
          <i class="fa-regular fa-folder-open empty-icon" aria-hidden="true"></i>
          <h5>No indexed notes yet for ${escapeHtml(sub.title)}</h5>
          <p>Browse uploaded lecture notes and study materials directly in the Google Drive folder.</p>
          <div class="empty-notes-actions">
            <a href="${escapeHtml(notesDriveUrl)}" target="_blank" rel="noopener noreferrer" class="empty-act-btn empty-act-primary empty-act-drive">
              <i class="fa-brands fa-google-drive" aria-hidden="true"></i>
              <span>${escapeHtml(driveBtnText)}</span>
              <i class="fa-solid fa-arrow-up-right-from-square" aria-hidden="true"></i>
            </a>
          </div>
        </div>
      `;
      return;
    }

    // Filter notes by exam scope:
    // Mid-1: Units 1, 2, 3 only (removes Units 4, 5)
    // Mid-2: Units 3, 4, 5 only (removes Units 1, 2)
    // Sem: All units 1-5
    let notes = NOTES_DATA.filter(n => {
      if (n.subjectId !== subId) return false;
      if (n.isTejaAiNotes) return false; // Keep AI notes strictly in their dedicated section, not duplicated in chapter-wise notes
      return typeof window.isNoteInScope === 'function' ? window.isNoteInScope(n, examKey) : true;
    });

    // Deterministic sort: Unit ASC -> Part A before Part B -> title natural sort
    notes = sortNotes(notes);

    if (el.notesChapterSelect) {
      const availableUnits = new Set();
      notes.forEach(n => {
        const units = window.getNoteUnits ? window.getNoteUnits(n) : [Number(n.chapter)];
        units.forEach(u => {
          const num = Number(u);
          if (num >= 1 && num <= 5) availableUnits.add(num);
        });
      });
      const unitList = Array.from(availableUnits).sort((a, b) => a - b);
      let opts = `<option value="all">All Units (All Notes)</option>`;
      unitList.forEach(ch => {
        opts += `<option value="${ch}">Unit ${ch}</option>`;
      });
      el.notesChapterSelect.innerHTML = opts;
      if (state.notesChapterFilter !== 'all' && !availableUnits.has(Number(state.notesChapterFilter))) {
        state.notesChapterFilter = 'all';
      }
      el.notesChapterSelect.value = state.notesChapterFilter;
    }

    // If filtered by specific chapter dropdown
    let filteredNotes = notes;
    if (state.notesChapterFilter !== 'all') {
      const chNum = parseInt(state.notesChapterFilter, 10);
      filteredNotes = notes.filter(n => {
        const units = window.getNoteUnits ? window.getNoteUnits(n) : [Number(n.chapter)];
        return units.includes(chNum);
      });
    }

    // Pre-compute scoped AI Notes before empty check so AI Notes aren't hidden when regular notes are empty
    const tejaNotes = NOTES_DATA.filter(n =>
      n.subjectId === subId &&
      n.isTejaAiNotes &&
      (typeof window.isNoteInScope === 'function' ? window.isNoteInScope(n, examKey) : true)
    );

    if (filteredNotes.length === 0 && tejaNotes.length === 0) {
      const chLabel = state.notesChapterFilter === 'all' ? 'this subject' : `Unit ${state.notesChapterFilter}`;
      const practiceBtnLabel = examKey === 'sem' ? 'Practice Flashcards' : 'Practice Quiz &amp; Flashcards';
      el.notesListContainer.innerHTML = `
        <div class="empty-notes-card">
          <i class="fa-regular fa-folder-open empty-icon"></i>
          <h5>No notes uploaded yet for ${escapeHtml(chLabel)}</h5>
          <p>Don't worry—you can still practice high-yield questions, or switch exam scope to view notes from all units.</p>
          <div class="empty-notes-actions">
            <button type="button" class="empty-act-btn empty-act-secondary" id="emptyNotesPracticeBtn">
              <i class="fa-solid fa-bolt"></i> <span>${practiceBtnLabel}</span>
            </button>
            ${examKey !== 'sem' ? `
            <button type="button" class="empty-act-btn empty-act-primary" id="emptyNotesAllSyllabusBtn">
              <i class="fa-solid fa-book-open"></i> <span>View All Syllabus Notes</span>
            </button>` : ''}
          </div>
        </div>
      `;

      const practiceBtn = el.notesListContainer.querySelector('#emptyNotesPracticeBtn');
      if (practiceBtn) {
        practiceBtn.addEventListener('click', () => {
          if (window.PracticeRunner) {
            if (state.currentSubject && typeof window.PracticeRunner.openSubjectPractice === 'function') {
              window.PracticeRunner.openSubjectPractice(state.currentSubject.id);
            } else {
              window.PracticeRunner.openSelectorModal();
            }
          }
        });
      }

      const allSyllabusBtn = el.notesListContainer.querySelector('#emptyNotesAllSyllabusBtn');
      if (allSyllabusBtn) {
        allSyllabusBtn.addEventListener('click', () => {
          const curSub = state.currentSubject;
          setExam('sem', false);
          if (curSub) {
            selectSubject(curSub);
            showNotesView();
          }
        });
      }
      return;
    }

    // Group notes by in-scope Unit
    const inScopeChapters = window.getInScopeChapters ? window.getInScopeChapters(examKey) : [1, 2, 3, 4, 5];
    const unitGroups = {};
    const multiUnitNotes = [];

    // Separate notes into unit buckets or multi-unit reference bucket
    filteredNotes.forEach(note => {
      const units = window.getNoteUnits ? window.getNoteUnits(note) : [Number(note.chapter)];
      if (units.length >= 3 && state.notesChapterFilter === 'all') {
        multiUnitNotes.push(note);
      } else {
        units.forEach(u => {
          if (u >= 1 && u <= 5) {
            if (!unitGroups[u]) unitGroups[u] = [];
            if (!unitGroups[u].includes(note)) unitGroups[u].push(note);
          }
        });
      }
    });

    if (tejaNotes.length > 0) {
      if (!state.tejaOpenChapters) state.tejaOpenChapters = {};
      const isMainOpen = Boolean(state.tejaMainOpen);
      const subChapters = (sub && sub.chapters) || {};

      const tejaWrapper = document.createElement('div');
      tejaWrapper.className = 'teja-ai-wrapper' + (isMainOpen ? ' open' : '');
      tejaWrapper.id = 'tejaAiNotesWrapper';

      const folderUrl = subId === 'COA'
        ? 'https://drive.google.com/drive/folders/1g3o9Z2snd_926HhKk0Hd7Xl5rfNfFQHR'
        : (subId === 'OOPJ'
          ? 'https://drive.google.com/drive/folders/1WbWPKT2RWOdEQttkny0cwTHYTM4g62vP'
          : (subId === 'DBMS'
            ? 'https://drive.google.com/drive/folders/186QkqSUssu2X8rcUtet0YGgh1YIcVziR'
            : (subId === 'SE'
              ? 'https://drive.google.com/drive/folders/1xa0RAH4SOgujfOH784T5BhVQdS7IBv01'
              : (subId === 'IE'
                ? 'https://drive.google.com/drive/folders/1ilOrFYsuYoVViTHv6kfAHDHX1T45hh2i'
                : 'https://drive.google.com/drive/folders/1SIdYzFzxSrILh9REOUlz6cRV5K7P1AH-'))));

      tejaWrapper.innerHTML = `
        <div class="teja-main-row" id="tejaMainRow" role="button" tabindex="0" aria-expanded="${isMainOpen}">
          <div class="teja-main-left">
            <span class="teja-title-text">AI Notes</span>
          </div>
          <div class="teja-main-right">
            <i class="fa-solid fa-chevron-down teja-main-chevron"></i>
          </div>
        </div>

        <div class="teja-chapters-container" id="tejaChaptersContainer" style="display: ${isMainOpen ? 'block' : 'none'};">
          <div class="teja-folder-bar">
            <a href="${folderUrl}" target="_blank" rel="noopener noreferrer" class="teja-drive-folder-link">
              <i class="fa-brands fa-google-drive"></i>
              <span>Open ${escapeHtml(subId)} Google Drive Folder</span>
              <i class="fa-solid fa-arrow-up-right-from-square"></i>
            </a>
          </div>

          <div class="teja-chapter-rows-list" id="tejaChapterRowsList"></div>

          <div class="teja-collapse-bar">
            <button type="button" class="teja-collapse-btn" id="tejaCollapseAllBtn" title="Collapse AI Notes">
              <i class="fa-solid fa-chevron-up"></i>
              <span>Collapse AI Notes</span>
            </button>
          </div>
        </div>
      `;

      const rowsList = tejaWrapper.querySelector('#tejaChapterRowsList');

      // Build Unit rows strictly for in-scope chapters of the active exam
      inScopeChapters.forEach(u => {
        const uTitle = subChapters[u] || `Unit ${u}`;

        // Find normal note and question bank for this unit
        let uNormalNote = tejaNotes.find(n => {
          const ch = Number(n.chapter);
          return ch === u &&
            !n.id.includes('QB') &&
            !n.id.includes('CRASH') &&
            !n.id.includes('-PASS') &&
            !n.id.includes('-REV') &&
            !n.id.includes('-NOTES') &&
            !n.id.includes('-PARTA') &&
            !n.id.includes('-QSRC');
        });
        let uQbNote = tejaNotes.find(n => {
          const ch = Number(n.chapter);
          return ch === u && (n.id.includes('QB') || (n.fileName || '').toLowerCase().includes('question bank'));
        });

        // Fallback for COA, DBMS, SE, IE: assign comprehensive Question Bank if no unit-specific QB
        if (!uQbNote && (subId === 'COA' || subId === 'DBMS' || subId === 'SE' || subId === 'IE')) {
          uQbNote = tejaNotes.find(n => n.id === `NOTE-${subId}-TEJA-QB`);
        }

        const unitNotesList = [uNormalNote, uQbNote].filter(Boolean);
        if (unitNotesList.length === 0) return;
        const isChapterOpen = Boolean(state.tejaOpenChapters[u]);

        const chapterItem = document.createElement('div');
        chapterItem.className = 'teja-chapter-item' + (isChapterOpen ? ' open' : '');
        chapterItem.id = `tejaChapterItem-${u}`;

        chapterItem.innerHTML = `
          <div class="teja-chapter-row" role="button" tabindex="0" data-chapter="${u}" aria-expanded="${isChapterOpen}">
            <div class="teja-chapter-left">
              <span class="teja-chapter-num">Unit ${u}</span>
              <span class="teja-chapter-name">${escapeHtml(uTitle)}</span>
            </div>
            <div class="teja-chapter-right">
              <span class="teja-chapter-count">${unitNotesList.length} Note${unitNotesList.length === 1 ? '' : 's'}</span>
              <i class="fa-solid fa-chevron-down teja-chapter-chevron"></i>
            </div>
          </div>
          <div class="teja-chapter-notes-body" id="tejaChapterBody-${u}" style="display: ${isChapterOpen ? 'flex' : 'none'};"></div>
        `;

        const bodyEl = chapterItem.querySelector(`#tejaChapterBody-${u}`);
        unitNotesList.forEach(note => {
          bodyEl.appendChild(createNoteItemCard(note));
        });

        // Toggle individual chapter dropdown
        const rowEl = chapterItem.querySelector('.teja-chapter-row');
        rowEl.addEventListener('click', (e) => {
          e.stopPropagation();
          toggleTejaChapter(u);
        });
        rowEl.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            e.stopPropagation();
            toggleTejaChapter(u);
          }
        });

        rowsList.appendChild(chapterItem);
      });

      // Semester End special crash pack / revision materials row
      if (examKey === 'sem') {
        let semNotes = [];
        let semTitle = 'Semester Crash Pack &amp; Question Bank';
        if (subId === 'COA') {
          const crashNote = tejaNotes.find(n => n.id === 'NOTE-COA-TEJA-CRASH');
          const qbNote = tejaNotes.find(n => n.id === 'NOTE-COA-TEJA-QB');
          semNotes = [crashNote, qbNote].filter(Boolean);
        } else if (subId === 'DBMS') {
          const passNote = tejaNotes.find(n => n.id === 'NOTE-DBMS-TEJA-PASS');
          const revNote = tejaNotes.find(n => n.id === 'NOTE-DBMS-TEJA-REV');
          const notesNote = tejaNotes.find(n => n.id === 'NOTE-DBMS-TEJA-NOTES');
          const qbNote = tejaNotes.find(n => n.id === 'NOTE-DBMS-TEJA-QB');
          semNotes = [passNote, revNote, notesNote, qbNote].filter(Boolean);
          semTitle = 'Semester Crash Pack &amp; Special Materials';
        } else if (subId === 'SE') {
          const passNote = tejaNotes.find(n => n.id === 'NOTE-SE-TEJA-PASS');
          const revNote = tejaNotes.find(n => n.id === 'NOTE-SE-TEJA-REV');
          const notesNote = tejaNotes.find(n => n.id === 'NOTE-SE-TEJA-NOTES');
          const qbNote = tejaNotes.find(n => n.id === 'NOTE-SE-TEJA-QB');
          semNotes = [passNote, revNote, notesNote, qbNote].filter(Boolean);
          semTitle = 'Semester Crash Pack &amp; Special Materials';
        } else if (subId === 'IE') {
          const passNote = tejaNotes.find(n => n.id === 'NOTE-IE-TEJA-PASS');
          const revNote = tejaNotes.find(n => n.id === 'NOTE-IE-TEJA-REV');
          const partANote = tejaNotes.find(n => n.id === 'NOTE-IE-TEJA-PARTA');
          const notesNote = tejaNotes.find(n => n.id === 'NOTE-IE-TEJA-NOTES');
          const qbNote = tejaNotes.find(n => n.id === 'NOTE-IE-TEJA-QB');
          const qsrcNote = tejaNotes.find(n => n.id === 'NOTE-IE-TEJA-QSRC');
          semNotes = [passNote, revNote, partANote, notesNote, qbNote, qsrcNote].filter(Boolean);
          semTitle = 'Semester Crash Pack &amp; Special Materials';
        }

        if (semNotes.length > 0) {
          const isCrashOpen = Boolean(state.tejaOpenChapters['sem']);
          const semItem = document.createElement('div');
          semItem.className = 'teja-chapter-item' + (isCrashOpen ? ' open' : '');
          semItem.id = 'tejaChapterItem-sem';

          semItem.innerHTML = `
            <div class="teja-chapter-row" role="button" tabindex="0" data-chapter="sem" aria-expanded="${isCrashOpen}">
              <div class="teja-chapter-left">
                <span class="teja-chapter-num" style="background: #fdf2f8; color: #db2777;">All Units</span>
                <span class="teja-chapter-name">${semTitle}</span>
              </div>
              <div class="teja-chapter-right">
                <span class="teja-chapter-count">${semNotes.length} Notes</span>
                <i class="fa-solid fa-chevron-down teja-chapter-chevron"></i>
              </div>
            </div>
            <div class="teja-chapter-notes-body" id="tejaChapterBody-sem" style="display: ${isCrashOpen ? 'flex' : 'none'};"></div>
          `;

          const semBody = semItem.querySelector('#tejaChapterBody-sem');
          semNotes.forEach(note => {
            semBody.appendChild(createNoteItemCard(note));
          });

          const semRowEl = semItem.querySelector('.teja-chapter-row');
          semRowEl.addEventListener('click', (e) => {
            e.stopPropagation();
            toggleTejaChapter('sem');
          });
          semRowEl.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              e.stopPropagation();
              toggleTejaChapter('sem');
            }
          });

          rowsList.appendChild(semItem);
        }
      }

      // Main row click handler
      const mainRowEl = tejaWrapper.querySelector('#tejaMainRow');
      mainRowEl.addEventListener('click', () => toggleTejaMain());
      mainRowEl.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          toggleTejaMain();
        }
      });

      // Collapse button handler
      const collapseBtn = tejaWrapper.querySelector('#tejaCollapseAllBtn');
      if (collapseBtn) {
        collapseBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          closeTejaMain();
        });
      }

      el.notesListContainer.appendChild(tejaWrapper);
    }

    const activeUnits = (state.notesChapterFilter !== 'all')
      ? [parseInt(state.notesChapterFilter, 10)]
      : inScopeChapters.filter(u => unitGroups[u] && unitGroups[u].length > 0);

    // Render Unit Accordions
    activeUnits.forEach(u => {
      const uNotes = unitGroups[u] || [];
      if (uNotes.length === 0) return;

      const isExpanded = (state.notesChapterFilter !== 'all') ? true : Boolean(state.expandedNotesUnits[u]);
      const subChapters = (sub && sub.chapters) || {};
      const unitTitle = subChapters[u] || `Unit ${u}`;

      const card = document.createElement('div');
      card.className = 'notes-unit-accordion-card chapter-accordion-card' + (isExpanded ? ' open' : '');
      card.id = 'notesUnitAccordion-' + u;

      card.innerHTML = `
        <div class="chapter-accordion-header" role="button" tabindex="0" data-notes-unit="${u}" aria-expanded="${isExpanded}">
          <div class="ch-header-left">
            <span class="ch-badge">Unit ${u}</span>
            <span class="notes-unit-title" title="${escapeHtml(unitTitle)}">${escapeHtml(unitTitle)}</span>
          </div>
          <div class="ch-header-right">
            <span class="ch-count-badge">${uNotes.length} Note${uNotes.length === 1 ? '' : 's'}</span>
            <i class="fa-solid fa-chevron-down ch-chevron"></i>
          </div>
        </div>
        <div class="chapter-accordion-body" style="display: ${isExpanded ? 'block' : 'none'};">
          <div class="notes-unit-list" id="notesUnitList-${u}"></div>
        </div>
      `;

      const listContainer = card.querySelector('#notesUnitList-' + u);
      uNotes.forEach(note => {
        listContainer.appendChild(createNoteItemCard(note));
      });

      const headerEl = card.querySelector('.chapter-accordion-header');
      headerEl.addEventListener('click', () => toggleNotesUnitAccordion(u));
      headerEl.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          toggleNotesUnitAccordion(u);
        }
      });

      el.notesListContainer.appendChild(card);
    });

    // Render Multi-Unit / Comprehensive Question Bank Accordion
    if (multiUnitNotes.length > 0 && state.notesChapterFilter === 'all') {
      const isExpanded = Boolean(state.expandedNotesUnits['multi']);
      const card = document.createElement('div');
      card.className = 'notes-unit-accordion-card chapter-accordion-card' + (isExpanded ? ' open' : '');
      card.id = 'notesUnitAccordion-multi';

      card.innerHTML = `
        <div class="chapter-accordion-header" role="button" tabindex="0" data-notes-unit="multi" aria-expanded="${isExpanded}">
          <div class="ch-header-left">
            <span class="ch-badge" style="background: linear-gradient(135deg, #4f46e5, #7c3aed); color: #ffffff;">Question Banks &amp; All-Units Notes</span>
            <span class="notes-unit-title">Comprehensive Syllabus Resources</span>
          </div>
          <div class="ch-header-right">
            <span class="ch-count-badge">${multiUnitNotes.length} Note${multiUnitNotes.length === 1 ? '' : 's'}</span>
            <i class="fa-solid fa-chevron-down ch-chevron"></i>
          </div>
        </div>
        <div class="chapter-accordion-body" style="display: ${isExpanded ? 'block' : 'none'};">
          <div class="notes-unit-list" id="notesUnitList-multi"></div>
        </div>
      `;

      const listContainer = card.querySelector('#notesUnitList-multi');
      multiUnitNotes.forEach(note => {
        listContainer.appendChild(createNoteItemCard(note));
      });

      const headerEl = card.querySelector('.chapter-accordion-header');
      headerEl.addEventListener('click', () => toggleNotesUnitAccordion('multi'));
      headerEl.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          toggleNotesUnitAccordion('multi');
        }
      });

      el.notesListContainer.appendChild(card);
    }
  }

  // -------------------------------------------------------------
  // In-site Notes Reader (extracted text + OCR)
  // -------------------------------------------------------------
  const notesReaderState = {
    currentId: null,
    searchTimer: null
  };
  const noteDataRequests = new Map();

  function loadNoteData(src, globalName) {
    if (window[globalName]) return Promise.resolve(window[globalName]);
    if (noteDataRequests.has(src)) return noteDataRequests.get(src);
    const request = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = src;
      script.onload = () => {
        script.remove();
        if (window[globalName]) resolve(window[globalName]);
        else reject(new Error('Note data unavailable'));
      };
      script.onerror = () => {
        script.remove();
        reject(new Error('Could not load notes'));
      };
      document.head.appendChild(script);
    }).finally(() => noteDataRequests.delete(src));
    noteDataRequests.set(src, request);
    return request;
  }

  function escapeRegExp(str) {
    return String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  function openNotesReader(noteId) {
    const note = NOTES_DATA.find(n => n.id === noteId);
    if (!note || !el.notesReaderModal) return;

    // Fast resolution: resolve summary immediately at entry point
    const instantSummary = (window.NOTE_SUMMARIES && window.NOTE_SUMMARIES[noteId]) || null;
    const index = (window.NOTES_CONTENT_INDEX && window.NOTES_CONTENT_INDEX[noteId]) || null;
    const sub = SUBJECTS_DATA[note.subjectId] || {};
    const units = window.getNoteUnits ? window.getNoteUnits(note) : [Number(note.chapter)];
    const unitLabel = units.length > 1 ? `Units ${units.join(', ')}` : `Unit ${units[0] || note.chapter}`;
    const driveLink = note.driveFileId
      ? `https://drive.google.com/file/d/${note.driveFileId}/view?usp=sharing`
      : (note.folderUrl || DRIVE_ROOT_URL);

    // Validate page count as positive integer from verified sources, omit if unknown
    const rawPageCount = (index && (index.pages || index.pageCount)) || note.pages || (instantSummary && instantSummary.pageCount) || null;
    const pageCountNum = parseInt(rawPageCount, 10);
    const pagesMeta = (Number.isFinite(pageCountNum) && pageCountNum > 0)
      ? ` · ${pageCountNum} page${pageCountNum === 1 ? '' : 's'}`
      : '';

    el.notesReaderBadge.textContent = `${sub.shortName || note.subjectId} · ${unitLabel}`;
    el.notesReaderTitle.textContent = note.title;
    el.notesReaderMeta.textContent = `${note.fileName} · ${note.fileSize}${pagesMeta}`;
    el.notesReaderDriveLink.href = driveLink;
    if (el.notesReaderWarning) el.notesReaderWarning.hidden = true;
    el.notesReaderSearch.value = '';
    el.notesReaderSearchCount.textContent = '';
    if (el.notesReaderSearch) el.notesReaderSearch.placeholder = 'Search this summary…';
    if (el.notesReaderFooterMeta) el.notesReaderFooterMeta.textContent = 'Structured academic summary';
    el.notesReaderModal.style.display = 'flex';
    document.body.classList.add('notes-reader-open');
    document.documentElement.classList.add('notes-reader-open');
    notesReaderState.currentId = noteId;

    if (instantSummary) {
      renderNoteSummary(instantSummary, driveLink, pageCountNum);
      return;
    }

    el.notesReaderBody.innerHTML = `
      <div class="notes-reader-loading">
        <i class="fa-solid fa-circle-notch fa-spin"></i>
        <span>Loading summary…</span>
      </div>`;
    el.notesReaderBody.setAttribute('aria-busy', 'true');
    el.notesReaderBody.scrollTop = 0;

    const showUnavailableNote = () => {
      if (notesReaderState.currentId !== noteId) return;
      el.notesReaderBody.setAttribute('aria-busy', 'false');
      el.notesReaderBody.innerHTML = `
        <div class="notes-reader-loading">
          <i class="fa-regular fa-file-lines" aria-hidden="true"></i>
          <span>No extracted preview is available for this note yet.</span>
          <a href="${driveLink}" target="_blank" rel="noopener noreferrer" class="notes-reader-drive">Open original PDF</a>
        </div>`;
    };

    loadNoteData('notes-summaries.js', 'NOTE_SUMMARIES')
      .catch(() => null)
      .then(async summaries => {
        if (notesReaderState.currentId !== noteId) return;
        if (summaries?.[noteId]) {
          renderNoteSummary(summaries[noteId], driveLink, pageCountNum);
          return;
        }
        if (index) {
          const entries = await loadNoteData('notes-content.js', 'NOTES_CONTENT');
          if (notesReaderState.currentId !== noteId) return;
          if (entries[noteId]) {
            el.notesReaderBody.setAttribute('aria-busy', 'false');
            el.notesReaderSearch.placeholder = 'Search this note…';
            el.notesReaderFooterMeta.textContent = 'Extracted from the original note';
            renderNotesReaderEntry(entries[noteId], driveLink);
            return;
          }
        }
        showUnavailableNote();
      })
      .catch(showUnavailableNote);
  }

  function renderNotesReaderEntry(entry, driveLink) {
    const isLimited = entry.quality === 'limited';
    const frag = document.createDocumentFragment();

    entry.pages.forEach(page => {
      const section = document.createElement('section');
      section.className = 'notes-page';
      section.dataset.page = page.p;

      const label = document.createElement('div');
      label.className = 'notes-page-label';
      label.innerHTML = `<span>Page ${page.p}</span>${page.ocr ? '<span class="notes-page-ocr">OCR</span>' : ''}`;
      section.appendChild(label);

      const text = (page.t || '').trim();
      if (text) {
        const pre = document.createElement('pre');
        pre.className = 'notes-page-text';
        pre.textContent = text;
        section.appendChild(pre);
      } else {
        const empty = document.createElement('p');
        empty.className = 'notes-page-empty';
        empty.textContent = 'No readable text was extracted from this page. Use "Open original" to view it.';
        section.appendChild(empty);
      }

      frag.appendChild(section);
    });

    el.notesReaderBody.innerHTML = '';

    if (isLimited) {
      const notice = document.createElement('div');
      notice.className = 'notes-reader-limited';
      notice.innerHTML = `
        <div class="notes-reader-limited-icon"><i class="fa-solid fa-pen-nib" aria-hidden="true"></i></div>
        <div class="notes-reader-limited-copy">
          <h3>Handwritten / scanned note</h3>
          <p>This note is mostly handwritten or scanned, so Tesseract OCR cannot read it reliably. The approximate text is available below, but use the original file for the accurate version.</p>
          <div class="notes-reader-limited-actions">
            <button type="button" class="notes-reader-show-ocr" id="notesReaderShowOcrBtn">Show approximate OCR text</button>
            <a class="notes-reader-drive" href="${driveLink}" target="_blank" rel="noopener noreferrer">
              <i class="fa-solid fa-arrow-up-right-from-square" aria-hidden="true"></i>
              <span>Open original</span>
            </a>
          </div>
        </div>`;
      el.notesReaderBody.appendChild(notice);

      const pagesWrap = document.createElement('div');
      pagesWrap.id = 'notesReaderPages';
      pagesWrap.className = 'notes-reader-pages';
      pagesWrap.hidden = true;
      pagesWrap.appendChild(frag);
      el.notesReaderBody.appendChild(pagesWrap);
    } else {
      el.notesReaderBody.appendChild(frag);
    }

    el.notesReaderBody.scrollTop = 0;
    if (el.notesReaderSearch) el.notesReaderSearch.value = '';
    if (el.notesReaderSearchCount) el.notesReaderSearchCount.textContent = '';
  }

  function formatSummaryExample(rawText) {
    if (!rawText) return '';
    const parts = String(rawText).split(/```([a-zA-Z0-9_-]*)\n?([\s\S]*?)```/g);
    let html = '';
    for (let i = 0; i < parts.length; i += 3) {
      const prose = (parts[i] || '').trim();
      if (prose) html += `<span class="note-example-prose">${escapeHtml(prose)}</span>`;
      if (i + 2 < parts.length) {
        const code = (parts[i + 2] || '').replace(/^\n+|\n+$/g, '');
        if (code) html += `<pre class="note-example-code"><code>${escapeHtml(code)}</code></pre>`;
      }
    }
    return html;
  }

  function renderNoteSummary(summary, driveLink, verifiedPageCount) {
    el.notesReaderBody.setAttribute('aria-busy', 'false');
    const topics = Array.isArray(summary.topics) ? summary.topics : [];
    const mustKnow = Array.isArray(summary.mustKnow)
      ? summary.mustKnow
      : (Array.isArray(summary.mustKnowQuestions) ? summary.mustKnowQuestions : []);
    const formulas = Array.isArray(summary.formulas) ? summary.formulas.filter(Boolean) : [];
    const examTips = Array.isArray(summary.examTips) ? summary.examTips.filter(Boolean) : [];
    const noteDescription = summary.summary || summary.description || summary.overview || '';

    const resolvedPageCount = (Number.isFinite(verifiedPageCount) && verifiedPageCount > 0)
      ? verifiedPageCount
      : (parseInt(summary.pageCount, 10) > 0 ? parseInt(summary.pageCount, 10) : null);

    let topicsOrBriefHtml = '';
    let heroOverviewText = summary.overview || '';

    if (topics.length > 0) {
      if (!heroOverviewText) {
        heroOverviewText = summary.summary || 'Comprehensive structured summary covering definitions, formulas, and examination principles.';
      }
      topicsOrBriefHtml = `<div class="note-summary-topics">` + topics.map((topic, i) => {
        const topicTitle = topic.title || topic.name || `Key Concept ${i + 1}`;
        const topicSummary = topic.summary || topic.keyTakeaway || '';
        const points = (topic.points || topic.subtopics || []).filter(Boolean);
        const topicFormulas = (topic.formulas || []).filter(Boolean);
        return `
          <section class="note-summary-topic note-topic-${i % 5}">
            <h3><span class="note-topic-number">${String(i + 1).padStart(2, '0')}</span>${escapeHtml(topicTitle)}</h3>
            ${topicSummary ? `<p>${escapeHtml(topicSummary)}</p>` : ''}
            ${points.length ? `<ul>${points.map(p => `<li>${escapeHtml(p)}</li>`).join('')}</ul>` : ''}
            ${topicFormulas.length ? `<div class="note-summary-formulas">${topicFormulas.map(f => `<div class="note-summary-formula"><i class="fa-solid fa-square-root-variable" aria-hidden="true"></i><span>${escapeHtml(f)}</span></div>`).join('')}</div>` : ''}
            ${topic.example ? `<div class="note-summary-example"><span class="note-example-label">Example</span>${formatSummaryExample(topic.example)}</div>` : ''}
          </section>`;
      }).join('') + `</div>`;
    } else if (noteDescription) {
      // Brief-only note: Render brief text once in About card, keep hero subtitle distinct & concise
      if (!heroOverviewText || heroOverviewText.trim() === noteDescription.trim()) {
        heroOverviewText = 'High-yield syllabus reference and examination study material.';
      }
      topicsOrBriefHtml = `
        <div class="note-summary-brief-card">
          <h3><i class="fa-solid fa-circle-info" aria-hidden="true"></i> About this Study Material</h3>
          <p>${escapeHtml(noteDescription)}</p>
        </div>`;
    } else {
      if (!heroOverviewText) {
        heroOverviewText = 'High-yield syllabus reference and examination study material.';
      }
      topicsOrBriefHtml = `<div class="note-summary-topics"><p class="note-summary-empty">No structured topics could be loaded for this note. Open the original PDF to read it.</p></div>`;
    }

    el.notesReaderBody.innerHTML = `
      <div class="note-summary">
        <div class="note-summary-hero">
          <span class="note-summary-kicker"><i class="fa-solid fa-graduation-cap" aria-hidden="true"></i> Exam High-Yield Summary</span>
          <h3>${escapeHtml(summary.title || 'Core Syllabus Breakdown')}</h3>
          <p>${escapeHtml(heroOverviewText)}</p>
          <div class="note-summary-meta">
            ${resolvedPageCount ? `<span><i class="fa-regular fa-file-lines" aria-hidden="true"></i> ${resolvedPageCount} page${resolvedPageCount === 1 ? '' : 's'}</span>` : ''}
            ${topics.length > 0 ? `<span><i class="fa-solid fa-list-check" aria-hidden="true"></i> ${topics.length} key topic${topics.length === 1 ? '' : 's'}</span>` : ''}
            <span><i class="fa-solid fa-certificate" aria-hidden="true"></i> MR-25 Blueprint Aligned</span>
          </div>
        </div>
        ${topicsOrBriefHtml}
        ${formulas.length ? `
          <div class="note-summary-formulas-block">
            <h3><i class="fa-solid fa-square-root-variable" aria-hidden="true"></i> Core Formulas &amp; Principles</h3>
            <ul>${formulas.map(f => `<li><code>${escapeHtml(f)}</code></li>`).join('')}</ul>
          </div>` : ''}
        ${mustKnow.length ? `
          <div class="note-summary-mustknow">
            <h3><i class="fa-solid fa-star" aria-hidden="true"></i> Exam Must-Know Principles</h3>
            <ul>${mustKnow.map(item => `<li>${escapeHtml(item)}</li>`).join('')}</ul>
          </div>` : ''}
        ${examTips.length ? `
          <div class="note-summary-tips-block">
            <h3><i class="fa-solid fa-lightbulb" aria-hidden="true"></i> High-Scoring Exam Tips</h3>
            <ul>${examTips.map(tip => `<li>${escapeHtml(tip)}</li>`).join('')}</ul>
          </div>` : ''}
        <div class="note-summary-cta">
          <a class="note-open-btn note-summary-drive" href="${driveLink}" target="_blank" rel="noopener noreferrer">
            <i class="fa-brands fa-google-drive" aria-hidden="true"></i>
            <span>Open Full Original Note in Google Drive</span>
          </a>
        </div>
        <p class="note-summary-disclaimer">Curated exam-oriented summary to accelerate revision. Use the Drive button above to inspect complete proofs, circuit schematics, and handwritten pages.</p>
      </div>`;

    el.notesReaderBody.scrollTop = 0;
    if (el.notesReaderSearch) el.notesReaderSearch.value = '';
    if (el.notesReaderSearchCount) el.notesReaderSearchCount.textContent = '';
  }

  function clearNotesHighlights() {
    if (!el.notesReaderBody) return;
    el.notesReaderBody.querySelectorAll('mark.notes-hit').forEach(mark => {
      const parent = mark.parentNode;
      if (!parent) return;
      parent.replaceChild(document.createTextNode(mark.textContent), mark);
      parent.normalize();
    });
  }

  function runNotesSearch(query) {
    if (!el.notesReaderBody) return 0;
    clearNotesHighlights();

    const term = query.trim();
    if (term.length < 2) {
      if (el.notesReaderSearchCount) el.notesReaderSearchCount.textContent = '';
      return 0;
    }

    // A search is an explicit request to read the note, so reveal the
    // approximate OCR text for handwritten notes as soon as a search starts.
    const pagesWrap = document.getElementById('notesReaderPages');
    if (pagesWrap && pagesWrap.hidden) {
      pagesWrap.hidden = false;
      const showBtn = document.getElementById('notesReaderShowOcrBtn');
      if (showBtn) showBtn.textContent = 'Hide approximate OCR text';
    }

    const regex = new RegExp(escapeRegExp(term), 'gi');
    let total = 0;

    el.notesReaderBody.querySelectorAll('.notes-page-text, .note-summary').forEach(pre => {
      const walker = document.createTreeWalker(pre, NodeFilter.SHOW_TEXT, null);
      const nodes = [];
      while (walker.nextNode()) nodes.push(walker.currentNode);

      nodes.forEach(node => {
        const value = node.nodeValue || '';
        if (!value) return;

        regex.lastIndex = 0;
        let match;
        let lastIndex = 0;
        let frag = null;

        while ((match = regex.exec(value)) !== null) {
          if (!frag) frag = document.createDocumentFragment();
          if (match.index > lastIndex) {
            frag.appendChild(document.createTextNode(value.slice(lastIndex, match.index)));
          }
          const mark = document.createElement('mark');
          mark.className = 'notes-hit';
          mark.textContent = match[0];
          frag.appendChild(mark);
          lastIndex = match.index + match[0].length;
          total++;
          if (match[0].length === 0) regex.lastIndex++;
        }

        if (frag) {
          if (lastIndex < value.length) {
            frag.appendChild(document.createTextNode(value.slice(lastIndex)));
          }
          node.parentNode.replaceChild(frag, node);
        }
      });
    });

    if (el.notesReaderSearchCount) {
      el.notesReaderSearchCount.textContent = total === 0
        ? 'No matches'
        : `${total} match${total === 1 ? '' : 'es'}`;
    }

    const first = el.notesReaderBody.querySelector('mark.notes-hit');
    if (first) {
      first.classList.add('notes-hit-active');
      if (typeof first.scrollIntoView === 'function') {
        first.scrollIntoView({ block: 'center', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
      }
    }

    return total;
  }

  function closeNotesReader() {
    if (!el.notesReaderModal) return;
    notesReaderState.currentId = null;
    el.notesReaderModal.style.display = 'none';
    document.body.classList.remove('notes-reader-open');
    document.documentElement.classList.remove('notes-reader-open');
    if (el.notesReaderSearch) el.notesReaderSearch.value = '';
    if (el.notesReaderSearchCount) el.notesReaderSearchCount.textContent = '';
  }

  // -------------------------------------------------------------
  // Division 2: PYQs 5 Chapter Accordions Rendering & Filtering (CH 1 to CH 5)
  // -------------------------------------------------------------
  function getSubjectYears(questions) {
    const years = new Set();
    questions.forEach(q => {
      if (Array.isArray(q.years)) q.years.forEach(y => { if (Number.isFinite(y)) years.add(y); });
    });
    return Array.from(years).sort((a, b) => b - a);
  }

  function renderYearFilterOptions(questions) {
    if (!el.yearFilterOptions) return;
    const years = getSubjectYears(questions);
    const signature = state.currentSubject ? state.currentSubject.id + ':' + years.join(',') : years.join(',');
    if (state._yearOptionsSignature === signature) return;
    state._yearOptionsSignature = signature;

    // Drop any selected years that no longer exist for this subject
    if (Array.isArray(state.selectedYears)) {
      state.selectedYears = state.selectedYears.filter(y => years.includes(y));
      if (state.selectedYears.length === 0) state.selectedYears = null;
    }

    if (years.length === 0) {
      el.yearFilterOptions.innerHTML = '<span class="filter-empty">No dated papers for this subject.</span>';
      return;
    }

    const selected = new Set(state.selectedYears || []);
    el.yearFilterOptions.innerHTML = years.map(year => `
      <label class="filter-option">
        <input type="checkbox" name="yearFilter" value="${year}" ${selected.has(year) ? 'checked' : ''}>
        <span>${year}</span>
      </label>
    `).join('');

    // Keep the active count in sync with programmatic changes
    updateActiveFilterCount();
  }

  function getSubjectSemesters(questions) {
    const set = new Set();
    questions.forEach(q => printedSemesters(q).forEach(s => set.add(s)));
    const order = ['III', 'IV', 'V', 'II', 'VI', 'VII', 'VIII'];
    return Array.from(set).sort((a, b) => {
      const ia = order.indexOf(a);
      const ib = order.indexOf(b);
      return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
    });
  }

  function renderSemesterFilterOptions(questions) {
    if (!el.semesterFilterOptions) return;
    const semesters = getSubjectSemesters(questions);
    const signature = (state.currentSubject ? state.currentSubject.id : '') + ':' + semesters.join(',');
    if (state._semesterOptionsSignature === signature) return;
    state._semesterOptionsSignature = signature;

    // Drop selections that no longer exist for this subject
    if (Array.isArray(state.selectedSemesters)) {
      state.selectedSemesters = state.selectedSemesters.filter(s => semesters.includes(s));
      if (state.selectedSemesters.length === 0) state.selectedSemesters = null;
    }

    if (semesters.length === 0) {
      el.semesterFilterOptions.innerHTML = '<span class="filter-empty">No semester metadata for this subject.</span>';
      return;
    }

    const selected = new Set(state.selectedSemesters || []);
    el.semesterFilterOptions.innerHTML = semesters.map(sem => `
      <label class="filter-option">
        <input type="checkbox" name="semesterFilter" value="${escapeHtml(sem)}" ${selected.has(sem) ? 'checked' : ''}>
        <span>Semester ${escapeHtml(sem)}</span>
      </label>
    `).join('');

    updateActiveFilterCount();
  }

  function updateActiveFilterCount() {
    if (!el.activeFilterCount) return;
    const yearCount = Array.isArray(state.selectedYears) ? state.selectedYears.length : 0;
    const semesterCount = Array.isArray(state.selectedSemesters) ? state.selectedSemesters.length : 0;
    const count = yearCount + semesterCount + (state.selectedPart !== 'all' ? 1 : 0) + (state.repeatedOnly ? 1 : 0);
    el.activeFilterCount.textContent = String(count);
    el.activeFilterCount.hidden = count === 0;
  }

  function getPanelFilterOptions() {
    const years = el.yearFilterOptions
      ? Array.from(el.yearFilterOptions.querySelectorAll('input[name="yearFilter"]:checked'))
          .map(input => parseInt(input.value, 10))
          .filter(Number.isFinite)
      : [];
    const partInput = document.querySelector('input[name="partFilter"]:checked');
    return {
      years: years.length ? years : null,
      part: partInput ? partInput.value : 'all',
      repeatedOnly: Boolean(el.repeatedOnlyFilter && el.repeatedOnlyFilter.checked),
      query: state.pyqSearchQuery || ''
    };
  }

  function filterQuestionList(list, options) {
    const opts = options || {};
    let filtered = list;

    if (Array.isArray(opts.years) && opts.years.length > 0) {
      const yearSet = new Set(opts.years);
      filtered = filtered.filter(q => q.years && q.years.some(y => yearSet.has(y)));
    }

    if (opts.part === 'A' || opts.part === 'B') {
      filtered = filtered.filter(q => q.part === opts.part);
    }

    if (opts.repeatedOnly) {
      filtered = filtered.filter(q => q.frequency > 1);
    }

    const query = (opts.query || '').trim().toLowerCase();
    if (query) {
      filtered = filtered.filter(q => {
        const textMatch = (q.question || '').toLowerCase().includes(query);
        const topicMatch = (q.topicTag || '').toLowerCase().includes(query);
        const numMatch = (q.questionNumber || '').toLowerCase().includes(query);
        const paperMatch = (q.paperName || '').toLowerCase().includes(query);
        return textMatch || topicMatch || numMatch || paperMatch;
      });
    }

    return filtered;
  }

  function updateApplyFilterCount() {
    if (!el.applyFilterCountText || !state.currentSubject || state.questionDataLoading) return;
    const examKey = state.activeExam || 'sem';
    const allSubQuestions = QUESTIONS_DATABASE.filter(q =>
      q.subjectId === state.currentSubject.id && (!window.isItemInScope || window.isItemInScope(q, examKey))
    );
    const count = filterQuestionList(allSubQuestions, getPanelFilterOptions()).length;
    el.applyFilterCountText.textContent = count === 0
      ? 'No matches'
      : `Show ${count} question${count === 1 ? '' : 's'}`;
  }

  function applyFiltersFromPanel() {
    const opts = getPanelFilterOptions();
    state.selectedYears = opts.years;
    state.selectedPart = opts.part;
    state.repeatedOnly = opts.repeatedOnly;

    closeFilterPanel();
    updateActiveFilterCount();
    renderPyqsDivision();
  }

  function resetFilters() {
    state.selectedYears = null;
    state.selectedSemesters = null;
    state.selectedPart = 'all';
    state.repeatedOnly = false;

    if (el.yearFilterOptions) {
      el.yearFilterOptions.querySelectorAll('input[name="yearFilter"]').forEach(input => { input.checked = false; });
    }
    if (el.semesterFilterOptions) {
      el.semesterFilterOptions.querySelectorAll('input[name="semesterFilter"]').forEach(input => { input.checked = false; });
    }
    const allPartInput = document.querySelector('input[name="partFilter"][value="all"]');
    if (allPartInput) allPartInput.checked = true;
    if (el.repeatedOnlyFilter) el.repeatedOnlyFilter.checked = false;

    updateActiveFilterCount();
    updateApplyFilterCount();
    renderPyqsDivision();
  }

  function openFilterPanel() {
    if (!el.pyqFilterPanel || !el.pyqFilterToggle) return;
    el.pyqFilterPanel.hidden = false;
    el.pyqFilterToggle.setAttribute('aria-expanded', 'true');
    el.pyqFilterToggle.classList.add('active');
    updateApplyFilterCount();
  }

  function closeFilterPanel() {
    if (!el.pyqFilterPanel || !el.pyqFilterToggle) return;
    el.pyqFilterPanel.hidden = true;
    el.pyqFilterToggle.setAttribute('aria-expanded', 'false');
    el.pyqFilterToggle.classList.remove('active');
  }

  function toggleFilterPanel() {
    if (!el.pyqFilterPanel) return;
    if (el.pyqFilterPanel.hidden) openFilterPanel();
    else closeFilterPanel();
  }

  function marksLabel(value) {
    const n = Number(value);
    if (!Number.isFinite(n) || n <= 0) return 'Marks not printed';
    return n === 1 ? '1 Mark' : `${n} Marks`;
  }

  function marksSummary(value) {
    return marksLabel(value);
  }

  function getPartMarksSummary(partAQuestions) {
    const marks = new Set(partAQuestions.map(q => Number(q.marks)).filter(Number.isFinite));
    if (marks.size === 0) return 'Short Answer Questions';
    const sorted = Array.from(marks).sort((a, b) => a - b);
    return 'Short Answer Questions (' + sorted.map(marksSummary).join(' / ') + ')';
  }

  function getLongMarksSummary(partBQuestions) {
    const marks = new Set(partBQuestions.map(q => Number(q.marks)).filter(Number.isFinite));
    if (marks.size === 0) return 'Long Answer Questions';
    const sorted = Array.from(marks).sort((a, b) => a - b);
    return 'Long Answer Questions (' + sorted.map(marksSummary).join(' / ') + ')';
  }

  // -------------------------------------------------------------
  // Target Semester 1 & 2 subjects: Notes (5 unit accordion rows)
  // -------------------------------------------------------------
  function renderTargetNotesDivision(sub) {
    if (!el.notesListContainer || !sub) return;
    const entry = getTargetSubjectEntry(sub) || sub;
    const subId = entry.id;
    const chapters = entry.chapters || {};
    const notesDriveUrl = entry.notesActionUrl || entry.notesUrl || entry.driveUrl || DRIVE_ROOT_URL;

    // Track unit open/collapsed state
    if (!state.expandedTargetNotesUnits) state.expandedTargetNotesUnits = {};
    if (!state.expandedTargetNotesUnits[subId]) state.expandedTargetNotesUnits[subId] = { 1: false, 2: false, 3: false, 4: false, 5: false };

    // Collect notes for this subject, grouped by unit
    const notes = NOTES_DATA.filter(n => n.subjectId === subId);
    const byUnit = { 1: [], 2: [], 3: [], 4: [], 5: [] };
    notes.forEach(n => {
      const ch = Number(n.chapter);
      if (ch >= 1 && ch <= 5) byUnit[ch].push(n);
    });

    // Deterministic order: by unit, then title natural sort
    const unitOrder = [1, 2, 3, 4, 5];
    let html = '';
    unitOrder.forEach(u => {
      const isOpen = !!state.expandedTargetNotesUnits[subId][u];
      const unitNotes = (byUnit[u] || []).slice().sort((a, b) => (a.title || '').localeCompare(b.title || ''));
      const hasNotes = unitNotes.length > 0;

      let listHtml = '';
      if (hasNotes) {
        listHtml = unitNotes.map(n => {
          const driveUrl = n.driveFileId
            ? 'https://drive.google.com/file/d/' + n.driveFileId + '/view?usp=sharing'
            : (n.folderUrl || notesDriveUrl);
          return `
            <div class="note-item-card">
              <div class="note-info">
                <div class="note-title">${escapeHtml(n.title || 'Untitled Note')}</div>
                ${n.description ? `<div class="note-desc">${escapeHtml(n.description)}</div>` : ''}
                <div class="note-meta">${escapeHtml(n.fileName || '')} &middot; Unit ${u}</div>
              </div>
              <a href="${escapeHtml(driveUrl)}" target="_blank" rel="noopener noreferrer" class="note-open-btn" title="Open ${escapeHtml(n.title || 'note')} in Google Drive">
                <i class="fa-brands fa-google-drive" aria-hidden="true"></i> <span>View in Drive</span>
                <i class="fa-solid fa-arrow-up-right-from-square" aria-hidden="true"></i>
              </a>
            </div>
          `;
        }).join('');
      } else {
        listHtml = `
          <div class="empty-state-box" style="padding: 16px; margin: 8px 0; text-align: left; border-style: dashed;">
            <div class="empty-state-title" style="font-size: 13px; color: var(--text-main);">No notes available for this unit yet.</div>
            <div class="empty-state-sub" style="font-size: 12.5px; color: var(--text-muted);">Add verified notes through the Drive folder or contribute study material.</div>
          </div>
        `;
      }

      html += `
        <div class="notes-unit-accordion-card" id="targetNotesUnit-${subId}-${u}">
          <div class="chapter-accordion-header" role="button" tabindex="0" data-unit="${u}" aria-expanded="${isOpen}" aria-controls="targetNotesBody-${subId}-${u}">
            <div class="ch-header-left">
              <span class="ch-badge">Unit ${u}</span>
              <span class="notes-unit-title">${escapeHtml(chapters[u] || 'Unit ' + u)}</span>
            </div>
            <div class="ch-header-right">
              <span class="ch-count-badge">${unitNotes.length} Note${unitNotes.length === 1 ? '' : 's'}</span>
              <i class="fa-solid fa-chevron-down ch-chevron"></i>
            </div>
          </div>
          <div class="chapter-accordion-body" id="targetNotesBody-${subId}-${u}" style="display: ${isOpen ? 'block' : 'none'};">
            ${listHtml}
          </div>
        </div>
      `;
    });

    el.notesListContainer.innerHTML = html;

    // Wire up accordion toggles
    unitOrder.forEach(u => {
      const card = document.getElementById('targetNotesUnit-' + subId + '-' + u);
      if (!card) return;
      const header = card.querySelector('.chapter-accordion-header');
      const body = card.querySelector('.chapter-accordion-body');
      const chevron = card.querySelector('.ch-chevron');
      function setOpen(open) {
        state.expandedTargetNotesUnits[subId][u] = open;
        card.classList.toggle('open', open);
        body.style.display = open ? 'block' : 'none';
        header.setAttribute('aria-expanded', String(open));
        if (chevron) chevron.style.transform = open ? 'rotate(180deg)' : '';
      }
      header.addEventListener('click', () => setOpen(!state.expandedTargetNotesUnits[subId][u]));
      header.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          setOpen(!state.expandedTargetNotesUnits[subId][u]);
        }
      });
    });
  }

  // -------------------------------------------------------------
  // Target Semester 1 & 2 subjects: PYQs (Part A / Part B -> 5 units -> questions)
  // -------------------------------------------------------------
  function renderTargetPyqsDivision(sub) {
    if (!el.chapterAccordionsContainer || !sub) return;
    const entry = getTargetSubjectEntry(sub) || sub;
    const subId = entry.id;
    const chapters = entry.chapters || {};
    const pyqsDriveUrl = entry.pyqsActionUrl || entry.pyqsUrl || entry.driveUrl || DRIVE_ROOT_URL;

    if (el.viewSubjectDrivePapersBtn) {
      el.viewSubjectDrivePapersBtn.href = pyqsDriveUrl;
      el.viewSubjectDrivePapersBtn.title = 'Open all raw ' + sub.shortName + ' question paper PDFs in Google Drive';
    }

    // Track expansion state
    if (!state.expandedTargetPyqs) state.expandedTargetPyqs = {};
    if (!state.expandedTargetPyqs[subId]) {
      state.expandedTargetPyqs[subId] = {
        A: false,
        B: false,
        ALL: false,
        units: {
          A: { 1: false, 2: false, 3: false, 4: false, 5: false },
          B: { 1: false, 2: false, 3: false, 4: false, 5: false },
          ALL: { 1: false, 2: false, 3: false, 4: false, 5: false }
        },
        questions: {}
      };
    }
    const est = state.expandedTargetPyqs[subId];
    if (!est.units.ALL) est.units.ALL = { 1: false, 2: false, 3: false, 4: false, 5: false };

    // Questions for this subject, split by printed section (A, B, or unsplit ALL) and unit
    const allQuestions = QUESTIONS_DATABASE.filter(q => q.subjectId === subId);
    const byPartUnit = {
      A: { 1: [], 2: [], 3: [], 4: [], 5: [] },
      B: { 1: [], 2: [], 3: [], 4: [], 5: [] },
      ALL: { 1: [], 2: [], 3: [], 4: [], 5: [] }
    };
    allQuestions.forEach(q => {
      const rawPart = String(q.part || 'A').trim().toUpperCase();
      const part = (rawPart === 'ALL' || rawPart === 'UNSPLIT' || rawPart === 'NONE') ? 'ALL' : rawPart;
      const ch = Number(q.chapter || 1);
      if (byPartUnit[part] && ch >= 1 && ch <= 5 && byPartUnit[part][ch]) {
        byPartUnit[part][ch].push(q);
      }
    });

    function sortUnitQuestions(list) {
      return (list || []).slice().sort((a, b) => {
        // Preserve the printed paper order instead of sorting labels such as
        // "10" before "2" or interleaving papers by question number.
        const pa = Number.isFinite(a.paperOrder) ? a.paperOrder : Number.MAX_SAFE_INTEGER;
        const pb = Number.isFinite(b.paperOrder) ? b.paperOrder : Number.MAX_SAFE_INTEGER;
        if (pa !== pb) return pa - pb;
        const sa = Number.isFinite(a.sourceOrder) ? a.sourceOrder : Number.MAX_SAFE_INTEGER;
        const sb = Number.isFinite(b.sourceOrder) ? b.sourceOrder : Number.MAX_SAFE_INTEGER;
        if (sa !== sb) return sa - sb;
        return String(a.questionNumber || '').localeCompare(String(b.questionNumber || ''), undefined, { numeric: true });
      });
    }

    const sortedUnitMap = Object.create(null);

    function renderUnitQuestionsHtml(unitQuestions, partLabel) {
      if (unitQuestions.length > 0) {
        return unitQuestions.map(q => renderTargetQuestionCard(q, sub)).join('');
      }
      const sectionDesc = partLabel === 'Unsplit Papers'
        ? 'unsplit question papers'
        : ('Part ' + partLabel);
      return `
        <div class="empty-state-box" style="padding: 14px; margin: 6px 0; text-align: left; border-style: dashed;">
          <div class="empty-state-title" style="font-size: 13px; color: var(--text-main);">No previous-year questions available for this unit in ${escapeHtml(sectionDesc)} yet.</div>
          <div class="empty-state-sub" style="font-size: 12.5px; color: var(--text-muted);">Open the original paper in Drive to verify questions, or contribute a paper.</div>
        </div>
      `;
    }

    function ensureUnitRendered(partKey, u, body, partLabel) {
      if (!body || body.dataset.rendered === '1') return;
      const unitQuestions = sortedUnitMap[partKey + '-' + u] || [];
      body.innerHTML = renderUnitQuestionsHtml(unitQuestions, partLabel);
      body.dataset.rendered = '1';
      wireTargetPyqsQuestionActions(body);
    }

    function renderPart(partBadge, partHeading, partKey, partLabelForEmpty) {
      const isOpen = !!est[partKey];
      const partQuestions = byPartUnit[partKey];
      const totalCount = Object.values(partQuestions).reduce((a, b) => a + b.length, 0);
      let unitsHtml = '';
      [1, 2, 3, 4, 5].forEach(u => {
        const unitQuestions = sortUnitQuestions(partQuestions[u]);
        sortedUnitMap[partKey + '-' + u] = unitQuestions;
        const uOpen = !!est.units[partKey][u];
        unitsHtml += `
          <div class="notes-unit-accordion-card${uOpen ? ' open' : ''}" id="targetPyqsUnit-${subId}-${partKey}-${u}">
            <div class="chapter-accordion-header" role="button" tabindex="0" data-unit="${u}" data-part="${partKey}" aria-expanded="${uOpen}" aria-controls="targetPyqsBody-${subId}-${partKey}-${u}">
              <div class="ch-header-left">
                <span class="ch-badge">Unit ${u}</span>
                <span class="notes-unit-title">${escapeHtml(chapters[u] || 'Unit ' + u)}</span>
              </div>
              <div class="ch-header-right">
                <span class="ch-count-badge">${unitQuestions.length} Question${unitQuestions.length === 1 ? '' : 's'}</span>
                <i class="fa-solid fa-chevron-down ch-chevron" style="${uOpen ? 'transform: rotate(180deg);' : ''}"></i>
              </div>
            </div>
            <div class="chapter-accordion-body" id="targetPyqsBody-${subId}-${partKey}-${u}" data-rendered="${uOpen ? '1' : '0'}" style="display: ${uOpen ? 'block' : 'none'};">
              ${uOpen ? renderUnitQuestionsHtml(unitQuestions, partLabelForEmpty) : ''}
            </div>
          </div>
        `;
      });

      return `
        <div class="notes-unit-accordion-card pyq-part-card${isOpen ? ' open' : ''}" id="targetPyqsPart-${subId}-${partKey}">
          <div class="chapter-accordion-header pyq-part-header" role="button" tabindex="0" data-part="${partKey}" aria-expanded="${isOpen}" aria-controls="targetPyqsPartBody-${subId}-${partKey}">
            <div class="ch-header-left">
              <span class="ch-badge pyq-part-badge">${escapeHtml(partBadge)}</span>
              <span class="notes-unit-title">${escapeHtml(partHeading)}</span>
            </div>
            <div class="ch-header-right">
              <span class="ch-count-badge">${totalCount} Question${totalCount === 1 ? '' : 's'}</span>
              <i class="fa-solid fa-chevron-down ch-chevron" style="${isOpen ? 'transform: rotate(180deg);' : ''}"></i>
            </div>
          </div>
          <div class="chapter-accordion-body" id="targetPyqsPartBody-${subId}-${partKey}" style="display: ${isOpen ? 'block' : 'none'};">
            ${unitsHtml}
          </div>
        </div>
      `;
    }

    const activeParts = [
      { badge: 'Part A', heading: 'Previous Year Questions — Part A', key: 'A', emptyLabel: 'A' },
      { badge: 'Part B', heading: 'Previous Year Questions — Part B', key: 'B', emptyLabel: 'B' }
    ];
    const unsplitCount = Object.values(byPartUnit.ALL).reduce((a, b) => a + b.length, 0);
    if (unsplitCount > 0) {
      activeParts.push({
        badge: 'All Qs',
        heading: 'Previous Year Questions — Single-Section Papers (No Part A/B)',
        key: 'ALL',
        emptyLabel: 'Unsplit Papers'
      });
    }

    el.chapterAccordionsContainer.innerHTML = `
      <div style="display: flex; gap: 10px; flex-direction: column;">
        ${activeParts.map(p => renderPart(p.badge, p.heading, p.key, p.emptyLabel)).join('')}
      </div>
    `;

    // Wire up part toggles
    activeParts.forEach(partInfo => {
      const partKey = partInfo.key;
      const card = document.getElementById('targetPyqsPart-' + subId + '-' + partKey);
      if (!card) return;
      const header = card.querySelector('.chapter-accordion-header');
      const body = card.querySelector('.chapter-accordion-body');
      const chevron = card.querySelector('.ch-chevron');
      function setPartOpen(open) {
        est[partKey] = open;
        card.classList.toggle('open', open);
        body.style.display = open ? 'block' : 'none';
        header.setAttribute('aria-expanded', String(open));
        if (chevron) chevron.style.transform = open ? 'rotate(180deg)' : '';
      }
      header.addEventListener('click', () => setPartOpen(!est[partKey]));
      header.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          setPartOpen(!est[partKey]);
        }
      });

      // Wire up unit toggles lazily inside each section
      [1, 2, 3, 4, 5].forEach(u => {
        const unitCard = document.getElementById('targetPyqsUnit-' + subId + '-' + partKey + '-' + u);
        if (!unitCard) return;
        const unitHeader = unitCard.querySelector('.chapter-accordion-header');
        const unitBody = unitCard.querySelector('.chapter-accordion-body');
        const unitChevron = unitCard.querySelector('.ch-chevron');
        if (est.units[partKey][u]) {
          wireTargetPyqsQuestionActions(unitBody);
        }
        function setUnitOpen(open) {
          if (open) ensureUnitRendered(partKey, u, unitBody, partInfo.emptyLabel);
          est.units[partKey][u] = open;
          unitCard.classList.toggle('open', open);
          unitBody.style.display = open ? 'block' : 'none';
          unitHeader.setAttribute('aria-expanded', String(open));
          if (unitChevron) unitChevron.style.transform = open ? 'rotate(180deg)' : '';
        }
        unitHeader.addEventListener('click', () => setUnitOpen(!est.units[partKey][u]));
        unitHeader.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            setUnitOpen(!est.units[partKey][u]);
          }
        });
      });
    });
  }

  // Map of target question id -> question object, used to resolve the Ask with AI
  // and View in Drive source for target-subject question cards rendered from HTML strings.
  const targetQuestionsById = Object.create(null);

  function renderTargetQuestionCard(q, sub) {
    targetQuestionsById[q.id] = q;
    const driveUrl = q.driveFileId
      ? ('https://drive.google.com/file/d/' + q.driveFileId + '/view?usp=sharing')
      : (sub && sub.pyqsUrl ? sub.pyqsUrl : DRIVE_ROOT_URL);
    const qNum = q.questionNumber || 'Q';
    const cleanText = exactQuestionText(q);
    const qid = 'targetq-' + q.id;
    const pageLabel = Number.isFinite(q.pageNumber) ? ('Page ' + q.pageNumber) : '';
    const sourceTitle = 'Open original paper' + (q.paperName ? ' (' + q.paperName + ')' : '') + (pageLabel ? ', ' + pageLabel : '') + ' in Google Drive';
    const rawPart = String(q.part || 'A').trim().toUpperCase();
    const partText = (rawPart === 'ALL' || rawPart === 'UNSPLIT' || rawPart === 'NONE')
      ? ('Single Section · ' + marksLabel(q.marks))
      : ('Part ' + rawPart + ' · ' + marksLabel(q.marks));
    const figureChip = q.figure
      ? `<span class="q-meta-chip figure-chip" title="${escapeHtml(q.figureNote || 'Printed figure required for this question')}"><i class="fa-regular fa-image"></i> ${escapeHtml(q.figure)}</span>`
      : '';
    const orChip = q.orGroup
      ? `<span class="q-meta-chip or-chip">OR group ${escapeHtml(String(q.orGroup))}${q.orRole ? ' · ' + escapeHtml(String(q.orRole)) : ''}</span>`
      : '';
    const choiceChip = q.choiceInstruction
      ? `<span class="q-meta-chip choice-chip"><i class="fa-regular fa-circle-check"></i> ${escapeHtml(q.choiceInstruction)}</span>`
      : '';
    const provenanceBits = [];
    if (q.branch && !/^computer science(?: and engineering)?$/i.test(String(q.branch).trim())) {
      provenanceBits.push(q.branch);
    }
    if (q.regulation && q.regulation !== 'MR-25') {
      provenanceBits.push(q.regulation);
    }
    const targetSem = sub && sub.semesterId ? Number(sub.semesterId) : null;
    const semMap = { I: 1, II: 2, III: 3, IV: 4 };
    const sourceSemNum = q.semester ? (semMap[String(q.semester).trim().toUpperCase()] || Number(q.semester)) : null;
    if (targetSem && sourceSemNum && sourceSemNum !== targetSem) {
      provenanceBits.push('Sem ' + q.semester);
    }
    const provenanceChip = provenanceBits.length
      ? `<span class="q-meta-chip provenance-chip" title="Historical source context"><i class="fa-solid fa-tag"></i> ${escapeHtml(provenanceBits.join(' · '))}</span>`
      : '';
    const noteText = q.figureNote || q.locationHint || '';
    return `
      <div class="q-compact-item" id="${qid}" data-qid="${q.id}">
        <div class="q-compact-header" role="button" tabindex="0" aria-expanded="false" title="Click to view question options">
          <span class="q-compact-num">${escapeHtml(qNum)}</span>
          <div class="q-compact-text">${escapeHtml(cleanText)}</div>
          <div class="q-compact-toggle">
            <i class="fa-solid fa-chevron-down q-compact-chevron" aria-hidden="true"></i>
          </div>
        </div>
        <div class="q-compact-drawer" style="display: none;">
          <div class="q-compact-meta-row">
            <span class="q-meta-chip part-chip">${escapeHtml(partText)}</span>
            <span class="q-meta-chip unit-chip">Unit ${q.chapter || 1}</span>
            ${pageLabel ? `<span class="q-meta-chip page-chip"><i class="fa-regular fa-file-lines"></i> ${pageLabel}</span>` : ''}
            ${choiceChip}
            ${provenanceChip}
            ${figureChip}
            ${orChip}
            ${q.paperName ? `<span class="q-meta-chip year-chip"><i class="fa-regular fa-calendar"></i> ${escapeHtml(q.paperName)}</span>` : ''}
          </div>
          ${noteText ? `<div class="q-figure-note"><i class="fa-regular fa-image" aria-hidden="true"></i> ${escapeHtml(noteText)}</div>` : ''}
          <div class="q-compact-actions">
            <a href="${escapeHtml(driveUrl)}" target="_blank" rel="noopener noreferrer" class="btn-q-drive" title="${escapeHtml(sourceTitle)}">
              <i class="fa-solid fa-file-pdf"></i> <span>View in Drive</span>
              <i class="fa-solid fa-arrow-up-right-from-square q-ext-icon"></i>
            </a>
            <button type="button" class="btn-q-ask" title="Ask with AI for this question">
              <i class="fa-solid fa-wand-magic-sparkles" aria-hidden="true"></i> <span>Ask with AI</span>
            </button>
          </div>
        </div>
      </div>
    `;
  }

  function wireTargetPyqsQuestionActions(scopeContainer) {
    const root = scopeContainer || el.chapterAccordionsContainer;
    if (!root) return;
    root.querySelectorAll('.btn-q-ask').forEach(btn => {
      if (btn.dataset.wired === '1') return;
      btn.dataset.wired = '1';
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const row = btn.closest('.q-compact-item');
        const qid = row ? row.getAttribute('data-qid') : null;
        const q = qid ? targetQuestionsById[qid] : null;
        if (q) openAskWithModal(q);
      });
    });
    root.querySelectorAll('.q-compact-header').forEach(header => {
      if (header.dataset.wired === '1') return;
      header.dataset.wired = '1';
      const row = header.closest('.q-compact-item');
      if (!row) return;
      const drawer = row.querySelector('.q-compact-drawer');
      const chevron = row.querySelector('.q-compact-chevron');
      function toggleDrawer() {
        const isOpen = drawer.style.display !== 'none';
        drawer.style.display = isOpen ? 'none' : 'block';
        row.classList.toggle('is-open', !isOpen);
        header.setAttribute('aria-expanded', String(!isOpen));
        if (chevron) chevron.style.transform = !isOpen ? 'rotate(180deg)' : '';
      }
      header.addEventListener('click', toggleDrawer);
      header.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggleDrawer(); }
      });
    });
  }

  function renderEmptySemesterPyqs(sub) {
    if (!el.chapterAccordionsContainer || !sub) return;
    const pyqsDriveUrl = sub.pyqsActionUrl || sub.pyqsUrl || sub.driveUrl || DRIVE_ROOT_URL;
    if (el.viewSubjectDrivePapersBtn) {
      el.viewSubjectDrivePapersBtn.href = pyqsDriveUrl;
      el.viewSubjectDrivePapersBtn.title = `Open ${sub.title} question papers in Google Drive`;
    }
    const driveBtnText = (sub.shortName && sub.shortName.length <= 16)
      ? `Open ${sub.shortName} papers in Drive`
      : 'Open papers in Drive';

    el.chapterAccordionsContainer.innerHTML = `
      <div class="empty-notes-card empty-pyqs-card">
        <i class="fa-regular fa-file-lines empty-icon" aria-hidden="true"></i>
        <h5>No indexed PYQs yet for ${escapeHtml(sub.title)}</h5>
        <p>In-site question search and solutions aren&rsquo;t indexed for this subject yet. You can open the verified Google Drive folder directly.</p>
        <div class="empty-notes-actions">
          <a href="${escapeHtml(pyqsDriveUrl)}" target="_blank" rel="noopener noreferrer" class="empty-act-btn empty-act-primary empty-act-drive">
            <i class="fa-brands fa-google-drive" aria-hidden="true"></i>
            <span>${escapeHtml(driveBtnText)}</span>
            <i class="fa-solid fa-arrow-up-right-from-square" aria-hidden="true"></i>
          </a>
        </div>
      </div>
    `;
  }

  function renderPyqsDivision() {
    if (!el.chapterAccordionsContainer || !state.currentSubject) return;
    if (state.questionDataLoading || state.currentMode !== 'pyqs') return;
    if (el.pyqsDivisionBox) el.pyqsDivisionBox.setAttribute('aria-busy', 'false');
    el.chapterAccordionsContainer.innerHTML = '';

    const sub = state.currentSubject;
    const subId = sub.id;

    // Update Drive link button
    if (el.viewSubjectDrivePapersBtn) {
      el.viewSubjectDrivePapersBtn.href = sub.pyqsUrl || sub.driveUrl || DRIVE_ROOT_URL;
      el.viewSubjectDrivePapersBtn.title = 'Open all raw ' + sub.shortName + ' question paper PDFs in Google Drive';
    }

    // Filter questions for current subject & active exam scope
    const examKey = state.activeExam || 'sem';
    const allSubQuestions = QUESTIONS_DATABASE.filter(q => q.subjectId === subId && (!window.isItemInScope || window.isItemInScope(q, examKey)));

    // Build the year filter checkboxes from the years actually present in this subject
    renderYearFilterOptions(allSubQuestions);
    // renderSemesterFilterOptions(allSubQuestions);

    const query = (state.pyqSearchQuery || '').trim();
    const filterOptions = {
      years: state.selectedYears,
      part: state.selectedPart,
      repeatedOnly: state.repeatedOnly,
      query
    };
    const filteredQuestions = filterQuestionList(allSubQuestions, filterOptions);

    // Reflect active filters on the Filters button and the Apply button count
    updateActiveFilterCount();
    updateApplyFilterCount();

    const inScopeChapters = window.getInScopeChapters ? window.getInScopeChapters(examKey) : [1, 2, 3, 4, 5];
    const examConfig = getExamConfig(examKey);

    // Single, accurate count banner
    if (el.pyqCountBanner) {
      const activeLabels = [];
      if (Array.isArray(state.selectedYears) && state.selectedYears.length > 0) {
        activeLabels.push(state.selectedYears.slice().sort((a, b) => b - a).join(', '));
      }
      if (state.selectedPart !== 'all') activeLabels.push('Part ' + state.selectedPart);
      if (state.repeatedOnly) activeLabels.push('Repeated only');
      if (query) activeLabels.push('search: "' + query + '"');
      const filterLabel = activeLabels.length ? ' · ' + activeLabels.join(' · ') : '';
      el.pyqCountBanner.textContent = `Showing ${filteredQuestions.length} question${filteredQuestions.length === 1 ? '' : 's'} · ${examConfig.unitsLabel || 'Units 1–5'}${filterLabel}`;
    }

    state.filteredQuestions = [];
    chapterRenderers.clear();

    // Render in-scope Chapter Accordions
    for (let i = 0; i < inScopeChapters.length; i++) {
      const ch = inScopeChapters[i];
      const chQuestions = filteredQuestions.filter(q => q.chapter === ch);
      const chTotalAll = allSubQuestions.filter(q => q.chapter === ch).length;
      const chShortCount = chQuestions.filter(q => q.part === 'A').length;
      const chLongCount = chQuestions.filter(q => q.part === 'B').length;
      const chRepCount = chQuestions.filter(q => q.frequency > 1).length;
      const chShortMarks = Array.from(new Set(chQuestions.filter(q => q.part === 'A').map(q => Number(q.marks)).filter(Number.isFinite))).sort((a, b) => a - b);
      const chLongMarks = Array.from(new Set(chQuestions.filter(q => q.part === 'B').map(q => Number(q.marks)).filter(Number.isFinite))).sort((a, b) => a - b);

      // Auto-expand if active search matches questions in this chapter
      let isExpanded = Boolean(state.expandedChapters[ch]);
      if (query && chQuestions.length > 0) {
        isExpanded = true;
      }

      const card = document.createElement('div');
      card.className = 'chapter-accordion-card' + (isExpanded ? ' open' : '');
      card.id = 'chapterAccordion-' + ch;

      card.innerHTML = `
        <div class="chapter-accordion-header" role="button" tabindex="0" data-chapter="${ch}" aria-expanded="${isExpanded}">
          <div class="ch-header-left">
            <span class="ch-badge">Unit ${ch}</span>
          </div>
          <div class="ch-header-right">
            <span class="ch-count-badge">${chQuestions.length} Question${chQuestions.length === 1 ? '' : 's'}</span>
            <div class="ch-breakdown-tags">
              <span class="ch-sub-tag short">${chShortCount} Short${chShortMarks.length ? ' (' + chShortMarks.join('/') + 'M)' : ''}</span>
              <span class="ch-sub-tag long">${chLongCount} Long${chLongMarks.length ? ' (' + chLongMarks.join('/') + 'M)' : ''}</span>
              ${chRepCount > 0 ? `<span class="ch-sub-tag rep"><i class="fa-solid fa-fire"></i> ${chRepCount} Repeated</span>` : ''}
            </div>
            <i class="fa-solid fa-chevron-down ch-chevron"></i>
          </div>
        </div>
        <div class="chapter-accordion-body" style="display: ${isExpanded ? 'block' : 'none'};">
          <div class="chapter-questions-container" id="chapterQuestionsList-${ch}"></div>
        </div>
      `;

      // Accordion click toggle
      const headerEl = card.querySelector('.chapter-accordion-header');
      headerEl.addEventListener('click', () => toggleChapterAccordion(ch));
      headerEl.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          toggleChapterAccordion(ch);
        }
      });

      // Keep hundreds of hidden question cards out of the DOM until this unit opens.
      const sortedQuestions = chQuestions.sort((a, b) =>
        a.part.localeCompare(b.part) || (b.frequency || 0) - (a.frequency || 0)
      );
      state.filteredQuestions.push(...sortedQuestions);
      state.expandedChapters[ch] = isExpanded;
      chapterRenderers.set(ch, () => {
        const listEl = card.querySelector('#chapterQuestionsList-' + ch);
        if (chQuestions.length === 0) {
          const emptyTitle = chTotalAll === 0
            ? `No in-scope questions in Unit ${ch} for ${examConfig.name}`
            : `No questions matching current filters in Unit ${ch}`;
          const emptyCopy = chTotalAll === 0
            ? 'The bank has no question confidently mapped to this unit for the selected exam. View Semester End for full semester syllabus coverage, or report a missing mapping.'
            : `Total ${chTotalAll} authentic questions available in this chapter. Try selecting "All Years" or "All Questions".`;
          listEl.innerHTML = `
            <div class="empty-state-box" style="padding: 18px; margin: 6px 0;">
              <div class="empty-state-title" style="font-size: 13.5px;">${escapeHtml(emptyTitle)}</div>
              <div class="empty-state-sub" style="font-size: 12px;">${escapeHtml(emptyCopy)}</div>
            </div>
          `;
        } else {
          const partAQuestions = chQuestions.filter(q => q.part === 'A');
          const partBQuestions = chQuestions.filter(q => q.part === 'B');

          if (partAQuestions.length > 0) {
            const secTitleA = document.createElement('div');
            secTitleA.className = 'chapter-part-section-title';
            secTitleA.innerHTML = '<i class="fa-solid fa-pen-fancy"></i> Part A — ' + escapeHtml(getPartMarksSummary(partAQuestions));
            listEl.appendChild(secTitleA);

            partAQuestions.forEach(q => {
              listEl.appendChild(createQuestionCardElement(q));
            });
          }

          if (partBQuestions.length > 0) {
            const secTitleB = document.createElement('div');
            secTitleB.className = 'chapter-part-section-title';
            secTitleB.innerHTML = '<i class="fa-solid fa-book-open"></i> Part B — ' + escapeHtml(getLongMarksSummary(partBQuestions));
            listEl.appendChild(secTitleB);

            partBQuestions.forEach(q => {
              listEl.appendChild(createQuestionCardElement(q));
            });
          }

          const collapseBtn = document.createElement('button');
          collapseBtn.type = 'button';
          collapseBtn.className = 'chapter-collapse-btn';
          collapseBtn.innerHTML = `<i class="fa-solid fa-chevron-up" aria-hidden="true"></i> Collapse Unit ${ch}`;
          collapseBtn.addEventListener('click', () => {
            if (state.expandedChapters[ch]) toggleChapterAccordion(ch);
            card.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth', block: 'start' });
          });
          listEl.appendChild(collapseBtn);
        }

      });
      if (isExpanded) populateChapter(ch);
      el.chapterAccordionsContainer.appendChild(card);
    }
    updateToggleAllButtonState();
  }

  const chapterRenderers = new Map();
  function populateChapter(ch) {
    const render = chapterRenderers.get(ch);
    if (render) {
      render();
      chapterRenderers.delete(ch);
    }
  }

  function setChapterExpanded(ch, open) {
    const card = document.getElementById('chapterAccordion-' + ch);
    if (!card) return;
    if (open) populateChapter(ch);
    state.expandedChapters[ch] = open;
    card.classList.toggle('open', open);
    card.querySelector('.chapter-accordion-body').style.display = open ? 'block' : 'none';
    card.querySelector('.chapter-accordion-header').setAttribute('aria-expanded', String(open));
  }

  function toggleChapterAccordion(ch) {
    setChapterExpanded(ch, !state.expandedChapters[ch]);
    updateToggleAllButtonState();
  }

  function visibleChapters() {
    return window.getInScopeChapters ? window.getInScopeChapters(state.activeExam || 'sem') : [1, 2, 3, 4, 5];
  }

  function toggleAllChapters() {
    const chapters = visibleChapters();
    const open = !chapters.every(ch => state.expandedChapters[ch]);
    chapters.forEach(ch => setChapterExpanded(ch, open));
    updateToggleAllButtonState();
  }

  function updateToggleAllButtonState() {
    if (!el.toggleAllChaptersText) return;
    const allOpen = visibleChapters().every(ch => state.expandedChapters[ch]);
    el.toggleAllChaptersText.textContent = allOpen ? 'Collapse All' : 'Expand All';
  }

  function printedSemesters(q) {
    const list = (q.appearances && q.appearances.length) ? q.appearances : [{ semester: q.semester }];
    return Array.from(new Set(list.map(a => a && a.semester).filter(Boolean)));
  }

  // The Drive folders mix in papers that are printed for other semesters (mostly
  // IV-sem Java/DBMS/SE papers from MR-21/22). Label them honestly instead of
  // pretending every paper is a III-semester paper.
  function semesterBadgeHtml(q) {
    return '';
  }

  function createQuestionCardElement(q) {
    const isPartA = q.part === 'A';
    const row = document.createElement('div');
    row.className = 'q-compact-item';
    row.dataset.qid = q.id;

    const subForCard = SUBJECTS_DATA[q.subjectId] || state.currentSubject;
    const directPdfUrl = q.driveFileId
      ? ('https://drive.google.com/file/d/' + q.driveFileId + '/view?usp=sharing')
      : (subForCard && subForCard.driveUrl ? subForCard.driveUrl : DRIVE_ROOT_URL);

    const cleanText = cleanHumanFriendlyQuestion(q.question);
    const qNum = q.questionNumber || 'Q';

    row.innerHTML = `
      <div class="q-compact-header" role="button" tabindex="0" aria-expanded="false" title="Click to view question options">
        <span class="q-compact-num">${escapeHtml(qNum)}</span>
        <div class="q-compact-text">${escapeHtml(cleanText)}</div>
        <div class="q-compact-toggle">
          <i class="fa-solid fa-chevron-down q-compact-chevron" aria-hidden="true"></i>
        </div>
      </div>
      <div class="q-compact-drawer" style="display: none;">
        <div class="q-compact-meta-row">
          <span class="q-meta-chip part-chip">Part ${q.part || 'A'} · ${marksLabel(q.marks)}</span>
          <span class="q-meta-chip unit-chip">Unit ${q.chapter || 1}</span>
          ${(q.years && q.years.length) ? `<span class="q-meta-chip year-chip"><i class="fa-regular fa-calendar"></i> Asked in: ${escapeHtml(q.years.join(', '))}</span>` : ''}
          ${q.frequency > 1 ? `<span class="q-meta-chip rep-chip"><i class="fa-solid fa-fire"></i> Repeated ${q.frequency}x</span>` : ''}
        </div>
        <div class="q-compact-actions">
          <a href="${directPdfUrl}" target="_blank" rel="noopener noreferrer" class="btn-q-drive" title="Directly open original ${escapeHtml(q.paperName || 'paper')} in Google Drive">
            <i class="fa-solid fa-file-pdf"></i>
            <span>${escapeHtml(q.paperName || 'Open paper in Drive')}</span>
            <i class="fa-solid fa-arrow-up-right-from-square q-ext-icon"></i>
          </a>
          <button type="button" class="btn-q-solution" title="View step-by-step worked answer">
            <i class="fa-solid fa-book-open"></i>
            <span>View Solution</span>
          </button>
          <button type="button" class="btn-q-ask"><i class="fa-solid fa-wand-magic-sparkles" aria-hidden="true"></i> Ask with AI</button>
        </div>
      </div>
    `;

    const header = row.querySelector('.q-compact-header');
    const drawer = row.querySelector('.q-compact-drawer');
    const solBtn = row.querySelector('.btn-q-solution');
    row.querySelector('.btn-q-ask').addEventListener('click', () => openAskWithModal(q));

    function toggleDrawer(e) {
      if (e) e.stopPropagation();
      const isOpen = drawer.style.display !== 'none';
      if (isOpen) {
        drawer.style.display = 'none';
        row.classList.remove('is-open');
        header.setAttribute('aria-expanded', 'false');
      } else {
        drawer.style.display = 'block';
        row.classList.add('is-open');
        header.setAttribute('aria-expanded', 'true');
      }
    }

    header.addEventListener('click', toggleDrawer);
    header.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        toggleDrawer();
      }
    });

    if (solBtn) {
      solBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        openSolutionModal(q);
      });
    }

    return row;
  }

  function cleanHumanFriendlyQuestion(text) {
    if (!text) return '';
    let s = String(text);
    // Strip LaTeX / Math delimiter tokens
    s = s.replace(/\\\[\s*/g, '').replace(/\s*\\\]/g, '');
    s = s.replace(/\\\(\s*/g, '').replace(/\s*\\\)/g, '');
    s = s.replace(/\$\$([^$]+)\$\$/g, '$1');
    s = s.replace(/\$([a-zA-Z0-9_\-\+\*\/\(\)\{\}\s,]+)\$/g, '$1');
    s = s.replace(/@@GEMINI_MATH_\d+@@/g, '');
    s = s.replace(/\?\$/g, '');
    // Clean and decode logic symbols
    s = s.replace(/\b-(P\b|\b-\(|~(?=[P-Z\(]))/g, '¬');
    s = s.replace(/([A-Z])V([A-Z])/g, '$1 ∨ $2');
    s = s.replace(/([A-Z])A([A-Z])/g, '$1 ∧ $2');
    s = s.replace(/<->/g, ' ↔ ');
    s = s.replace(/->/g, ' → ');
    s = s.replace(/<=/g, ' ≤ ');
    s = s.replace(/>=/g, ' ≥ ');
    s = s.replace(/!=/g, ' ≠ ');
    return s.replace(/\s+/g, ' ').trim();
  }

  function formatQuestionMath(text) {
    if (!text) return '';
    if (window.RichText && typeof window.RichText.render === 'function') {
      return window.RichText.render(text);
    }
    return escapeHtml(text);
  }

  function solveQuestionWithGemini(q) {
    const sub = SUBJECTS_DATA[q.subjectId] || state.currentSubject;
    const subName = sub ? (sub.shortName + ' — ' + sub.title) : q.subjectId;
    const partDesc = 'Part ' + q.part + ' (' + marksLabel(q.marks) + ', ' + (q.part === 'A' ? 'short answer' : 'long answer') + ')';

    const promptText = 'Explain and solve this MGIT examination question from ' + subName + '. ' +
      'Unit ' + q.chapter + ', ' + partDesc + ', paper: ' + q.paperName + '. ' +
      'Question: ' + q.question + ' ' +
      'Structure the answer with definitions, steps, a diagram description or formula where useful, and the key points needed for full marks.';

    openGeminiModal();
    if (el.geminiQueryInput) {
      el.geminiQueryInput.value = promptText;
      el.geminiQueryInput.focus();
      const end = el.geminiQueryInput.value.length;
      try { el.geminiQueryInput.setSelectionRange(end, end); } catch (e) {}
    }
    showToast('Question added. Tap send when you are ready.');
  }

  // -------------------------------------------------------------
  // Question Detail Modal
  // -------------------------------------------------------------
  function formatPaperName(paperName) {
    if (!paperName) return 'Original paper';
    const raw = String(paperName).replace(/\.pdf$/i, '').trim();
    const lower = raw.toLowerCase();

    const months = {
      jan: 'Jan', january: 'Jan',
      feb: 'Feb', february: 'Feb',
      mar: 'Mar', march: 'Mar',
      apr: 'Apr', april: 'Apr',
      may: 'May',
      jun: 'Jun', june: 'Jun',
      jul: 'Jul', july: 'Jul',
      aug: 'Aug', august: 'Aug',
      sep: 'Sep', sept: 'Sep', september: 'Sep',
      oct: 'Oct', october: 'Oct',
      nov: 'Nov', november: 'Nov',
      dec: 'Dec', december: 'Dec'
    };

    let month = '';
    const monthMatch = lower.match(/\b(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t|tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\b/);
    if (monthMatch) month = months[monthMatch[1]] || '';

    let year = '';
    const yearMatch = lower.match(/\b(20\d{2})\b/);
    if (yearMatch) {
      year = yearMatch[1];
    } else {
      const shortYear = lower.match(/\b(\d{2})\b/);
      if (shortYear) {
        const n = parseInt(shortYear[1], 10);
        if (n >= 10) year = '20' + shortYear[1];
      }
    }

    let kind = '';
    const hasSupp = /\bsupp(?:le|lement(?:ary)?)?\b/.test(lower);
    const hasReg = /\breg(?:ular)?\b/.test(lower);
    if (hasSupp && hasReg) kind = 'Regular & Supplementary';
    else if (hasSupp) kind = 'Supplementary';
    else if (hasReg) kind = 'Regular';

    const parts = [];
    if (month && year) parts.push(`${month} ${year}`);
    else if (month) parts.push(month);
    else if (year) parts.push(year);
    if (kind) parts.push(kind);

    return parts.length ? parts.join(' · ') : raw;
  }

  let lastActiveInfoTrigger = null;

  function openQuestionModal(q, triggerEl) {
    if (!q) return;
    try {
      state.currentQuestion = q;
      lastActiveInfoTrigger = triggerEl || document.activeElement;
      const sub = SUBJECTS_DATA[q.subjectId] || state.currentSubject;

      if (el.modalSubjectBadge) el.modalSubjectBadge.textContent = sub ? sub.shortName : (q.subjectId || 'CSE');
      if (el.modalPartBadge) el.modalPartBadge.textContent = `Part ${q.part || 'A'} • ${marksLabel(q.marks)}`;
      if (el.modalUnitBadge) el.modalUnitBadge.textContent = `Unit ${q.chapter || 1}`;

      if (el.modalSemesterBadge) {
        el.modalSemesterBadge.style.display = 'none';
        el.modalSemesterBadge.textContent = '';
      }

      if (el.modalQuestionTitle) el.modalQuestionTitle.innerHTML = formatQuestionMath(q.question || 'No question text available');
      if (el.modalYearsAppeared) el.modalYearsAppeared.textContent = (Array.isArray(q.years) && q.years.length) ? q.years.join(', ') : 'Not specified';
      if (el.modalRecurrence) {
        el.modalRecurrence.textContent = q.frequency > 1
          ? `Repeated across ${q.frequency} exam papers (${(q.years || []).join(', ')})`
          : 'Appeared in 1 exam paper';
      }
      const pageLabel = Number.isFinite(Number(q.pageNumber)) && Number(q.pageNumber) > 0 ? ` · Page ${q.pageNumber}` : '';
      if (el.modalPaperName) el.modalPaperName.textContent = `${formatPaperName(q.paperName || 'University Examination')}${pageLabel}`;
      if (el.modalOutcome) el.modalOutcome.textContent = q.courseOutcome || q.outcome || 'Not mapped in this dataset';

      if (el.modalTipText) {
        el.modalTipText.innerHTML = formatQuestionMath(
          q.tip || `This is a ${marksLabel(q.marks)} ${q.part === 'A' ? 'short-answer' : 'long-answer'} question from Unit ${q.chapter || 1}. Write the formal definition, the required mathematical equations or architecture diagram, and a concise concluding summary.`
        );
      }

      const paperLink = q.driveFileId
        ? `https://drive.google.com/file/d/${q.driveFileId}/view?usp=sharing`
        : (sub && sub.driveUrl ? sub.driveUrl : DRIVE_ROOT_URL);

      if (el.modalOpenDrivePaperBtn) {
        el.modalOpenDrivePaperBtn.href = paperLink;
        const span = el.modalOpenDrivePaperBtn.querySelector('span');
        if (span) span.textContent = q.driveFileId ? `Open “${q.paperName}” PDF in Google Drive` : 'Open the subject Drive folder';
        el.modalOpenDrivePaperBtn.title = q.driveFileId ? `Direct link to the original ${q.paperName} file in Google Drive` : 'Open the Google Drive folder for this subject';
      }

      if (el.modalPaperInlineLink) {
        el.modalPaperInlineLink.href = paperLink;
        el.modalPaperInlineLink.innerHTML = q.driveFileId
          ? 'Open paper in Drive <i class="fa-solid fa-arrow-up-right-from-square" aria-hidden="true"></i>'
          : 'Open subject folder <i class="fa-solid fa-arrow-up-right-from-square" aria-hidden="true"></i>';
      }

      if (el.questionModal) {
        el.questionModal.style.display = 'flex';
        el.questionModal.style.zIndex = '100003';
        const closeBtn = document.getElementById('closeQuestionModalBtn');
        if (closeBtn) closeBtn.focus();
      }
    } catch (err) {
      console.error('[Info Modal Error] Failed to open modal for question id:', q && q.id, err);
      // Fallback display
      if (el.questionModal) {
        el.questionModal.style.display = 'flex';
        el.questionModal.style.zIndex = '100003';
      }
    }
  }

  function closeQuestionModal() {
    if (el.questionModal) el.questionModal.style.display = 'none';
    if (lastActiveInfoTrigger && typeof lastActiveInfoTrigger.focus === 'function') {
      try { lastActiveInfoTrigger.focus(); } catch (e) {}
    }
  }

  // -------------------------------------------------------------
  // Contribution Workflow (Warning -> Multi-file Upload Form)
  // -------------------------------------------------------------
  function promptContribute(type) {
    pendingContribContext.resourceType = type || 'Notes';
    pendingContribContext.semesterId = Number(state.activeSemester || (state.currentSubject && state.currentSubject.semesterId) || 3);
    pendingContribContext.subjectId = state.currentSubject ? state.currentSubject.id : 'DM';

    // Show Warning Pop-up first
    el.contribWarningModal.style.display = 'flex';
  }

  function populateContributionSubjects(semesterId, selectedSubjectId) {
    if (!el.uploadSubjectSelect) return;
    const catalog = Array.isArray(window.SEMESTERS_CATALOG) ? window.SEMESTERS_CATALOG.slice() : [];
    if (!catalog.length) return;

    catalog.sort((a, b) => (a.id || 0) - (b.id || 0));
    el.uploadSubjectSelect.innerHTML = '';

    catalog.forEach(sem => {
      const group = document.createElement('optgroup');
      group.label = sem.title;
      const list = typeof window.getSemesterSubjects === 'function' ? window.getSemesterSubjects(sem.id) : [];
      list.forEach(sub => {
        const opt = document.createElement('option');
        opt.value = sub.id;
        opt.textContent = (sem.id === 3 && sub.shortName && sub.shortName !== sub.title)
          ? `${sub.shortName} — ${sub.title}`
          : sub.title;
        opt.dataset.semesterId = String(sem.id);
        group.appendChild(opt);
      });
      el.uploadSubjectSelect.appendChild(group);
    });

    if (selectedSubjectId) {
      el.uploadSubjectSelect.value = selectedSubjectId;
    }
    if (!el.uploadSubjectSelect.value && el.uploadSubjectSelect.options.length > 0) {
      el.uploadSubjectSelect.selectedIndex = 0;
    }
  }

  function proceedToUploadForm() {
    el.contribWarningModal.style.display = 'none';

    const semId = Number(pendingContribContext.semesterId || state.activeSemester || 3);
    const defaultSub = pendingContribContext.subjectId || (semId === 3 ? 'DM' : '');
    populateContributionSubjects(semId, defaultSub);

    if (el.uploadResourceType) el.uploadResourceType.value = pendingContribContext.resourceType === 'PYQ' ? 'PYQ' : 'Notes';
    if (el.uploadChapterSelect) el.uploadChapterSelect.value = '1';

    // Always start from the form, not the WhatsApp hand-off panel
    const form = el.contribUploadForm;
    if (form) form.hidden = false;
    if (el.contribHandoffPanel) el.contribHandoffPanel.hidden = true;

    el.contribUploadModal.style.display = 'flex';
  }

  function handleFilesChosen(filesList) {
    // Direct WhatsApp send flow - files attached directly in WhatsApp
  }

  function renderSelectedFiles() {
    if (el.selectedFilesList) el.selectedFilesList.innerHTML = '';
  }

  function submitContribution(e) {
    e.preventDefault();

    const subCode = el.uploadSubjectSelect ? el.uploadSubjectSelect.value : '';
    const selectedOpt = el.uploadSubjectSelect && el.uploadSubjectSelect.selectedOptions
      ? el.uploadSubjectSelect.selectedOptions[0]
      : null;
    const semId = selectedOpt && selectedOpt.dataset.semesterId
      ? Number(selectedOpt.dataset.semesterId)
      : Number(state.activeSemester || 3);
    const semInfo = getSemesterInfo(semId);
    const resType = el.uploadResourceType ? el.uploadResourceType.value : 'Notes';
    const chapterVal = el.uploadChapterSelect ? el.uploadChapterSelect.value : '1';

    const subMeta = getSubjectById(subCode, semId);
    const subLabel = subMeta
      ? ((subMeta.shortName && subMeta.shortName !== subMeta.title) ? `${subMeta.shortName} - ${subMeta.title}` : subMeta.title)
      : subCode;
    const semLabel = (semInfo && semInfo.title) || `Semester ${semId}`;
    const unitLabel = chapterVal === 'All' ? 'All Units' : `Unit ${chapterVal}`;

    const message = [
      'Hi Amaan, I want to contribute study material to MGIT PYQ Hub.',
      '',
      `Semester: ${semLabel}`,
      `Subject: ${subLabel}`,
      `Category: ${resType}`,
      `Chapter: ${unitLabel}`
    ].join('\n');

    lastContributionMessage = message;
    const waUrl = 'https://wa.me/916303191696?text=' + encodeURIComponent(message);
    window.open(waUrl, '_blank', 'noopener');

    // Swap the form for the honest thank-you message
    if (el.contribUploadForm) el.contribUploadForm.hidden = true;
    if (el.contribHandoffPanel) el.contribHandoffPanel.hidden = false;

    if (el.contribUploadForm) el.contribUploadForm.reset();
  }

  async function copyContributionMessage() {
    if (!lastContributionMessage) return;
    try {
      await navigator.clipboard.writeText(lastContributionMessage);
      showToast('Message copied to clipboard.');
    } catch (err) {
      showToast('Could not copy automatically.');
    }
  }

  // -------------------------------------------------------------
  // Gemini AI App State & Chat Session Management
  // -------------------------------------------------------------
  function loadGeminiChats() {
    const loaded = safeLoadJson('mgit_gemini_chats', []);
    state.geminiChats = Array.isArray(loaded) ? loaded.filter(c => c && typeof c === 'object' && c.id) : [];

    if (state.geminiChats.length === 0) {
      createNewGeminiChat();
    } else {
      state.activeChatId = state.geminiChats[0].id;
      renderGeminiHistoryList();
      renderActiveChat();
    }
  }

  function saveGeminiChats() {
    try {
      localStorage.setItem('mgit_gemini_chats', JSON.stringify(state.geminiChats));
    } catch (e) {
      console.warn('Failed to save chats to localStorage:', e);
    }
  }

  function createNewGeminiChat() {
    const newChat = {
      id: 'chat_' + Date.now(),
      title: 'New Conversation',
      createdAt: Date.now(),
      messages: []
    };
    if (!Array.isArray(state.geminiChats)) {
      state.geminiChats = [];
    }
    state.geminiChats.unshift(newChat);
    state.activeChatId = newChat.id;
    saveGeminiChats();
    renderGeminiHistoryList();
    renderActiveChat();
    if (el.geminiSidebar && window.innerWidth <= 820) {
      el.geminiSidebar.classList.remove('open');
    }
  }

  function switchGeminiChat(chatId) {
    state.activeChatId = chatId;
    renderGeminiHistoryList();
    renderActiveChat();
    if (el.geminiSidebar && window.innerWidth <= 820) {
      el.geminiSidebar.classList.remove('open');
    }
  }

  function deleteGeminiChat(chatId, e) {
    if (e) e.stopPropagation();
    state.geminiChats = state.geminiChats.filter(c => c.id !== chatId);
    saveGeminiChats();
    if (state.activeChatId === chatId) {
      if (state.geminiChats.length > 0) {
        state.activeChatId = state.geminiChats[0].id;
        renderGeminiHistoryList();
        renderActiveChat();
      } else {
        createNewGeminiChat();
      }
    } else {
      renderGeminiHistoryList();
    }
  }

  function clearAllGeminiChats() {
    state.geminiChats = [];
    saveGeminiChats();
    createNewGeminiChat();
    showToast('All chat history cleared.');
  }

  function renderGeminiHistoryList() {
    if (!el.geminiHistoryList) return;
    el.geminiHistoryList.innerHTML = '';
    if (!state.geminiChats || state.geminiChats.length === 0) {
      el.geminiHistoryList.innerHTML = '<div class="empty-history-text" style="padding:14px; color:#94a3b8; font-size:12px; text-align:center;">No previous chats</div>';
      return;
    }
    state.geminiChats.forEach(chat => {
      const item = document.createElement('div');
      item.className = 'history-item-btn' + (chat.id === state.activeChatId ? ' active' : '');
      item.innerHTML = `
        <i class="fa-regular fa-message"></i>
        <span class="chat-title">${escapeHtml(chat.title || 'Conversation')}</span>
        <button type="button" class="btn-del-chat" title="Delete conversation">
          <i class="fa-solid fa-xmark"></i>
        </button>
      `;
      item.addEventListener('click', () => switchGeminiChat(chat.id));
      const delBtn = item.querySelector('.btn-del-chat');
      if (delBtn) {
        delBtn.addEventListener('click', (e) => deleteGeminiChat(chat.id, e));
      }
      el.geminiHistoryList.appendChild(item);
    });
  }

  const GENERAL_STUDY_SUGGESTIONS = [
    {
      iconClass: 'dm',
      icon: 'fa-solid fa-calendar-days',
      title: 'Make a Study Timetable',
      sub: 'Day-by-day exam prep plan & daily schedule',
      query: 'Create a realistic day-by-day study timetable for my upcoming MGIT CSE exams. Ask me which subjects I have, how many days are left, and my strong or weak topics first.'
    },
    {
      iconClass: 'dbms',
      icon: 'fa-solid fa-pen-nib',
      title: 'Exam Answer Blueprint',
      sub: 'Structure 2-mark & 10-mark answers to score more',
      query: 'Give me an exam answer writing blueprint for JNTUH/MGIT exams: how to structure 2-mark short answers and 10-mark long answers with headings, diagrams, and formulas.'
    },
    {
      iconClass: 'coa',
      icon: 'fa-solid fa-lightbulb',
      title: 'Explain Any Topic Simply',
      sub: 'Step-by-step intuition, diagrams & examples',
      query: 'I want to understand a tough engineering topic clearly. Ask me which subject, semester, and topic I am studying, then break it down step-by-step with real examples.'
    },
    {
      iconClass: 'se',
      icon: 'fa-solid fa-bolt',
      title: 'Rapid Revision Cheat Sheet',
      sub: 'Key formulas, definitions & quick comparisons',
      query: 'Build me a rapid last-minute revision cheat sheet with key definitions, important formulas, differences, and common exam mistakes. Ask me which subject or unit to cover.'
    },
    {
      iconClass: 'oopj',
      icon: 'fa-solid fa-code',
      title: 'Code & Algorithm Dry Run',
      sub: 'Trace C, Java, DS & logic step by step',
      query: 'Help me trace code or an algorithm line by line with a dry-run table and time/space complexity. Tell me you are ready and ask me to share the code or problem.'
    },
    {
      iconClass: 'dm',
      icon: 'fa-solid fa-list-check',
      title: 'Practice Quiz & Viva Prep',
      sub: 'Test weak topics with MCQs & short questions',
      query: 'Quiz me actively on my weak topics with MCQs, viva questions, and numericals! Ask me my semester, subject, and difficulty first, then ask one question at a time.'
    }
  ];

  function renderGeminiSuggestions() {
    if (!el.geminiPromptGrid) return;
    const baseList = GENERAL_STUDY_SUGGESTIONS.slice();

    if (state.currentSubject && state.currentSubject.title) {
      const subjName = state.currentSubject.title;
      baseList.push({
        iconClass: 'coa',
        icon: 'fa-solid fa-book-open',
        title: `Revise ${state.currentSubject.shortName || subjName}`,
        sub: 'Important topics, PYQ patterns & key concepts',
        query: `Help me revise the highest-yield topics and common exam questions in ${subjName} for my MGIT CSE exam.`
      });
    }

    el.geminiPromptGrid.innerHTML = '';
    baseList.forEach(item => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'gemini-prompt-card';
      btn.setAttribute('data-query', item.query);
      btn.innerHTML = `
        <div class="card-icon ${escapeHtml(item.iconClass)}"><i class="${escapeHtml(item.icon)}" aria-hidden="true"></i></div>
        <div class="card-text">
          <strong>${escapeHtml(item.title)}</strong>
          <span>${escapeHtml(item.sub)}</span>
        </div>
      `;
      btn.addEventListener('click', () => {
        if (el.geminiQueryInput) el.geminiQueryInput.value = item.query;
        handleGeminiQuery(item.query);
      });
      el.geminiPromptGrid.appendChild(btn);
    });
  }

  function renderActiveChat() {
    const chat = state.geminiChats.find(c => c.id === state.activeChatId);
    if (!chat) return;

    if (el.geminiCurrentChatTitle) {
      el.geminiCurrentChatTitle.textContent = chat.title || 'AI Study Assistant';
    }

    if (!chat.messages || chat.messages.length === 0) {
      renderGeminiSuggestions();
      if (el.geminiWelcomeScreen) el.geminiWelcomeScreen.style.display = 'flex';
      if (el.geminiChatOutput) {
        el.geminiChatOutput.style.display = 'none';
        el.geminiChatOutput.innerHTML = '';
      }
    } else {
      if (el.geminiWelcomeScreen) el.geminiWelcomeScreen.style.display = 'none';
      if (el.geminiChatOutput) {
        el.geminiChatOutput.style.display = 'flex';
        el.geminiChatOutput.innerHTML = '';
        chat.messages.forEach(msg => {
          if (msg.role === 'user') {
            const userMsg = document.createElement('div');
            userMsg.className = 'user-msg';
            let imgHtml = '';
            if (msg.image) {
              imgHtml = `<img src="${escapeHtml(msg.image)}" class="msg-attached-img" alt="Attached study image">`;
            }
            userMsg.innerHTML = `${imgHtml}<span>${escapeHtml(msg.text)}</span>`;
            el.geminiChatOutput.appendChild(userMsg);
          } else {
            const aiMsg = document.createElement('div');
            aiMsg.className = 'ai-msg';
            updateAiMessageContent(aiMsg, msg.text);
            el.geminiChatOutput.appendChild(aiMsg);
          }
        });
        el.geminiChatOutput.scrollTop = el.geminiChatOutput.scrollHeight;
      }
    }
  }

  function toggleGeminiSidebar() {
    if (el.geminiSidebar) {
      el.geminiSidebar.classList.toggle('open');
    }
  }

  function closeGeminiSidebar() {
    if (el.geminiSidebar) {
      el.geminiSidebar.classList.remove('open');
    }
  }

  function toggleSuggestions() {
    if (!el.geminiSuggestionsScrollBox) return;
    const isCollapsed = el.geminiSuggestionsScrollBox.classList.toggle('collapsed');
    if (el.toggleSuggestionsBtn) {
      el.toggleSuggestionsBtn.classList.toggle('collapsed', isCollapsed);
      el.toggleSuggestionsBtn.setAttribute('aria-expanded', !isCollapsed);
    }
  }

  // -------------------------------------------------------------
  // Camera & Image Attachment
  // -------------------------------------------------------------
  function setupImageAndCameraAttachment() {
    if (el.geminiCameraBtn && el.geminiCameraInput) {
      el.geminiCameraBtn.addEventListener('click', () => {
        el.geminiCameraInput.click();
      });
      el.geminiCameraInput.addEventListener('change', (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        clearImagePreview();
        if (['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
          if (!file.size || file.size > 3_000_000) {
            showToast('Choose a JPEG, PNG, or WebP image up to 3 MB.');
            return;
          }
          const reader = new FileReader();
          reader.onload = (loadEvt) => {
            const dataUrl = loadEvt.target.result;
            const base64Data = dataUrl.split(',')[1];
            state.pendingGeminiImage = {
              dataUrl,
              base64Data,
              mimeType: file.type
            };
            if (el.geminiPreviewImg) el.geminiPreviewImg.src = dataUrl;
            if (el.geminiImagePreviewStrip) el.geminiImagePreviewStrip.style.display = 'flex';
            showToast('File attached. Ready to send to the AI assistant.');
          };
          reader.onerror = () => showToast('Could not read this image. Please choose it again.');
          reader.readAsDataURL(file);
        } else {
          showToast('Choose a JPEG, PNG, or WebP image up to 3 MB.');
        }
      });
    }
    if (el.removeGeminiImgBtn) {
      el.removeGeminiImgBtn.addEventListener('click', clearImagePreview);
    }
  }

  function clearImagePreview() {
    state.pendingGeminiImage = null;
    if (el.geminiCameraInput) el.geminiCameraInput.value = '';
    if (el.geminiImagePreviewStrip) el.geminiImagePreviewStrip.style.display = 'none';
    if (el.geminiPreviewImg) el.geminiPreviewImg.src = '';
  }

  // -------------------------------------------------------------
  // Live Voice Speech Recognition
  // -------------------------------------------------------------
  function setupSpeechRecognition() {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition) {
      try {
        state.speechRecognition = new SpeechRecognition();
        state.speechRecognition.continuous = false;
        state.speechRecognition.interimResults = true;
        state.speechRecognition.lang = 'en-IN';

        state.speechRecognition.onstart = () => {
          state.isSpeechListening = true;
          if (el.geminiMicBtn) el.geminiMicBtn.classList.add('listening');
          showToast('Listening... Speak your academic question.');
        };

        state.speechRecognition.onresult = (evt) => {
          let transcript = '';
          for (let i = evt.resultIndex; i < evt.results.length; i++) {
            transcript += evt.results[i][0].transcript;
          }
          if (el.geminiQueryInput) {
            el.geminiQueryInput.value = transcript;
          }
        };

        state.speechRecognition.onerror = (evt) => {
          console.warn('Speech recognition error:', evt.error);
          state.isSpeechListening = false;
          if (el.geminiMicBtn) el.geminiMicBtn.classList.remove('listening');
        };

        state.speechRecognition.onend = () => {
          state.isSpeechListening = false;
          if (el.geminiMicBtn) el.geminiMicBtn.classList.remove('listening');
        };
      } catch (err) {
        console.warn('Speech recognition init error:', err);
      }
    }

    if (el.geminiMicBtn) {
      el.geminiMicBtn.addEventListener('click', toggleSpeechRecognition);
    }
  }

  function toggleSpeechRecognition() {
    if (!state.speechRecognition) {
      showToast('Voice input is not supported in this browser. Please type your query.');
      return;
    }
    if (state.isSpeechListening) {
      state.speechRecognition.stop();
    } else {
      try {
        state.speechRecognition.start();
      } catch (err) {
        console.warn('Could not start speech recognition:', err);
      }
    }
  }

  // -------------------------------------------------------------
  // Floating Gemini AI Study Assistant
  // -------------------------------------------------------------
  function openGeminiModal() {
    if (!el.geminiModal) return;
    state.preAiScrollY = window.scrollY || 0;
    renderGeminiSuggestions();
    el.geminiModal.style.display = 'flex';
    document.body.classList.add('ai-modal-open');
    document.documentElement.classList.add('ai-modal-open');
    if (!state.activeChatId || !state.geminiChats.find(c => c.id === state.activeChatId)) {
      loadGeminiChats();
    } else {
      renderActiveChat();
    }
    updateAiModelLabel();
    if (el.geminiQueryInput && window.innerWidth > 768) {
      el.geminiQueryInput.focus();
    }
  }

  function closeGeminiModal() {
    if (!el.geminiModal) return;
    el.geminiModal.style.display = 'none';
    unlockModalScroll();
    document.body.classList.remove('ai-modal-open');
    document.documentElement.classList.remove('ai-modal-open');
    closeGeminiSidebar();
    if (typeof state.preAiScrollY === 'number') {
      window.scrollTo({ top: state.preAiScrollY, left: 0, behavior: 'auto' });
    }
  }

  function updateAiModelLabel() {
    if (!el.geminiModelLabel) return;
    el.geminiModelLabel.textContent = 'AI Assistant';
    if (el.geminiLivePill) {
      el.geminiLivePill.title = 'Answers are generated by a secure server-side AI assistant.';
    }
  }

  function setAiBusy(busy) {
    state.aiBusy = Boolean(busy);
    document.body.classList.toggle('ai-running', state.aiBusy);
    document.documentElement.classList.toggle('ai-running', state.aiBusy);
    if (el.geminiSendBtn) {
      el.geminiSendBtn.disabled = state.aiBusy;
      el.geminiSendBtn.setAttribute('aria-busy', state.aiBusy ? 'true' : 'false');
      el.geminiSendBtn.classList.toggle('is-busy', state.aiBusy);
    }
    if (el.geminiQueryInput) {
      el.geminiQueryInput.disabled = state.aiBusy;
    }
    if (el.geminiQueryForm) el.geminiQueryForm.classList.toggle('ai-busy', state.aiBusy);
  }

  async function handleGeminiQuery(queryText) {
    if (state.aiBusy) return;
    const q = (queryText || (el.geminiQueryInput ? el.geminiQueryInput.value : '')).trim();
    const attachedImg = state.pendingGeminiImage;
    if (!q && !attachedImg) return;

    // Ensure active chat exists
    let chat = state.geminiChats.find(c => c.id === state.activeChatId);
    if (!chat) {
      createNewGeminiChat();
      chat = state.geminiChats.find(c => c.id === state.activeChatId);
    }

    // Switch view to chat output
    if (el.geminiWelcomeScreen) el.geminiWelcomeScreen.style.display = 'none';
    if (el.geminiChatOutput) el.geminiChatOutput.style.display = 'flex';

    // If first message in this chat, update title
    if (!chat.messages || chat.messages.length === 0) {
      const titlePrompt = q || (attachedImg ? 'Analyzed Image' : 'Study Question');
      chat.title = titlePrompt.length > 28 ? titlePrompt.substring(0, 28) + '...' : titlePrompt;
      if (el.geminiCurrentChatTitle) el.geminiCurrentChatTitle.textContent = chat.title;
    }

    // Append user message in UI
    const userMsg = document.createElement('div');
    userMsg.className = 'user-msg';
    let imgHtml = '';
    if (attachedImg) {
      imgHtml = `<img src="${escapeHtml(attachedImg.dataUrl)}" class="msg-attached-img" alt="Attached study image">`;
    }
    userMsg.innerHTML = `${imgHtml}<span>${escapeHtml(q || 'Please analyze this study material photo.')}</span>`;
    el.geminiChatOutput.appendChild(userMsg);

    // Record user turn in chat messages
    chat.messages.push({
      role: 'user',
      text: q || 'Please analyze this study material photo.',
      image: attachedImg ? attachedImg.dataUrl : null,
      timestamp: Date.now()
    });

    // Clear input & image preview
    if (el.geminiQueryInput) {
      el.geminiQueryInput.value = '';
      resizeGeminiComposer();
    }
    clearImagePreview();
    el.geminiChatOutput.scrollTop = el.geminiChatOutput.scrollHeight;

    // Thinking state
    const thinkingMsg = document.createElement('div');
    thinkingMsg.className = 'ai-msg';
    thinkingMsg.innerHTML = `
      <div class="ai-msg-header">
        <div class="ai-avatar-badge">
          <svg class="gemini-sparkle-icon" viewBox="0 0 24 24" width="16" height="16" fill="#2563eb">
            <path d="M12 2L14.2 8.3L20.5 10.5L14.2 12.7L12 19L9.8 12.7L3.5 10.5L9.8 8.3L12 2Z" />
          </svg>
          <span class="ai-sender-name">AI Study Assistant</span>
        </div>
        <span class="ai-model-tag">Thinking…</span>
      </div>
      <div class="ai-msg-body" style="color: var(--text-muted); font-style: italic; display: flex; align-items: center; gap: 8px;">
        <i class="fa-solid fa-circle-notch fa-spin"></i> Generating a structured academic answer…
      </div>
    `;
    el.geminiChatOutput.appendChild(thinkingMsg);
    el.geminiChatOutput.scrollTop = el.geminiChatOutput.scrollHeight;
    setAiBusy(true);

    // Server-side AI proxy only. The API key never reaches the browser.
    try {
      const serverRes = await fetch('/api/gemini', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: q,
          semester: state.activeSemester || (state.currentSubject ? state.currentSubject.semesterId : null),
          subject: state.currentSubject ? state.currentSubject.title : '',
          history: chat.messages.map(m => ({ role: m.role, text: m.text })),
          image: attachedImg && attachedImg.base64Data
            ? { mimeType: attachedImg.mimeType, base64Data: attachedImg.base64Data }
            : null
        })
      });

      const data = await serverRes.json().catch(() => ({}));
      if (serverRes.ok && data.success && data.text) {
        updateAiMessageContent(thinkingMsg, data.text);
        chat.messages.push({ role: 'model', text: data.text, timestamp: Date.now() });
        saveGeminiChats();
        renderGeminiHistoryList();
        if (data.model && el.geminiModelLabel) {
          el.geminiModelLabel.textContent = 'AI Assistant';
        }
        el.geminiChatOutput.scrollTop = el.geminiChatOutput.scrollHeight;
        return;
      }

      const reason = data.message || (serverRes.status === 429
        ? 'The AI assistant has reached its request limit for now. Please try again in a minute.'
        : 'The AI assistant could not answer right now. Please try again.');
      updateAiMessageContent(thinkingMsg, `**Unable to generate an answer**\n\n${reason}\n\nYou can still use the original paper link on the question card, or ask again in a moment.`, true, q);
    } catch (e) {
      console.warn('AI request failed:', e);
      updateAiMessageContent(thinkingMsg, '**Unable to reach the AI assistant**\n\nPlease check your connection and try again. The question bank and Drive links still work normally.', true, q);
    } finally {
      setAiBusy(false);
      if (el.geminiChatOutput) el.geminiChatOutput.scrollTop = el.geminiChatOutput.scrollHeight;
    }
  }

  function updateAiMessageContent(element, rawMarkdown, isError, userQuery) {
    let cleanedMarkdown = (rawMarkdown || '').replace(/verify against (?:your|ur) notes[.,!]?/gi, '').replace(/verify with (?:your|ur) notes[.,!]?/gi, '');
    const formattedHtml = formatGeminiResponse(cleanedMarkdown);
    let fallbackHtml = '';
    if (isError) {
      const escapedQuestionAttr = userQuery ? escapeHtml(userQuery).replace(/"/g, '&quot;') : '';
      fallbackHtml = `
        <div class="ai-error-fallback">
          <p class="ai-fallback-msg">We couldn’t generate a response this time. How would you like to continue?</p>
          ${userQuery ? `<button type="button" class="ai-fallback-copy-btn" data-query="${escapedQuestionAttr}" onclick="copyOriginalUserQuestion(this)" title="Copy your question to clipboard">
            <i class="fa-regular fa-copy"></i> Copy my question
          </button>` : ''}
          <div class="ai-fallback-btns">
            <a href="https://chatgpt.com/" target="_blank" rel="noopener noreferrer" class="ai-fallback-btn chatgpt-btn">
              <i class="fa-solid fa-comment-dots"></i>
              <span>Continue with ChatGPT</span>
            </a>
            <a href="https://gemini.google.com/" target="_blank" rel="noopener noreferrer" class="ai-fallback-btn gemini-btn">
              <svg class="gemini-sparkle-icon" viewBox="0 0 24 24" width="16" height="16" fill="currentColor">
                <path d="M12 2L14.2 8.3L20.5 10.5L14.2 12.7L12 19L9.8 12.7L3.5 10.5L9.8 8.3L12 2Z" />
              </svg>
              <span>Continue with Gemini</span>
            </a>
          </div>
        </div>
      `;
    }

    element.innerHTML = `
      <div class="ai-msg-header">
        <div class="ai-avatar-badge">
          <svg class="gemini-sparkle-icon" viewBox="0 0 24 24" width="16" height="16" fill="#2563eb">
            <path d="M12 2L14.2 8.3L20.5 10.5L14.2 12.7L12 19L9.8 12.7L3.5 10.5L9.8 8.3L12 2Z" />
          </svg>
          <span class="ai-sender-name">AI Study Assistant</span>
        </div>
        <span class="ai-model-tag">${isError ? 'Not available' : 'AI'}</span>
      </div>
      <div class="ai-msg-body">
        ${formattedHtml}
        ${fallbackHtml}
      </div>
      <div class="ai-msg-footer">
        <button type="button" class="btn-copy-response" onclick="copyGeminiAiAnswer(this)">
          <i class="fa-regular fa-copy"></i> <span>Copy Answer</span>
        </button>
      </div>
    `;
  }

  // -------------------------------------------------------------
  // Markdown & KaTeX Math Parser (Gemini App Experience)
  // -------------------------------------------------------------
  function renderMathExpr(expr, isBlock) {
    if (!expr) return '';

    // 1. Try KaTeX if loaded
    if (typeof window !== 'undefined' && window.katex && typeof window.katex.renderToString === 'function') {
      try {
        const rendered = window.katex.renderToString(expr, {
          displayMode: isBlock,
          throwOnError: false
        });
        if (rendered && !rendered.includes('katex-error')) {
          return rendered;
        }
      } catch (err) {
        console.warn('KaTeX render error, falling back to clean text math:', err);
      }
    }

    // 2. High-Fidelity Academic Math Fallback (Converts LaTeX tags to clean human-readable math)
    let clean = escapeHtml(expr)
      .replace(/\\times/g, ' × ')
      .replace(/\\cdot/g, ' · ')
      .replace(/\\div/g, ' ÷ ')
      .replace(/\\pm/g, ' ± ')
      .replace(/\\mp/g, ' ∓ ')
      .replace(/\\le(q)?\b/g, ' ≤ ')
      .replace(/\\ge(q)?\b/g, ' ≥ ')
      .replace(/\\ne(q)?\b/g, ' ≠ ')
      .replace(/\\approx/g, ' ≈ ')
      .replace(/\\equiv/g, ' ≡ ')
      .replace(/\\in\b/g, ' ∈ ')
      .replace(/\\notin\b/g, ' ∉ ')
      .replace(/\\subset\b/g, ' ⊂ ')
      .replace(/\\subseteq\b/g, ' ⊆ ')
      .replace(/\\cup\b/g, ' ∪ ')
      .replace(/\\cap\b/g, ' ∩ ')
      .replace(/\\forall\b/g, ' ∀ ')
      .replace(/\\exists\b/g, ' ∃ ')
      .replace(/\\rightarrow|\\to\b/g, ' → ')
      .replace(/\\Rightarrow|\\implies\b/g, ' ⇒ ')
      .replace(/\\leftarrow\b/g, ' ← ')
      .replace(/\\Leftrightarrow|\\iff\b/g, ' ⇔ ')
      .replace(/\\infty\b/g, ' ∞ ')
      .replace(/\\sum\b/g, ' ∑ ')
      .replace(/\\prod\b/g, ' ∏ ')
      .replace(/\\int\b/g, ' ∫ ')
      .replace(/\\alpha\b/g, 'α')
      .replace(/\\beta\b/g, 'β')
      .replace(/\\gamma\b/g, 'γ')
      .replace(/\\delta\b/g, 'δ')
      .replace(/\\Delta\b/g, 'Δ')
      .replace(/\\theta\b/g, 'θ')
      .replace(/\\lambda\b/g, 'λ')
      .replace(/\\mu\b/g, 'μ')
      .replace(/\\pi\b/g, 'π')
      .replace(/\\sigma\b/g, 'σ')
      .replace(/\\omega\b/g, 'ω')
      .replace(/\\Omega\b/g, 'Ω')
      .replace(/\\text\{([^}]+)\}/g, ' $1 ')
      .replace(/\\mathrm\{([^}]+)\}/g, ' $1 ')
      .replace(/\\mathbf\{([^}]+)\}/g, '<strong>$1</strong>')
      .replace(/\\mathit\{([^}]+)\}/g, '<em>$1</em>')
      .replace(/\\frac\{([^}]+)\}\{([^}]+)\}/g, '($1 / $2)')
      .replace(/\\sqrt\{([^}]+)\}/g, '√($1)')
      .replace(/\^([0-9a-zA-Z])/g, '<sup>$1</sup>')
      .replace(/\^\{([^}]+)\}/g, '<sup>$1</sup>')
      .replace(/_([0-9a-zA-Z])/g, '<sub>$1</sub>')
      .replace(/_\{([^}]+)\}/g, '<sub>$1</sub>')
      .replace(/\\([a-zA-Z]+)/g, '$1') // remove remaining unescaped backslashes
      .replace(/\s+/g, ' ')
      .trim();

    if (isBlock) {
      return `<div class="gemini-math-block">${clean}</div>`;
    }
    return `<span class="gemini-math">${clean}</span>`;
  }

  
  function convertLatexArraysToHumanText(str) {
    if (!str || typeof str !== 'string' || !str.includes('\\begin{array}')) return str;
    return str.replace(/(\$\$)?\s*\\begin\{array\}[^}]*\}([\s\S]*?)\\end\{array\}\s*(\$\$)?/g, (match, d1, inner, d2) => {
      // Check if table
      if (inner.includes('\\times') || inner.includes('Vertex in') || inner.includes('|')) {
        const rows = inner.split('\\\\').map(l => l.replace(/\\hline/g, '').trim()).filter(Boolean);
        if (rows.length >= 2) {
          const cleanRows = rows.map(r => r.split('&').map(c => c.replace(/\\text\{([^}]*)\}/g, '$1').replace(/\\times_?{?(\d+)}?/g, '×$1').replace(/\\times/g, '×').replace(/[\$\\]/g, '').trim()));
          const maxCols = Math.max(...cleanRows.map(r => r.length));
          cleanRows.forEach(r => { while (r.length < maxCols) r.push(''); });
          const header = '| ' + cleanRows[0].join(' | ') + ' |';
          const sep = '| ' + Array(maxCols).fill(':---:').join(' | ') + ' |';
          const body = cleanRows.slice(1).map(r => '| ' + r.join(' | ') + ' |').join('\n');
          return '\n\n' + header + '\n' + sep + '\n' + body + '\n\n';
        }
      }

      // Arithmetic / aligned math calculation
      const lines = inner.split('\\\\').map(l => l.trim()).filter(Boolean);
      const rows = [];
      const hasDividerBefore = new Set();
      lines.forEach((l) => {
        if (l.includes('\\hline')) {
          hasDividerBefore.add(rows.length);
          l = l.replace(/\\hline/g, '').trim();
        }
        if (!l) return;
        const cells = l.split('&').map(c => {
          return c
            .replace(/\\text\{([^}]*)\}/g, '$1')
            .replace(/\\mathbf\{([^}]*)\}/g, '$1')
            .replace(/\\mathit\{([^}]*)\}/g, '$1')
            .replace(/_\{?(\d+)\}?/g, '_$1')
            .replace(/\\,/g, ' ')
            .replace(/\\quad/g, ' ')
            .replace(/[\$]/g, '')
            .trim();
        });
        rows.push(cells);
      });

      if (!rows.length) return match;
      const maxCols = Math.max(...rows.map(r => r.length));
      const colWidths = Array(maxCols).fill(0);
      rows.forEach(r => {
        r.forEach((c, i) => { colWidths[i] = Math.max(colWidths[i], c.length); });
      });

      const out = [];
      rows.forEach((r, idx) => {
        if (hasDividerBefore.has(idx)) {
          const len = colWidths.reduce((a, b) => a + b, 0) + 3 * (maxCols - 1);
          out.push('-'.repeat(Math.max(len, 14)));
        }
        const formatted = r.map((c, i) => (i === 0 ? c.padStart(colWidths[i]) : c.padEnd(colWidths[i])));
        out.push(formatted.join('   '));
      });

      return '\n\n```text\n' + out.join('\n') + '\n```\n\n';
    });
  }

    function highlightCodeSyntax(rawCode, lang) {
    if (!rawCode) return '';
    const tokenRegex = /(\/\/[^\n]*|\/\*[\s\S]*?\*\/|#[^\n]*)|("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`)|(@[A-Za-z_]\w*)|(\b0x[0-9a-fA-F]+\b|\b\d+(?:\.\d+)?(?:[eE][+-]?\d+)?[fFdDlL]?\b)|(\b(?:abstract|assert|boolean|break|byte|case|catch|char|class|const|continue|default|do|double|else|enum|extends|final|finally|float|for|goto|if|implements|import|instanceof|int|interface|long|native|new|package|private|protected|public|return|short|static|strictfp|super|switch|synchronized|this|throw|throws|transient|try|void|volatile|while|record|sealed|permits|yield|var|true|false|null|def|self|lambda|function|let|async|await|SELECT|FROM|WHERE|INSERT|INTO|UPDATE|DELETE|CREATE|TABLE|DROP|ALTER|PRIMARY|KEY|FOREIGN|JOIN|GROUP|BY|ORDER|HAVING|VALUES|select|from|where|insert|into|update|delete|create|table|drop|alter|primary|key|foreign|join|group|by|order|having|values)\b)|(\b[A-Z][a-zA-Z0-9_]*\b)|(\b[a-z_][a-zA-Z0-9_]*(?=\s*\())|([{}()\[\];,])/g;

    let lastIndex = 0;
    let result = '';
    let match;

    while ((match = tokenRegex.exec(rawCode)) !== null) {
      if (match.index > lastIndex) {
        result += escapeHtml(rawCode.slice(lastIndex, match.index));
      }
      const [full, comment, string, annotation, number, keyword, type, method, punct] = match;
      if (comment) {
        result += '<span class="token-comment">' + escapeHtml(comment) + '</span>';
      } else if (string) {
        result += '<span class="token-string">' + escapeHtml(string) + '</span>';
      } else if (annotation) {
        result += '<span class="token-annotation">' + escapeHtml(annotation) + '</span>';
      } else if (number) {
        result += '<span class="token-number">' + escapeHtml(number) + '</span>';
      } else if (keyword) {
        result += '<span class="token-keyword">' + escapeHtml(keyword) + '</span>';
      } else if (type) {
        result += '<span class="token-type">' + escapeHtml(type) + '</span>';
      } else if (method) {
        result += '<span class="token-method">' + escapeHtml(method) + '</span>';
      } else if (punct) {
        result += '<span class="token-punct">' + escapeHtml(punct) + '</span>';
      } else {
        result += escapeHtml(full);
      }
      lastIndex = tokenRegex.lastIndex;
    }

    if (lastIndex < rawCode.length) {
      result += escapeHtml(rawCode.slice(lastIndex));
    }
    return result;
  }

function formatGeminiResponse(rawText) {
    rawText = convertLatexArraysToHumanText(rawText);
    if (!rawText) return '';
    let text = rawText.trim();

    // 1. Math extraction & protection
    const mathTokens = [];

    // Block Math: $$ ... $$ or \[ ... \]
    text = text.replace(/\$\$([\s\S]+?)\$\$/g, (match, expr) => {
      const idx = mathTokens.length;
      mathTokens.push({ type: 'block', expr: expr.trim(), source: match });
      return `@@GEMINI_MATH_${idx}@@`;
    });
    text = text.replace(/\\\[([\s\S]+?)\\\]/g, (match, expr) => {
      const idx = mathTokens.length;
      mathTokens.push({ type: 'block', expr: expr.trim(), source: match });
      return `@@GEMINI_MATH_${idx}@@`;
    });

    // Inline Math: $ ... $ or \( ... \)
    text = text.replace(/(?<!\\)\$([^\$\n]+?)(?<!\\)\$/g, (match, expr) => {
      const idx = mathTokens.length;
      mathTokens.push({ type: 'inline', expr: expr.trim(), source: match });
      return `@@GEMINI_MATH_${idx}@@`;
    });
    text = text.replace(/\\\((.+?)\\\)/g, (match, expr) => {
      const idx = mathTokens.length;
      mathTokens.push({ type: 'inline', expr: expr.trim(), source: match });
      return `@@GEMINI_MATH_${idx}@@`;
    });

    // 2. Render Markdown
    let html = '';
    if (typeof window !== 'undefined' && window.marked && typeof window.marked.parse === 'function') {
      try {
        const renderer = new window.marked.Renderer();
        renderer.html = raw => escapeHtml(raw);
        renderer.image = (_href, _title, alt) => escapeHtml(alt || '');
        renderer.link = (href, _title, label) => {
          try {
            const url = new URL(href, location.href);
            if (['https:', 'http:'].includes(url.protocol)) {
              return `<a href="${escapeHtml(url.href)}" rel="noopener noreferrer">${label}</a>`;
            }
          } catch (_) {}
          return label;
        };
        html = window.marked.parse(text, { gfm: true, breaks: true, renderer });
      } catch (e) {
        html = customMarkdownFallback(text);
      }
    } else {
      html = customMarkdownFallback(text);
    }

    // Restore equations in text nodes only, preserving link attributes and markup.
    const tempDiv = document.createElement('div');
    tempDiv.innerHTML = html;
    if (mathTokens.length) {
      const walker = document.createTreeWalker(tempDiv, NodeFilter.SHOW_TEXT);
      const tokenNodes = [];
      while (walker.nextNode()) {
        if (walker.currentNode.nodeValue.includes('@@GEMINI_MATH_')) tokenNodes.push(walker.currentNode);
      }
      for (const node of tokenNodes) {
        const pieces = node.nodeValue.split(/(@@GEMINI_MATH_\d+@@)/);
        const content = document.createDocumentFragment();
        for (const piece of pieces) {
          const match = /^@@GEMINI_MATH_(\d+)@@$/.exec(piece);
          const token = match && mathTokens[Number(match[1])];
          if (token && !node.parentElement.closest('code, pre')) {
            const template = document.createElement('template');
            template.innerHTML = renderMathExpr(token.expr, token.type === 'block');
            content.appendChild(template.content);
          } else {
            content.append(token ? token.source : piece);
          }
        }
        node.replaceWith(content);
      }
    }

    tempDiv.querySelectorAll('pre').forEach(pre => {
      const code = pre.querySelector('code');
      const langClass = code ? Array.from(code.classList).find(c => c.startsWith('language-')) : null;
      const rawLang = langClass ? langClass.replace('language-', '').toLowerCase() : 'java';
      const displayLang = (langClass ? langClass.replace('language-', '') : 'JAVA').toUpperCase();

      if (code && !code.querySelector('.token-keyword, .token-string, .token-comment')) {
        const rawCode = code.textContent || code.innerText || '';
        code.innerHTML = highlightCodeSyntax(rawCode, rawLang);
      }

      if (pre.parentElement && pre.parentElement.classList.contains('gemini-code-block')) return;

      const wrapper = document.createElement('div');
      wrapper.className = 'gemini-code-block';
      wrapper.innerHTML = `
        <div class="gemini-code-header">
          <span class="code-lang"><i class="fa-solid fa-code"></i> ${escapeHtml(displayLang)}</span>
          <button type="button" class="gemini-copy-btn" onclick="copyGeminiCodeSnippet(this)">
            <i class="fa-regular fa-copy"></i> Copy
          </button>
        </div>
      `;
      pre.parentNode.insertBefore(wrapper, pre);
      wrapper.appendChild(pre);
    });

    // Wrap tables
    tempDiv.querySelectorAll('table').forEach(tbl => {
      if (!tbl.classList.contains('gemini-table')) {
        tbl.classList.add('gemini-table');
        const wrap = document.createElement('div');
        wrap.className = 'gemini-table-wrapper';
        tbl.parentNode.insertBefore(wrap, tbl);
        wrap.appendChild(tbl);
      }
    });

    // Add CSS classes for clean styling
    tempDiv.querySelectorAll('h1').forEach(h => h.classList.add('gemini-h1'));
    tempDiv.querySelectorAll('h2').forEach(h => h.classList.add('gemini-h1'));
    tempDiv.querySelectorAll('h3').forEach(h => h.classList.add('gemini-h2'));
    tempDiv.querySelectorAll('h4').forEach(h => h.classList.add('gemini-h3'));
    tempDiv.querySelectorAll('h5, h6').forEach(h => h.classList.add('gemini-h4'));
    tempDiv.querySelectorAll('hr').forEach(hr => hr.classList.add('gemini-divider'));
    tempDiv.querySelectorAll('ul').forEach(ul => ul.classList.add('gemini-list'));
    tempDiv.querySelectorAll('ol').forEach(ol => ol.classList.add('gemini-ordered-list'));
    tempDiv.querySelectorAll('li').forEach(li => li.classList.add('gemini-li'));
    tempDiv.querySelectorAll('blockquote').forEach(bq => bq.classList.add('gemini-blockquote'));
    tempDiv.querySelectorAll('code:not(pre code)').forEach(c => c.classList.add('gemini-inline-code'));

    return tempDiv.innerHTML;
  }

  function customMarkdownFallback(raw) {
    // Offline rendering uses escaped text and preserves code verbatim.
    const blocks = [];
    let text = escapeHtml(raw.replace(/```([a-z0-9_-]*)\n([\s\S]*?)```/gi, (_match, lang, code) => {
      const index = blocks.push(`<pre><code class="language-${lang || 'text'}">${escapeHtml(code)}</code></pre>`) - 1;
      return `@@CODE_BLOCK_${index}@@`;
    }));

    // Inline code
    text = text.replace(/`([^`\n]+)`/g, '<code class="gemini-inline-code">$1</code>');

    // Horizontal rule
    text = text.replace(/^---(\s*)$/gm, '<hr class="gemini-divider">');
    text = text.replace(/^\*\*\*(\s*)$/gm, '<hr class="gemini-divider">');

    // Headings
    text = text.replace(/^####\s+(.+)$/gm, '<h5 class="gemini-h4">$1</h5>');
    text = text.replace(/^###\s+(.+)$/gm, '<h4 class="gemini-h3">$1</h4>');
    text = text.replace(/^##\s+(.+)$/gm, '<h3 class="gemini-h2">$1</h3>');
    text = text.replace(/^#\s+(.+)$/gm, '<h2 class="gemini-h1">$1</h2>');

    // Bold & italic
    text = text.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    text = text.replace(/\*([^*\n]+)\*/g, '<em>$1</em>');

    // Lists
    text = text.replace(/^\s*[-*]\s+(.+)$/gm, '<li class="gemini-li">$1</li>');
    text = text.replace(/^\s*\d+\.\s+(.+)$/gm, '<li class="gemini-oli">$1</li>');

    // Line breaks
    text = text.replace(/\n\n/g, '<br><br>').replace(/\n/g, '<br>');

    return text.replace(/@@CODE_BLOCK_(\d+)@@/g, (token, index) => blocks[index] || token);
  }

  async function writeClipboardText(text) {
    if (navigator.clipboard?.writeText) return navigator.clipboard.writeText(text);
    if (!copyTextSynchronous(text)) throw new Error('Clipboard unavailable');
  }

  // Global helpers for copy buttons
  window.copyGeminiCodeSnippet = function(btn) {
    const codeBlock = btn.closest('.gemini-code-block');
    if (!codeBlock) return;
    const pre = codeBlock.querySelector('pre code') || codeBlock.querySelector('pre');
    if (!pre) return;
    const text = pre.innerText || pre.textContent;
    writeClipboardText(text).then(() => {
      const orig = btn.innerHTML;
      btn.innerHTML = '<i class="fa-solid fa-check"></i> Copied!';
      setTimeout(() => { btn.innerHTML = orig; }, 2000);
    }).catch(() => {
      showToast('Copy was blocked. Select the text and copy it manually.');
    });
  };

  window.copyOriginalUserQuestion = function(btn) {
    const query = btn.getAttribute('data-query');
    if (!query) return;
    writeClipboardText(query).then(() => {
      const orig = btn.innerHTML;
      btn.innerHTML = '<i class="fa-solid fa-check"></i> Question copied!';
      setTimeout(() => { btn.innerHTML = orig; }, 2000);
    }).catch(() => {
      showToast('Copy was blocked. Select the text and copy it manually.');
    });
  };

  window.copyGeminiAiAnswer = function(btn) {
    const card = btn.closest('.ai-msg');
    if (!card) return;
    const body = card.querySelector('.ai-msg-body');
    if (!body) return;
    const text = body.innerText || body.textContent;
    writeClipboardText(text).then(() => {
      const orig = btn.innerHTML;
      btn.innerHTML = '<i class="fa-solid fa-check"></i> <span>Copied!</span>';
      setTimeout(() => { btn.innerHTML = orig; }, 2000);
    }).catch(() => {
      showToast('Copy was blocked. Select the text and copy it manually.');
    });
  };

  window.openQuestionModal = openQuestionModal;
  window.openAskWithModal = openAskWithModal;
  window.openSolutionModal = openSolutionModal;

  function setupEventListeners() {
    // Header and mobile page navigation (use the app's own history)
    const handleAppBack = (e) => {
      e.stopPropagation();
      const exitModal = document.getElementById('practiceExitModal');
      const progressModal = document.getElementById('progressModal');
      const practiceModal = document.getElementById('practiceSelectorModal');
      const geminiModal = document.getElementById('geminiModal');
      const sessionScreen = document.getElementById('practiceSessionScreen');
      if (exitModal && exitModal.style.display !== 'none') { exitModal.style.display = 'none'; return; }
      if (progressModal && progressModal.style.display !== 'none') { progressModal.style.display = 'none'; return; }
      if (practiceModal && practiceModal.style.display !== 'none') { practiceModal.style.display = 'none'; return; }
      if (geminiModal && geminiModal.style.display !== 'none') { closeGeminiModal(); return; }
      if (sessionScreen && sessionScreen.style.display !== 'none') {
        if (window.PracticeRunner) window.PracticeRunner.requestExit();
        return;
      }
      // Never leave the site from the first app screen.
      if ((state.appHistoryIndex || 0) > 0) {
        window.history.back();
      }
    };
    const handleAppForward = (e) => {
      e.stopPropagation();
      window.history.forward();
    };
    ['headerNavBackBtn', 'mobileNavBackBtn'].forEach(id => {
      const btn = document.getElementById(id);
      if (btn) btn.addEventListener('click', handleAppBack);
    });
    ['headerNavForwardBtn', 'mobileNavForwardBtn'].forEach(id => {
      const btn = document.getElementById(id);
      if (btn) btn.addEventListener('click', handleAppForward);
    });
    syncHistoryUi();

    // Brand Link returns home (four-semester entrance)
    if (el.brandHomeLink) {
      el.brandHomeLink.addEventListener('click', () => showSemesterEntrance());
    }

    // Back to subjects list for the active semester
    if (el.backToSubjectsBtn) {
      el.backToSubjectsBtn.addEventListener('click', () => returnToSubjectsList());
    }

    // Two-Step Mode Choice Cards
    if (el.chooseNotesCard) {
      el.chooseNotesCard.addEventListener('click', () => showNotesView());
      el.chooseNotesCard.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          showNotesView();
        }
      });
    }

    // 5 Chapter Accordions Controls & Filters
    if (el.toggleAllChaptersBtn) {
      el.toggleAllChaptersBtn.addEventListener('click', toggleAllChapters);
    }

    // Search input with debounce
    if (el.pyqSearchInput) {
      let searchTimeout = null;
      el.pyqSearchInput.addEventListener('input', () => {
        const val = el.pyqSearchInput.value.trim();
        state.pyqSearchQuery = val;
        if (el.clearPyqSearchBtn) {
          el.clearPyqSearchBtn.style.display = val ? 'block' : 'none';
        }
        if (searchTimeout) clearTimeout(searchTimeout);
        searchTimeout = setTimeout(() => {
          renderPyqsDivision();
        }, 180);
      });
    }

    if (el.clearPyqSearchBtn) {
      el.clearPyqSearchBtn.addEventListener('click', () => {
        if (el.pyqSearchInput) {
          el.pyqSearchInput.value = '';
          state.pyqSearchQuery = '';
          el.clearPyqSearchBtn.style.display = 'none';
          renderPyqsDivision();
        }
      });
    }

    // Filters dropdown (year checkboxes, Part radio, repeated-only)
    if (el.pyqFilterToggle) {
      el.pyqFilterToggle.addEventListener('click', (e) => {
        e.stopPropagation();
        toggleFilterPanel();
      });
    }

    if (el.pyqFilterPanel) {
      el.pyqFilterPanel.addEventListener('change', updateApplyFilterCount);
      el.pyqFilterPanel.addEventListener('input', updateApplyFilterCount);
    }

    if (el.applyFiltersBtn) {
      el.applyFiltersBtn.addEventListener('click', applyFiltersFromPanel);
    }

    if (el.resetFiltersBtn) {
      el.resetFiltersBtn.addEventListener('click', resetFilters);
    }

    // Close the panel on outside click / Escape
    document.addEventListener('click', (e) => {
      if (!el.pyqFilterPanel || el.pyqFilterPanel.hidden) return;
      if (el.pyqFilterPanel.contains(e.target) || (el.pyqFilterToggle && el.pyqFilterToggle.contains(e.target))) return;
      closeFilterPanel();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && el.pyqFilterPanel && !el.pyqFilterPanel.hidden) {
        closeFilterPanel();
        if (el.pyqFilterToggle) el.pyqFilterToggle.focus();
      }
    });

    if (el.choosePyqsCard) {
      el.choosePyqsCard.addEventListener('click', () => showPyqsView());
      el.choosePyqsCard.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          showPyqsView();
        }
      });
    }

    // Mode Switcher Bar Tabs
    if (el.tabSwitchToNotes) {
      el.tabSwitchToNotes.addEventListener('click', () => showNotesView());
    }
    if (el.tabSwitchToPyqs) {
      el.tabSwitchToPyqs.addEventListener('click', () => showPyqsView());
    }
    if (el.switchModeToSelectorBtn) {
      el.switchModeToSelectorBtn.addEventListener('click', () => showModeSelector());
    }

    // Notes Chapter Dropdown
    if (el.notesChapterSelect) {
      el.notesChapterSelect.addEventListener('change', (e) => {
        state.notesChapterFilter = e.target.value;
        renderNotesDivision();
      });
    }

    // Notes Reader: delegate "Read" clicks from the notes list
    if (el.notesListContainer) {
      el.notesListContainer.addEventListener('click', (e) => {
        const btn = e.target.closest('.note-read-btn');
        if (!btn) return;
        const noteId = btn.getAttribute('data-note-id');
        if (noteId) openNotesReader(noteId);
      });
    }
    if (el.closeNotesReaderBtn) {
      el.closeNotesReaderBtn.addEventListener('click', closeNotesReader);
    }
    if (el.notesReaderModal) {
      el.notesReaderModal.addEventListener('click', (e) => {
        if (e.target === el.notesReaderModal) closeNotesReader();
      });
    }
    if (el.notesReaderSearch) {
      el.notesReaderSearch.addEventListener('input', (e) => {
        const value = e.target.value;
        clearTimeout(notesReaderState.searchTimer);
        notesReaderState.searchTimer = setTimeout(() => runNotesSearch(value), 160);
      });
    }
    if (el.notesReaderBody) {
      el.notesReaderBody.addEventListener('click', (e) => {
        const btn = e.target.closest('#notesReaderShowOcrBtn');
        if (!btn) return;
        const pages = document.getElementById('notesReaderPages');
        if (!pages) return;
        const willShow = pages.hidden;
        pages.hidden = !willShow;
        btn.textContent = willShow ? 'Hide approximate OCR text' : 'Show approximate OCR text';
        if (willShow) pages.scrollIntoView({ block: 'start', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
      });
    }
    if (el.notesReaderTopBtn) {
      el.notesReaderTopBtn.addEventListener('click', () => {
        if (el.notesReaderBody) {
          el.notesReaderBody.scrollTo({ top: 0, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
        }
      });
    }
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && el.notesReaderModal && el.notesReaderModal.style.display !== 'none') {
        closeNotesReader();
      }
    });



    // Question Modal Close
    if (el.closeQuestionModalBtn) {
      el.closeQuestionModalBtn.addEventListener('click', closeQuestionModal);
    }
    if (el.questionModal) {
      el.questionModal.addEventListener('click', (e) => {
        if (e.target === el.questionModal) closeQuestionModal();
      });
    }
    
    const askModal = document.getElementById('askWithModal');
    document.getElementById('closeAskWithModalBtn')?.addEventListener('click', () => askModal.close());
    askModal.addEventListener('close', unlockModalScroll);
    askModal.addEventListener('click', event => { if (event.target === askModal) askModal.close(); });

    // Solution modal wiring
    const closeSolBtn = document.getElementById('closeSolutionModalBtn');
    if (closeSolBtn) closeSolBtn.addEventListener('click', closeSolutionModal);
    const solCloseFlat = document.getElementById('solCloseBtn');
    if (solCloseFlat) solCloseFlat.addEventListener('click', closeSolutionModal);

    // Detail modal solution & ask buttons
    const modalViewSolutionBtn = document.getElementById('modalViewSolutionBtn');
    if (modalViewSolutionBtn) {
      modalViewSolutionBtn.addEventListener('click', () => {
        if (state.currentQuestion) openSolutionModal(state.currentQuestion);
      });
    }

    if (el.modalSolveAiBtn) {
      el.modalSolveAiBtn.addEventListener('click', () => {
        if (state.currentQuestion) {
          closeQuestionModal();
          openAskWithModal(state.currentQuestion);
        }
      });
    }

    // Contribute Buttons (in both Notes and subtle PYQ divisions)
    document.querySelectorAll('.btn-contribute, .btn-contribute-subtle').forEach(btn => {
      btn.addEventListener('click', () => {
        const type = btn.getAttribute('data-contrib-type') || 'Notes';
        promptContribute(type);
      });
    });

    // Warning Modal buttons
    if (el.closeWarningModalBtn) {
      el.closeWarningModalBtn.addEventListener('click', () => {
        el.contribWarningModal.style.display = 'none';
      });
    }
    if (el.cancelContribBtn) {
      el.cancelContribBtn.addEventListener('click', () => {
        el.contribWarningModal.style.display = 'none';
      });
    }
    if (el.agreeContribBtn) {
      el.agreeContribBtn.addEventListener('click', proceedToUploadForm);
    }

    // Upload Modal buttons
    if (el.closeUploadModalBtn) {
      el.closeUploadModalBtn.addEventListener('click', () => {
        el.contribUploadModal.style.display = 'none';
      });
    }
    if (el.cancelUploadBtn) {
      el.cancelUploadBtn.addEventListener('click', () => {
        el.contribUploadModal.style.display = 'none';
      });
    }

    // File Dropzone / Picker
    if (el.filePickerBox && el.contribFilesInput) {
      el.filePickerBox.addEventListener('click', () => {
        el.contribFilesInput.click();
      });
      el.contribFilesInput.addEventListener('change', (e) => {
        if (e.target.files && e.target.files.length > 0) {
          handleFilesChosen(e.target.files);
        }
      });
    }

    // Upload Form Submit
    if (el.contribUploadForm) {
      el.contribUploadForm.addEventListener('submit', submitContribution);
    }

    if (el.copyContribMessageBtn) {
      el.copyContribMessageBtn.addEventListener('click', copyContributionMessage);
    }
    if (el.contribDoneBtn) {
      el.contribDoneBtn.addEventListener('click', () => {
        el.contribUploadModal.style.display = 'none';
        if (el.contribUploadForm) el.contribUploadForm.hidden = false;
        if (el.contribHandoffPanel) el.contribHandoffPanel.hidden = true;
      });
    }

    // Floating AI Assistant Button & Modal
    if (el.floatingGeminiBtn) {
      el.floatingGeminiBtn.addEventListener('click', openGeminiModal);
    }
    if (el.closeGeminiModalBtn) {
      el.closeGeminiModalBtn.addEventListener('click', closeGeminiModal);
    }
    if (el.geminiModal) {
      el.geminiModal.addEventListener('click', (e) => {
        if (e.target === el.geminiModal) closeGeminiModal();
      });
    }

    // Gemini Chat Sidebar Controls
    if (el.newChatBtn) {
      el.newChatBtn.addEventListener('click', createNewGeminiChat);
    }
    if (el.clearAllHistoryBtn) {
      el.clearAllHistoryBtn.addEventListener('click', clearAllGeminiChats);
    }
    if (el.toggleGeminiSidebarBtn) {
      el.toggleGeminiSidebarBtn.addEventListener('click', toggleGeminiSidebar);
    }
    if (el.closeGeminiSidebarBtn) {
      el.closeGeminiSidebarBtn.addEventListener('click', closeGeminiSidebar);
    }
    if (el.toggleSuggestionsBtn) {
      el.toggleSuggestionsBtn.addEventListener('click', toggleSuggestions);
    }

    // Dismiss sidebar when tapping outside on mobile
    document.addEventListener('click', (e) => {
      if (el.geminiSidebar && el.geminiSidebar.classList.contains('open')) {
        if (!el.geminiSidebar.contains(e.target) && el.toggleGeminiSidebarBtn && !el.toggleGeminiSidebarBtn.contains(e.target)) {
          closeGeminiSidebar();
        }
      }
    });

    if (el.geminiQueryForm) {
      el.geminiQueryForm.addEventListener('submit', (e) => {
        e.preventDefault();
        handleGeminiQuery(el.geminiQueryInput.value);
      });
    }
    if (el.geminiQueryInput && el.geminiQueryInput.tagName === 'TEXTAREA') {
      el.geminiQueryInput.addEventListener('input', resizeGeminiComposer);
      el.geminiQueryInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
          e.preventDefault();
          if (el.geminiQueryForm) {
            el.geminiQueryForm.requestSubmit ? el.geminiQueryForm.requestSubmit() : handleGeminiQuery(el.geminiQueryInput.value);
          }
        }
      });
    }

    // Gemini Prompt Cards are bound dynamically inside renderGeminiSuggestions()

    window.addEventListener('resize', () => {
      updateTopDriveBtnLabel();
      handleTourReposition();
    });

    // Tour Navigation Controls
    if (el.tourNextBtn) el.tourNextBtn.addEventListener('click', nextTourStep);
    if (el.tourPrevBtn) el.tourPrevBtn.addEventListener('click', prevTourStep);
    if (el.tourSkipBtn) el.tourSkipBtn.addEventListener('click', endTour);
    if (el.tourOverlay) {
      el.tourOverlay.addEventListener('click', (e) => {
        if (e.target === el.tourOverlay) endTour();
      });
    }

    // Global ESC key to close open modals & active tour
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (state.tourActive) {
          endTour();
          return;
        }
        if (document.getElementById('askWithModal').open) return;
        if (el.geminiSidebar && el.geminiSidebar.classList.contains('open')) {
          closeGeminiSidebar();
          return;
        }
        if (el.questionModal && el.questionModal.style.display === 'flex') closeQuestionModal();
        if (el.contribWarningModal && el.contribWarningModal.style.display === 'flex') el.contribWarningModal.style.display = 'none';
        if (el.contribUploadModal && el.contribUploadModal.style.display === 'flex') el.contribUploadModal.style.display = 'none';
        if (el.geminiModal && el.geminiModal.style.display === 'flex') closeGeminiModal();
      }
    });
  }

  // -------------------------------------------------------------
  // Helpers
  // -------------------------------------------------------------
  function showToast(message, options) {
    if (!el.toastContainer) return null;
    const opts = options || {};
    const duration = Number(opts.duration) > 0 ? Number(opts.duration) : 3500;
    const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const toast = document.createElement('div');
    toast.className = 'toast-msg' + (opts.actionLabel ? ' toast-has-action' : '');
    toast.setAttribute('role', 'status');
    toast.setAttribute('aria-live', 'polite');
    toast.style.setProperty('--toast-duration', duration + 'ms');
    toast.innerHTML = `<i class="fa-solid fa-circle-info" aria-hidden="true"></i> <span class="toast-text">${escapeHtml(message)}</span>`;
    if (!reducedMotion) {
      const drain = document.createElement('span');
      drain.className = 'toast-progress';
      drain.setAttribute('aria-hidden', 'true');
      if (Number(opts.drainOffset) > 0) {
        drain.style.animationDelay = `-${Number(opts.drainOffset)}ms`;
      }
      toast.appendChild(drain);
    }

    let closed = false;
    let timerId = null;
    function closeToast(immediate) {
      if (closed) return;
      closed = true;
      if (timerId) {
        clearTimeout(timerId);
        timerId = null;
      }
      toast.classList.add('toast-leaving');
      setTimeout(() => toast.remove(), immediate || reducedMotion ? 0 : 250);
    }

    if (opts.actionLabel) {
      const action = document.createElement('button');
      action.type = 'button';
      action.className = 'toast-action';
      action.textContent = opts.actionLabel;
      action.addEventListener('click', () => {
        if (typeof opts.onAction === 'function') opts.onAction();
        closeToast();
      });
      toast.appendChild(action);
    }

    el.toastContainer.appendChild(toast);
    if (!opts.managed) {
      timerId = setTimeout(() => closeToast(), duration);
    }
    return { close: closeToast, element: toast };
  }
  window.showToast = showToast;

  function escapeHtml(str) {
    if (!str) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  // -------------------------------------------------------------
  // Interactive Onboarding Spotlight Tour (Steps 1–6)
  // -------------------------------------------------------------
  const TOUR_STORAGE_KEY = 'mgit_tour_seen_v3';

  function safeStorageGet(store, key) {
    try { return store.getItem(key); } catch (_) { return null; }
  }

  function safeStorageSet(store, key, val) {
    try { store.setItem(key, val); } catch (_) {}
  }

  function isAnyBlockingModalOpen() {
    const modalIds = [
      'geminiModal', 'questionModal', 'solutionModal', 'notesReaderModal',
      'contribWarningModal', 'contribUploadModal', 'practiceSelectorModal',
      'practiceExitModal', 'progressModal', 'a2hsModal'
    ];
    if (modalIds.some(id => {
      const node = document.getElementById(id);
      return node && node.style.display !== 'none' && node.style.display !== '';
    })) return true;
    const askModal = document.getElementById('askWithModal');
    if (askModal && askModal.open) return true;
    const celeb = document.getElementById('dec2Celebration');
    if (celeb && celeb.open) return true;
    const sessionScreen = document.getElementById('practiceSessionScreen');
    if (sessionScreen && sessionScreen.style.display !== 'none' && sessionScreen.style.display !== '') return true;
    return false;
  }

  const TOUR_STEPS = [
    {
      targetKey: 'topDriveBtn',
      badge: 'Step 1 of 6',
      title: 'Google Drive Folder',
      desc: 'Tap here anytime to open the Google Drive folder. It automatically updates to match your active semester, subject, Notes, or PYQs.',
      isLast: false,
      scrollAction: () => window.scrollTo({ top: 0, behavior: 'auto' })
    },
    {
      targetKey: 'primarySemesterGrid',
      badge: 'Step 2 of 6',
      title: 'Choose Your Semester',
      desc: 'Pick Semester 1, Semester 2, or Semester 3 to browse subjects, notes, and past papers. Semester 3 also includes Mid-1, Mid-2, and Semester End study tools.',
      isLast: false,
      scrollAction: () => {
        const target = el.primarySemesterGrid;
        if (!target) return;
        target.scrollIntoView({ behavior: 'auto', block: 'center' });
      }
    },
    {
      targetKey: 'upcomingSemesterGrid',
      badge: 'Step 3 of 6',
      title: 'Upcoming Semester',
      desc: 'Semester 4 is clickable too — explore its subjects and open verified Drive folders anytime.',
      isLast: false,
      scrollAction: () => {
        const target = el.upcomingSemesterGrid;
        if (!target) return;
        target.scrollIntoView({ behavior: 'auto', block: 'center' });
      }
    },
    {
      targetKey: 'mobileHeaderHistory',
      badge: 'Step 4 of 6',
      title: 'Back, Breadcrumbs & Forward',
      desc: 'Use these arrows or breadcrumb links to move smoothly between Home, semesters, subjects, Notes, and PYQs.',
      isLast: false,
      scrollAction: () => window.scrollTo({ top: 0, behavior: 'auto' })
    },
    {
      targetKey: 'headerActions',
      badge: 'Step 5 of 6',
      title: 'Theme & App Install',
      desc: 'Switch between light and dark mode with the moon button, or tap Add to Home Screen to install MGIT PYQ Hub as an app.',
      isLast: false,
      scrollAction: () => window.scrollTo({ top: 0, behavior: 'auto' })
    },
    {
      targetKey: 'floatingGeminiBtn',
      badge: 'Step 6 of 6',
      title: 'AI Study Assistant',
      desc: 'Tap AI Help anytime to ask doubts across Semesters 1–4, attach a question-paper photo, or get step-by-step exam answers.',
      isLast: true,
      scrollAction: null
    }
  ];

  function maybeStartOnboardingTour() {
    if (safeStorageGet(localStorage, TOUR_STORAGE_KEY) || safeStorageGet(sessionStorage, TOUR_STORAGE_KEY)) return;
    if (state.currentView !== 'home' || state.activeSemester || state.currentSubject) return;
    if (state.tourActive || document.body.classList.contains('tour-active')) return;
    if (isAnyBlockingModalOpen()) return;
    startOnboardingTour();
  }

  let tourPreviousFocus = null;

  function setTourBackgroundInert(isInert) {
    const targets = [
      document.querySelector('.site-header'),
      document.getElementById('studyResources'),
      document.getElementById('floatingGeminiBtn')
    ];
    targets.forEach(node => {
      if (!node) return;
      if (isInert) node.setAttribute('inert', '');
      else node.removeAttribute('inert');
    });
  }

  function handleTourFocusTrap(e) {
    if (!state.tourActive || e.key !== 'Tab' || !el.tourTooltip) return;
    const focusables = Array.from(el.tourTooltip.querySelectorAll('button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])'))
      .filter(node => node.offsetParent !== null);
    if (!focusables.length) {
      e.preventDefault();
      el.tourTooltip.focus();
      return;
    }
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (!el.tourTooltip.contains(document.activeElement)) {
      e.preventDefault();
      (e.shiftKey ? last : first).focus();
      return;
    }
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  }

  function startOnboardingTour() {
    if (!el.tourOverlay || !el.tourSpotlight || !el.tourTooltip) return;
    tourPreviousFocus = document.activeElement;
    state.tourActive = true;
    state.currentTourStep = 0;
    document.body.classList.add('tour-active');
    setTourBackgroundInert(true);
    el.tourOverlay.style.display = 'block';
    el.tourSpotlight.style.display = 'block';
    el.tourTooltip.style.display = 'block';
    window.addEventListener('scroll', handleTourReposition, { passive: true });
    document.addEventListener('keydown', handleTourFocusTrap, true);
    renderTourStep(0);
    if (el.tourNextBtn && typeof el.tourNextBtn.focus === 'function') {
      el.tourNextBtn.focus();
    } else {
      el.tourTooltip.focus();
    }
  }
  window.startOnboardingTour = startOnboardingTour;

  function renderTourStep(stepIdx) {
    if (stepIdx < 0 || stepIdx >= TOUR_STEPS.length) {
      endTour();
      return;
    }

    state.currentTourStep = stepIdx;
    const step = TOUR_STEPS[stepIdx];
    const targetEl = el[step.targetKey];

    if (step.scrollAction) {
      step.scrollAction();
    }

    if (el.tourStepBadge) el.tourStepBadge.textContent = step.badge;
    if (el.tourTitle) el.tourTitle.textContent = step.title;
    if (el.tourDesc) el.tourDesc.textContent = step.desc;
    if (el.tourTooltip) {
      el.tourTooltip.classList.toggle('tour-step-ai', step.targetKey === 'floatingGeminiBtn');
    }

    if (el.tourPrevBtn) {
      el.tourPrevBtn.disabled = (stepIdx === 0);
    }

    if (el.tourNextBtn) {
      el.tourNextBtn.innerHTML = step.isLast
        ? '<span>Finish</span> <i class="fa-solid fa-check" aria-hidden="true"></i>'
        : '<span>Next</span> <i class="fa-solid fa-chevron-right" aria-hidden="true"></i>';
    }

    updateTourSpotlightAndTooltip(targetEl);
    state.tourTimers.forEach(clearTimeout);
    state.tourTimers = [
      setTimeout(() => updateTourSpotlightAndTooltip(targetEl), 120),
      setTimeout(() => updateTourSpotlightAndTooltip(targetEl), 350)
    ];
  }

  function updateTourSpotlightAndTooltip(targetEl) {
    if (!state.tourActive) return;
    if (!targetEl || !el.tourSpotlight || !el.tourTooltip) return;

    const rect = targetEl.getBoundingClientRect();
    if (!rect || (rect.width === 0 && rect.height === 0)) return;

    const isGridStep = targetEl === el.primarySemesterGrid || targetEl === el.upcomingSemesterGrid;
    const pad = isGridStep ? 10 : 6;
    const r = isGridStep ? 18 : (targetEl === el.floatingGeminiBtn ? 26 : (targetEl === el.topDriveBtn ? 18 : 14));

    el.tourSpotlight.style.display = 'block';
    el.tourSpotlight.style.top = `${Math.round(rect.top - pad)}px`;
    el.tourSpotlight.style.left = `${Math.round(rect.left - pad)}px`;
    el.tourSpotlight.style.width = `${Math.round(rect.width + pad * 2)}px`;
    el.tourSpotlight.style.height = `${Math.round(rect.height + pad * 2)}px`;
    el.tourSpotlight.style.borderRadius = `${r}px`;

    const tooltipWidth = Math.min(340, window.innerWidth - 32);
    const actualTooltipHeight = el.tourTooltip.offsetHeight || 240;
    const margin = 16;

    let top;
    let left;

    if (targetEl === el.floatingGeminiBtn) {
      if (window.innerWidth > 640) {
        left = rect.left - tooltipWidth - 20;
        top = Math.max(16, Math.min(window.innerHeight - actualTooltipHeight - 16, rect.bottom - actualTooltipHeight));
      } else {
        top = rect.top - actualTooltipHeight - 24;
        left = Math.max(16, (window.innerWidth - tooltipWidth) / 2);
      }
    } else if (targetEl === el.topDriveBtn || targetEl === el.headerActions || targetEl === el.mobileHeaderHistory) {
      top = rect.bottom + margin;
      left = targetEl === el.mobileHeaderHistory
        ? (window.innerWidth - tooltipWidth) / 2
        : rect.right - tooltipWidth;
    } else if (isGridStep) {
      const aboveTop = rect.top - actualTooltipHeight - 18;
      const belowTop = rect.bottom + 18;
      if (belowTop + actualTooltipHeight <= window.innerHeight - 16) {
        top = belowTop;
      } else if (aboveTop >= 16) {
        top = aboveTop;
      } else {
        top = window.innerHeight - actualTooltipHeight - 16;
      }
      left = (window.innerWidth - tooltipWidth) / 2;
    } else {
      top = Math.max(80, rect.top + 20);
      left = (window.innerWidth - tooltipWidth) / 2;
    }

    const maxLeft = window.innerWidth - tooltipWidth - 16;
    if (left > maxLeft) left = maxLeft;
    if (left < 16) left = 16;

    const maxTop = window.innerHeight - actualTooltipHeight - 16;
    if (top > maxTop) top = maxTop;
    if (top < 16) top = 16;

    el.tourTooltip.style.top = `${Math.round(top)}px`;
    el.tourTooltip.style.left = `${Math.round(left)}px`;
  }

  function handleTourReposition() {
    if (!state.tourActive || !el.tourTooltip || el.tourTooltip.style.display === 'none') return;
    const step = TOUR_STEPS[state.currentTourStep];
    if (step && el[step.targetKey]) {
      updateTourSpotlightAndTooltip(el[step.targetKey]);
    }
  }

  function nextTourStep() {
    if (state.currentTourStep >= TOUR_STEPS.length - 1) {
      endTour();
    } else {
      renderTourStep(state.currentTourStep + 1);
    }
  }

  function prevTourStep() {
    if (state.currentTourStep > 0) {
      renderTourStep(state.currentTourStep - 1);
    }
  }

  function endTour() {
    state.tourActive = false;
    state.tourTimers.forEach(clearTimeout);
    state.tourTimers = [];
    document.body.classList.remove('tour-active');
    setTourBackgroundInert(false);
    if (el.tourOverlay) el.tourOverlay.style.display = 'none';
    if (el.tourSpotlight) el.tourSpotlight.style.display = 'none';
    if (el.tourTooltip) el.tourTooltip.style.display = 'none';
    window.removeEventListener('scroll', handleTourReposition);
    document.removeEventListener('keydown', handleTourFocusTrap, true);
    safeStorageSet(localStorage, TOUR_STORAGE_KEY, 'true');
    safeStorageSet(sessionStorage, TOUR_STORAGE_KEY, 'true');
    const restoreTarget = (tourPreviousFocus && document.body.contains(tourPreviousFocus) && tourPreviousFocus !== document.body)
      ? tourPreviousFocus
      : (el.brandHomeBtn || el.topDriveBtn);
    tourPreviousFocus = null;
    if (restoreTarget && typeof restoreTarget.focus === 'function') {
      try { restoreTarget.focus(); } catch (_) {}
    }
  }

  // -------------------------------------------------------------
  // Website Rating Popup (Opens Tally Rating Modal After 1 Minute)
  // -------------------------------------------------------------
  function initRatingPopup() {
    const TALLY_FORM_ID = '8N1QaP';
    const TALLY_EMBED_JS = 'https://tally.so/widgets/embed.js';
    const TALLY_DIRECT_URL = 'https://tally.so/r/8N1QaP';
    const RATING_THRESHOLD_MS = 60000; // 1 minute after opening the site (active visible time)
    const DISMISS_KEY = 'mgit_rating_dismissed';
    const RATED_KEY = 'mgit_site_rated';

    let activeTimeMs = 0;
    let lastActiveTime = null;
    let timerInterval = null;
    let isShowing = false;
    let tallyLoadPromise = null;
    let submittedHandled = false;

    function ensureTallyWidgetScript() {
      if (window.Tally && typeof window.Tally.openPopup === 'function') {
        return Promise.resolve(true);
      }
      if (tallyLoadPromise) return tallyLoadPromise;

      tallyLoadPromise = new Promise((resolve) => {
        const existing = document.querySelector(`script[src="${TALLY_EMBED_JS}"]`);
        const timeoutId = setTimeout(() => {
          resolve(Boolean(window.Tally && typeof window.Tally.openPopup === 'function'));
        }, 3500);

        if (existing) {
          existing.addEventListener('load', () => {
            clearTimeout(timeoutId);
            resolve(Boolean(window.Tally && typeof window.Tally.openPopup === 'function'));
          }, { once: true });
          existing.addEventListener('error', () => {
            clearTimeout(timeoutId);
            resolve(false);
          }, { once: true });
          return;
        }

        const script = document.createElement('script');
        script.src = TALLY_EMBED_JS;
        script.async = true;
        script.onload = () => {
          clearTimeout(timeoutId);
          resolve(Boolean(window.Tally && typeof window.Tally.openPopup === 'function'));
        };
        script.onerror = () => {
          clearTimeout(timeoutId);
          resolve(false);
        };
        document.head.appendChild(script);
      });

      return tallyLoadPromise;
    }

    function stopTimer() {
      if (timerInterval) {
        clearInterval(timerInterval);
        timerInterval = null;
      }
    }

    function closeFallbackTallyModal(markDismissed) {
      const modal = document.getElementById('tallyFallbackModal');
      if (modal) modal.remove();
      if (markDismissed) {
        isShowing = false;
        safeStorageSet(sessionStorage, DISMISS_KEY, '1');
      }
    }

    function handleModalClosedWithoutSubmit() {
      isShowing = false;
      if (!submittedHandled) {
        safeStorageSet(sessionStorage, DISMISS_KEY, '1');
      }
    }

    function recordRated() {
      if (submittedHandled) return;
      submittedHandled = true;
      isShowing = false;
      safeStorageSet(localStorage, RATED_KEY, '1');
      safeStorageSet(sessionStorage, DISMISS_KEY, '1');
      stopTimer();
      closeFallbackTallyModal(false);
      showToast('Thanks for rating MGIT PYQ Hub! ⭐');
    }

    window.addEventListener('message', (event) => {
      if (event.origin !== 'https://tally.so') return;
      let payload = event.data;
      if (typeof payload === 'string') {
        try {
          payload = JSON.parse(payload);
        } catch (err) {
          return;
        }
      }
      if (!payload || !payload.event) return;
      if (payload.event === 'Tally.FormSubmit') {
        recordRated();
      } else if (payload.event === 'Tally.PopupClosed') {
        handleModalClosedWithoutSubmit();
      }
    });

    function openFallbackTallyModal() {
      closeFallbackTallyModal(false);
      const semesterParam = encodeURIComponent(state.currentSemester || 'home');
      const embedUrl = `https://tally.so/embed/${TALLY_FORM_ID}?alignLeft=1&hideTitle=1&transparentBackground=1&dynamicHeight=1&semester=${semesterParam}`;

      const backdrop = document.createElement('div');
      backdrop.id = 'tallyFallbackModal';
      backdrop.className = 'modal-backdrop';
      backdrop.style.display = 'flex';
      backdrop.style.zIndex = '100020';
      backdrop.setAttribute('role', 'dialog');
      backdrop.setAttribute('aria-modal', 'true');
      backdrop.setAttribute('aria-label', 'Rate MGIT PYQ Hub');
      backdrop.innerHTML = `
        <div class="modal-dialog tally-fallback-dialog">
          <div class="modal-header">
            <h4 class="modal-dialog-title">
              <i class="fa-solid fa-star" style="color: #6366f1; margin-right: 6px;" aria-hidden="true"></i> Rate MGIT PYQ Hub
            </h4>
            <div style="display:flex; align-items:center; gap:10px;">
              <a href="${TALLY_DIRECT_URL}" target="_blank" rel="noopener noreferrer" style="font-size:12px; font-weight:600; color:#6366f1; text-decoration:none;">Open tab <i class="fa-solid fa-arrow-up-right-from-square" aria-hidden="true"></i></a>
              <button type="button" class="modal-close-btn" id="closeTallyFallbackBtn" aria-label="Close rating form">&times;</button>
            </div>
          </div>
          <div class="modal-body tally-fallback-body">
            <iframe class="tally-fallback-iframe" src="${embedUrl}" title="Rate MGIT PYQ Hub" loading="eager"></iframe>
          </div>
        </div>
      `;
      document.body.appendChild(backdrop);

      const closeBtn = backdrop.querySelector('#closeTallyFallbackBtn');
      if (closeBtn) closeBtn.addEventListener('click', () => closeFallbackTallyModal(true));
      backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop) closeFallbackTallyModal(true);
      });
    }

    async function launchTallyPopup() {
      submittedHandled = false;
      const semester = String(state.currentSemester || 'home');
      const ready = await ensureTallyWidgetScript();

      if (ready && window.Tally && typeof window.Tally.openPopup === 'function') {
        try {
          window.Tally.openPopup(TALLY_FORM_ID, {
            layout: 'modal',
            width: 480,
            hideTitle: true,
            autoClose: 1600,
            hiddenFields: { semester },
            onSubmit: recordRated,
            onClose: handleModalClosedWithoutSubmit
          });
          return;
        } catch (err) {
          // Fall through cleanly to embedded modal fallback below.
        }
      }

      openFallbackTallyModal();
    }

    function openTallyRatingModal(forceOpen) {
      if (document.querySelector('.tally-popup') || document.getElementById('tallyFallbackModal')) return;
      if (!forceOpen) {
        if (isShowing || safeStorageGet(localStorage, RATED_KEY) === '1' || safeStorageGet(sessionStorage, DISMISS_KEY) === '1') return;
        // Never interrupt the onboarding tour, an open modal, AI chat, or practice session.
        if (state.tourActive || document.body.classList.contains('tour-active') || isAnyBlockingModalOpen()) {
          return; // The 1-second interval will retry as soon as the screen is free.
        }
      }
      isShowing = true;
      stopTimer();
      launchTallyPopup();
    }

    // Hook up footer "Rate now" button to open the same in-site Tally rating modal
    const footerRateBtn = document.getElementById('footerRateBtn');
    if (footerRateBtn) {
      footerRateBtn.addEventListener('click', (e) => {
        e.preventDefault();
        openTallyRatingModal(true);
      });
    }

    if (safeStorageGet(localStorage, RATED_KEY) === '1' || safeStorageGet(sessionStorage, DISMISS_KEY) === '1') {
      return;
    }

    function updateActiveTime() {
      if (document.hidden) {
        lastActiveTime = null;
        return;
      }
      const now = Date.now();
      if (!lastActiveTime) {
        lastActiveTime = now;
        return;
      }
      const delta = now - lastActiveTime;
      lastActiveTime = now;
      if (delta > 0 && delta <= 5000) {
        activeTimeMs += delta;
      }
      if (activeTimeMs >= 45000 && !tallyLoadPromise) {
        ensureTallyWidgetScript();
      }
      if (activeTimeMs >= RATING_THRESHOLD_MS) {
        openTallyRatingModal(false);
      }
    }

    lastActiveTime = document.hidden ? null : Date.now();
    document.addEventListener('visibilitychange', () => {
      lastActiveTime = document.hidden ? null : Date.now();
    });
    timerInterval = setInterval(updateActiveTime, 1000);
  }

  // -------------------------------------------------------------
  // Run on DOM ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})();
