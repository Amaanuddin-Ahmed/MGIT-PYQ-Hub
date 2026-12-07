(function () {
  'use strict';

  var DRIVE_HUB_ROOT_URL = 'https://drive.google.com/drive/folders/1ACP5xm7NUdgXR7Go0sUV_5lULXVKGzrF?usp=sharing';

  var SEMESTERS_CATALOG = [
    {
      id: 1,
      slug: 'sem-1',
      title: 'Semester 1',
      shortTitle: 'Sem 1',
      roman: 'I',
      homeGroup: 'primary',
      homeOrder: 1,
      icon: 'fa-solid fa-seedling',
      subtitle: '5 subjects · Drive folders ready',
      folderUrl: 'https://drive.google.com/drive/folders/11_vmk8TTRl-_cQZLKqR3XPtV0e674KbF',
      hasExamSelector: false,
      subjects: [
        {
          id: 's1-matrices',
          key: 's1-matrices',
          semesterId: 1,
          title: 'Matrices and Calculus',
          shortName: 'Matrices and Calculus',
          driveFolderName: 'Matrices and Calculus',
          icon: 'fa-solid fa-square-root-variable',
          accentColor: '#2563eb',
          bgColor: '#eff6ff',
          driveUrl: 'https://drive.google.com/drive/folders/1aYr9o4gAQqJ_SshE2MLyQQebhIHEj4jA',
          notesUrl: 'https://drive.google.com/drive/folders/10MxUyh-ten3EZk3GLgoZDy3Kmg7cNGU1',
          pyqsUrl: 'https://drive.google.com/drive/folders/1jOZvS94xQz8314_dr7HfyPbrZm0x-44d',
          notesActionUrl: 'https://drive.google.com/drive/folders/10MxUyh-ten3EZk3GLgoZDy3Kmg7cNGU1',
          pyqsActionUrl: 'https://drive.google.com/drive/folders/1jOZvS94xQz8314_dr7HfyPbrZm0x-44d',
          indexedNotes: 0,
          indexedPyqs: 0,
          notes: [],
          questions: []
        },
        {
          id: 's1-chemistry',
          key: 's1-chemistry',
          semesterId: 1,
          title: 'Engineering Chemistry',
          shortName: 'Engineering Chemistry',
          driveFolderName: 'Engineering Chemistry',
          icon: 'fa-solid fa-flask',
          accentColor: '#059669',
          bgColor: '#ecfdf5',
          driveUrl: 'https://drive.google.com/drive/folders/1JRFIEewTDOdtcXM7QZc-mvK-GCG-W1gM',
          notesUrl: 'https://drive.google.com/drive/folders/1boDk6AJOWmwxdzA_9R7-wB-VelDaIqFx',
          pyqsUrl: 'https://drive.google.com/drive/folders/1NEKsnx9Z2I7cbvnTkRmlAzOLLAES8Tae',
          notesActionUrl: 'https://drive.google.com/drive/folders/1boDk6AJOWmwxdzA_9R7-wB-VelDaIqFx',
          pyqsActionUrl: 'https://drive.google.com/drive/folders/1NEKsnx9Z2I7cbvnTkRmlAzOLLAES8Tae',
          indexedNotes: 9,
          indexedPyqs: 214,
          notes: [],
          questions: []
        },
        {
          id: 's1-electrical',
          key: 's1-electrical',
          semesterId: 1,
          title: 'Basic Electrical Engineering',
          shortName: 'Basic Electrical Engineering',
          driveFolderName: 'Basic Electrical Engineering',
          icon: 'fa-solid fa-bolt',
          accentColor: '#d97706',
          bgColor: '#fffbeb',
          driveUrl: 'https://drive.google.com/drive/folders/1cysjUEi81LJaUaC9QCYdMMSUqSHaFxPQ',
          notesUrl: 'https://drive.google.com/drive/folders/1carFdwtf2sM8mWZK7ATPfQQc3YaFT1s8',
          pyqsUrl: 'https://drive.google.com/drive/folders/19PxhnAD6HQI_2EPsPXFQr2pmZmNeCvI-',
          notesActionUrl: 'https://drive.google.com/drive/folders/1carFdwtf2sM8mWZK7ATPfQQc3YaFT1s8',
          pyqsActionUrl: 'https://drive.google.com/drive/folders/19PxhnAD6HQI_2EPsPXFQr2pmZmNeCvI-',
          indexedNotes: 0,
          indexedPyqs: 0,
          notes: [],
          questions: []
        },
        {
          id: 's1-electronics',
          key: 's1-electronics',
          semesterId: 1,
          title: 'Electronic Devices and Circuits',
          shortName: 'Electronic Devices and Circuits',
          driveFolderName: 'Electronic devices and Circuits',
          icon: 'fa-solid fa-microchip',
          accentColor: '#7c3aed',
          bgColor: '#f5f3ff',
          driveUrl: 'https://drive.google.com/drive/folders/1l_cFSsfvwhEtmBne427-fSDcpOQCQ8rN',
          notesUrl: 'https://drive.google.com/drive/folders/15k7osxmlsK60m_Krz48D4NN04gAHf0VX',
          pyqsUrl: 'https://drive.google.com/drive/folders/1P7lsriFs5WZohacW8SINJ3ZceLZJ6fqD',
          notesActionUrl: 'https://drive.google.com/drive/folders/15k7osxmlsK60m_Krz48D4NN04gAHf0VX',
          pyqsActionUrl: 'https://drive.google.com/drive/folders/1P7lsriFs5WZohacW8SINJ3ZceLZJ6fqD',
          indexedNotes: 5,
          indexedPyqs: 25,
          notes: [],
          questions: []
        },
        {
          id: 's1-pps',
          key: 's1-pps',
          semesterId: 1,
          title: 'Programming for Problem Solving (PPS)',
          shortName: 'PPS',
          driveFolderName: 'Programming for Problem Solving',
          icon: 'fa-solid fa-code',
          accentColor: '#0284c7',
          bgColor: '#f0f9ff',
          driveUrl: 'https://drive.google.com/drive/folders/1l1sUY5YX0IwU0IG-KIb82NJT8iQLswMU',
          notesUrl: 'https://drive.google.com/drive/folders/1gjWkFhu5p0Nfa1fc5UxTOKw9KoNAlcNx',
          pyqsUrl: 'https://drive.google.com/drive/folders/1Qak8v8-wRgIcsRXglZyzS4fOl_QNLqVR',
          notesActionUrl: 'https://drive.google.com/drive/folders/1gjWkFhu5p0Nfa1fc5UxTOKw9KoNAlcNx',
          pyqsActionUrl: 'https://drive.google.com/drive/folders/1Qak8v8-wRgIcsRXglZyzS4fOl_QNLqVR',
          indexedNotes: 18,
          indexedPyqs: 225,
          notes: [],
          questions: []
        }
      ]
    },
    {
      id: 3,
      slug: 'sem-3',
      title: 'Semester 3',
      shortTitle: 'Sem 3',
      roman: 'III',
      homeGroup: 'primary',
      homeOrder: 3,
      icon: 'fa-solid fa-graduation-cap',
      subtitle: '7 subjects · Mid-1, Mid-2 & Sem End',
      folderUrl: 'https://drive.google.com/drive/folders/1v_S2vjhz1mAkgfUk1WHkxIcyEMS_RlNr',
      hasExamSelector: true,
      subjects: [] // Populated dynamically via SUBJECTS_DATA adapter
    },
    {
      id: 2,
      slug: 'sem-2',
      title: 'Semester 2',
      shortTitle: 'Sem 2',
      roman: 'II',
      homeGroup: 'primary',
      homeOrder: 2,
      icon: 'fa-solid fa-compass-drafting',
      subtitle: '5 subjects · Drive folders ready',
      folderUrl: 'https://drive.google.com/drive/folders/1e3nXCGZOJCMnV3NWg8F0gD0UFpiae0lZ',
      hasExamSelector: false,
      subjects: [
        {
          id: 's2-ode-vc',
          key: 's2-ode-vc',
          semesterId: 2,
          title: 'Ordinary Differential Equations and Vector Calculus',
          shortName: 'Ordinary Differential Equations and Vector Calculus',
          driveFolderName: 'ODEVC',
          icon: 'fa-solid fa-infinity',
          accentColor: '#2563eb',
          bgColor: '#eff6ff',
          driveUrl: 'https://drive.google.com/drive/folders/1kRGJa8EkQvXvxpc6QV7QlHILqlRyp4i5',
          notesUrl: 'https://drive.google.com/drive/folders/1QWZdyAw1rwIHtOi7yo77L-yxqjlDhTYn',
          pyqsUrl: 'https://drive.google.com/drive/folders/13KmCZAxOrC5cg7SrQoK4TaN7iAV8c6xU',
          notesActionUrl: 'https://drive.google.com/drive/folders/1QWZdyAw1rwIHtOi7yo77L-yxqjlDhTYn',
          pyqsActionUrl: 'https://drive.google.com/drive/folders/13KmCZAxOrC5cg7SrQoK4TaN7iAV8c6xU',
          indexedNotes: 0,
          indexedPyqs: 0,
          notes: [],
          questions: []
        },
        {
          id: 's2-physics',
          key: 's2-physics',
          semesterId: 2,
          title: 'Advanced Engineering Physics',
          shortName: 'Advanced Engineering Physics',
          driveFolderName: 'Advanced Engineering Physics',
          icon: 'fa-solid fa-atom',
          accentColor: '#059669',
          bgColor: '#ecfdf5',
          driveUrl: 'https://drive.google.com/drive/folders/1so-gVA08tsVTzUvUJH9Aie47oi-9V3Y3',
          notesUrl: 'https://drive.google.com/drive/folders/1dBqc_yoD7wcrHiK0GLZ0r10_MOwISG_b',
          pyqsUrl: 'https://drive.google.com/drive/folders/1B6B0_yY0DN7JPMj9lMEXmMFaj1boKkED',
          notesActionUrl: 'https://drive.google.com/drive/folders/1dBqc_yoD7wcrHiK0GLZ0r10_MOwISG_b',
          pyqsActionUrl: 'https://drive.google.com/drive/folders/1B6B0_yY0DN7JPMj9lMEXmMFaj1boKkED',
          indexedNotes: 9,
          indexedPyqs: 0,
          notes: [],
          questions: []
        },
        {
          id: 's2-graphics',
          key: 's2-graphics',
          semesterId: 2,
          title: 'Engineering Graphics and Computer Aided Drafting',
          shortName: 'Engineering Graphics and Computer Aided Drafting',
          driveFolderName: 'EG-CAD',
          icon: 'fa-solid fa-ruler-combined',
          accentColor: '#d97706',
          bgColor: '#fffbeb',
          driveUrl: 'https://drive.google.com/drive/folders/1RneKBVk0nbOQQur5MyxUmwwN1LsmRxqA',
          notesUrl: 'https://drive.google.com/drive/folders/15e4f175zjIsz4yHdzWVe0Mk7hv_Vappl',
          pyqsUrl: 'https://drive.google.com/drive/folders/1rzfPHmylh6j4UaC44J9spkqWsEeLzsxX',
          notesActionUrl: 'https://drive.google.com/drive/folders/15e4f175zjIsz4yHdzWVe0Mk7hv_Vappl',
          pyqsActionUrl: 'https://drive.google.com/drive/folders/1rzfPHmylh6j4UaC44J9spkqWsEeLzsxX',
          indexedNotes: 1,
          indexedPyqs: 46,
          notes: [],
          questions: []
        },
        {
          id: 's2-english',
          key: 's2-english',
          semesterId: 2,
          title: 'English for Skill Enhancement',
          shortName: 'English for Skill Enhancement',
          driveFolderName: 'ELCS',
          icon: 'fa-solid fa-book-open-reader',
          accentColor: '#7c3aed',
          bgColor: '#f5f3ff',
          driveUrl: 'https://drive.google.com/drive/folders/1kgR99XpMXkQL31EyNjxEO6tXR_SzmV-k',
          notesUrl: 'https://drive.google.com/drive/folders/1Z8xERLff6DMAuyi-ma1kvIyUEwtdebxx',
          pyqsUrl: 'https://drive.google.com/drive/folders/1zw_emXnvPjvDndW4eUj55c1g1c-rOM1h',
          notesActionUrl: 'https://drive.google.com/drive/folders/1Z8xERLff6DMAuyi-ma1kvIyUEwtdebxx',
          pyqsActionUrl: 'https://drive.google.com/drive/folders/1zw_emXnvPjvDndW4eUj55c1g1c-rOM1h',
          indexedNotes: 0,
          indexedPyqs: 74,
          notes: [],
          questions: []
        },
        {
          id: 's2-data-structures',
          key: 's2-data-structures',
          semesterId: 2,
          title: 'Data Structures',
          shortName: 'Data Structures',
          driveFolderName: 'Data Structures',
          icon: 'fa-solid fa-diagram-project',
          accentColor: '#0284c7',
          bgColor: '#f0f9ff',
          driveUrl: 'https://drive.google.com/drive/folders/1UVOXrl9Bzg64C6u-pqFVqxJR43XQjHRs',
          notesUrl: 'https://drive.google.com/drive/folders/1HpMhcYkMdhNPpjjqC7f3CLO_rTMJePZH',
          pyqsUrl: 'https://drive.google.com/drive/folders/1-WY-QfMTQUp3QXxbaA-FMQGDE7eF2UcO',
          notesActionUrl: 'https://drive.google.com/drive/folders/1HpMhcYkMdhNPpjjqC7f3CLO_rTMJePZH',
          pyqsActionUrl: 'https://drive.google.com/drive/folders/1-WY-QfMTQUp3QXxbaA-FMQGDE7eF2UcO',
          indexedNotes: 0,
          indexedPyqs: 0,
          notes: [],
          questions: []
        }
      ]
    },
    {
      id: 4,
      slug: 'sem-4',
      title: 'Semester 4',
      shortTitle: 'Sem 4',
      roman: 'IV',
      homeGroup: 'upcoming',
      homeOrder: 4,
      icon: 'fa-solid fa-brain',
      subtitle: '5 subjects · Drive folders ready',
      folderUrl: 'https://drive.google.com/drive/folders/1F2NJHv9Wlxy1LidxsZrYf7gIQfwd3rYe',
      hasExamSelector: false,
      subjects: [
        {
          id: 's4-statistics',
          key: 's4-statistics',
          semesterId: 4,
          title: 'Computer oriented Statistical Methods',
          shortName: 'Computer oriented Statistical Methods',
          driveFolderName: 'COSM',
          icon: 'fa-solid fa-chart-column',
          accentColor: '#2563eb',
          bgColor: '#eff6ff',
          driveUrl: 'https://drive.google.com/drive/folders/1Ex4_6P9qhT4EMnfmtfqH4nDnkIOZzvgH',
          notesUrl: 'https://drive.google.com/drive/folders/13IBlUv8lnK59yuWNKvEYygAyAqgUCmAV',
          pyqsUrl: 'https://drive.google.com/drive/folders/1s2PYoaVzbD361RCi1J-Po6tVvXSKxAKa',
          notesActionUrl: 'https://drive.google.com/drive/folders/13IBlUv8lnK59yuWNKvEYygAyAqgUCmAV',
          pyqsActionUrl: 'https://drive.google.com/drive/folders/1s2PYoaVzbD361RCi1J-Po6tVvXSKxAKa',
          indexedNotes: 0,
          indexedPyqs: 0,
          notes: [],
          questions: []
        },
        {
          id: 's4-os',
          key: 's4-os',
          semesterId: 4,
          title: 'Operating Systems',
          shortName: 'Operating Systems',
          driveFolderName: 'Operating Systems',
          icon: 'fa-solid fa-gears',
          accentColor: '#059669',
          bgColor: '#ecfdf5',
          driveUrl: 'https://drive.google.com/drive/folders/1aPiNSEMCE0Ta7ZdvmGtpW3cWur05C38L',
          notesUrl: 'https://drive.google.com/drive/folders/1OvFFM1PQnW1PJNXC4lnS6QZIqm1YXtaC',
          pyqsUrl: 'https://drive.google.com/drive/folders/1q8SP6ZK-UQ3LNdezkjuFxCzJLWMT5Amz',
          notesActionUrl: 'https://drive.google.com/drive/folders/1OvFFM1PQnW1PJNXC4lnS6QZIqm1YXtaC',
          pyqsActionUrl: 'https://drive.google.com/drive/folders/1q8SP6ZK-UQ3LNdezkjuFxCzJLWMT5Amz',
          indexedNotes: 0,
          indexedPyqs: 0,
          notes: [],
          questions: []
        },
        {
          id: 's4-algorithms',
          key: 's4-algorithms',
          semesterId: 4,
          title: 'Algorithm Design and Analysis',
          shortName: 'Algorithm Design and Analysis',
          driveFolderName: 'Algorithm Design and Analysis',
          icon: 'fa-solid fa-sitemap',
          accentColor: '#d97706',
          bgColor: '#fffbeb',
          driveUrl: 'https://drive.google.com/drive/folders/18q64bacQNzNa5pO-0qrFfRfEkK2Y_qWl',
          notesUrl: 'https://drive.google.com/drive/folders/1o-QMb4AWWBHwfb8A-HZ7j13cmh7lY2d8',
          pyqsUrl: 'https://drive.google.com/drive/folders/1X5caFHaUaMjekQxvneCkSHiZueeJPaMq',
          notesActionUrl: 'https://drive.google.com/drive/folders/1o-QMb4AWWBHwfb8A-HZ7j13cmh7lY2d8',
          pyqsActionUrl: 'https://drive.google.com/drive/folders/1X5caFHaUaMjekQxvneCkSHiZueeJPaMq',
          indexedNotes: 0,
          indexedPyqs: 0,
          notes: [],
          questions: []
        },
        {
          id: 's4-networks',
          key: 's4-networks',
          semesterId: 4,
          title: 'Computer Networks',
          shortName: 'Computer Networks',
          driveFolderName: 'Computer Networks',
          icon: 'fa-solid fa-network-wired',
          accentColor: '#7c3aed',
          bgColor: '#f5f3ff',
          driveUrl: 'https://drive.google.com/drive/folders/1ouJuCSBhVv9oJcRa3yRb7sKGCW6Dn7eu',
          notesUrl: 'https://drive.google.com/drive/folders/1IhsJQMIYrej_k2CXbitRplpp_l_4Ucsr',
          pyqsUrl: 'https://drive.google.com/drive/folders/1b_E4-JGgmq6qQfKOu8BWjZe6Xt1RvzBf',
          notesActionUrl: 'https://drive.google.com/drive/folders/1IhsJQMIYrej_k2CXbitRplpp_l_4Ucsr',
          pyqsActionUrl: 'https://drive.google.com/drive/folders/1b_E4-JGgmq6qQfKOu8BWjZe6Xt1RvzBf',
          indexedNotes: 0,
          indexedPyqs: 0,
          notes: [],
          questions: []
        },
        {
          id: 's4-ml',
          key: 's4-ml',
          semesterId: 4,
          title: 'Machine Learning',
          shortName: 'Machine Learning',
          driveFolderName: 'Machine Learning',
          icon: 'fa-solid fa-robot',
          accentColor: '#be185d',
          bgColor: '#fdf2f8',
          driveUrl: 'https://drive.google.com/drive/folders/1zeVCvVFMkpwL2Q1kgtTKctzKCzwhsexB',
          notesUrl: 'https://drive.google.com/drive/folders/1d55oR2e2aGyFkH9WK7OjOZsu4b37fu9i',
          pyqsUrl: 'https://drive.google.com/drive/folders/1B_YfJHpIdNhf-PwkIOfQ9l2jvgEOdjkE',
          notesActionUrl: 'https://drive.google.com/drive/folders/1d55oR2e2aGyFkH9WK7OjOZsu4b37fu9i',
          pyqsActionUrl: 'https://drive.google.com/drive/folders/1B_YfJHpIdNhf-PwkIOfQ9l2jvgEOdjkE',
          indexedNotes: 0,
          indexedPyqs: 0,
          notes: [],
          questions: []
        }
      ]
    }
  ];

  function getSemesterEntry(semesterId) {
    var num = Number(semesterId);
    for (var i = 0; i < SEMESTERS_CATALOG.length; i++) {
      if (SEMESTERS_CATALOG[i].id === num) return SEMESTERS_CATALOG[i];
    }
    return null;
  }

  function getSemesterSubjects(semesterId) {
    var sem = getSemesterEntry(semesterId);
    if (!sem) return [];
    if (sem.id === 3 && typeof window !== 'undefined' && window.SUBJECTS_DATA) {
      return Object.keys(window.SUBJECTS_DATA).map(function (key) {
        var sub = window.SUBJECTS_DATA[key];
        // The original seven Semester 3 records carry no explicit semester ID and
        // resolve as Semester 3. First-year records carry an explicit semesterId
        // of 1 or 2 and must not leak into Semester 3.
        if (sub.semesterId && Number(sub.semesterId) !== 3) return null;
        return Object.assign({ semesterId: 3, hasExamSelector: true }, sub);
      }).filter(function (sub) { return sub !== null; });
    }
    return sem.subjects || [];
  }

  function findSemesterSubject(semesterId, subjectId) {
    var list = getSemesterSubjects(semesterId);
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === subjectId || list[i].key === subjectId) return list[i];
    }
    return null;
  }

  window.DRIVE_HUB_ROOT_URL = DRIVE_HUB_ROOT_URL;
  window.SEMESTERS_CATALOG = SEMESTERS_CATALOG;
  window.getSemesterEntry = getSemesterEntry;
  window.getSemesterSubjects = getSemesterSubjects;
  window.findSemesterSubject = findSemesterSubject;
})();
