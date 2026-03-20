// ═══════════════════════════════════════════════════════
//  SHARED DATA STORE  —  shared between index & admin
//  All reads/writes go through these helpers ONLY
// ═══════════════════════════════════════════════════════

const KEYS = {
    students: 'med64_students',
    subjects: 'med64_subjects',
    theme:    'med64_theme'
};

// ── Default subjects ─────────────────────────────────
const DEFAULT_SUBJECTS = [
    { code:'CVS',  full:112 },
    { code:'RRS',  full:180 },
    { code:'GIT',  full:135 },
    { code:'IPC2', full:37  },
    { code:'SMU',  full:135 },
    { code:'HEM',  full:60  },
    { code:'HIC',  full:135 },
    { code:'IPC3', full:37  }
];

// ── Default students ──────────────────────────────────
const DEFAULT_STUDENTS = [
    { seatNumber:'12345', name:'Ahmed Ali',
      scores:{CVS:98,RRS:155,GIT:115,IPC2:32,SMU:110,HEM:47,HIC:112,IPC3:30}, feesPaid:true },
    { seatNumber:'67890', name:'Fatima Khan',
      scores:{CVS:108,RRS:172,GIT:130,IPC2:36,SMU:130,HEM:58,HIC:130,IPC3:36}, feesPaid:true },
    { seatNumber:'11111', name:'Mohammed Hassan',
      scores:{CVS:78,RRS:124,GIT:90,IPC2:24,SMU:88,HEM:35,HIC:88,IPC3:22}, feesPaid:true },
    { seatNumber:'22222', name:'Aisha Rahman',
      scores:{CVS:102,RRS:162,GIT:122,IPC2:33,SMU:120,HEM:53,HIC:118,IPC3:33}, feesPaid:true },
    { seatNumber:'33333', name:'Omar Siddiqui',
      scores:{CVS:62,RRS:98,GIT:70,IPC2:19,SMU:70,HEM:30,HIC:68,IPC3:19}, feesPaid:true },
    // مثال: غير دافع رسوم
    { seatNumber:'99999', name:'يوسف محمد أحمد',
      scores:{CVS:85,RRS:140,GIT:110,IPC2:30,SMU:108,HEM:44,HIC:105,IPC3:28}, feesPaid:false }
];

// ── Getters / Setters ─────────────────────────────────
function getSubjects() {
    const s = localStorage.getItem(KEYS.subjects);
    return s ? JSON.parse(s) : DEFAULT_SUBJECTS;
}

function saveSubjects(arr) {
    localStorage.setItem(KEYS.subjects, JSON.stringify(arr));
}

function getStudents() {
    const s = localStorage.getItem(KEYS.students);
    return s ? JSON.parse(s) : JSON.parse(JSON.stringify(DEFAULT_STUDENTS));
}

function saveStudents(arr) {
    localStorage.setItem(KEYS.students, JSON.stringify(arr));
}

// ── Calculations ──────────────────────────────────────
function getTotalFull(subjects) {
    return subjects.reduce((acc, s) => acc + s.full, 0);
}

function getStudentTotal(scores, subjects) {
    return subjects.reduce((acc, s) => acc + (scores[s.code] || 0), 0);
}

function getStudentPct(scores, subjects) {
    const total = getStudentTotal(scores, subjects);
    const full  = getTotalFull(subjects);
    return full > 0 ? Math.round((total / full) * 100 * 10) / 10 : 0;
}

// Auto-calculate ranks sorted by total descending
function recalcRanks(students, subjects) {
    const sorted = [...students].sort((a, b) =>
        getStudentTotal(b.scores, subjects) - getStudentTotal(a.scores, subjects)
    );
    sorted.forEach((s, i) => { s.rank = i + 1; });
    // Apply ranks back to original array
    students.forEach(s => {
        const found = sorted.find(x => x.seatNumber === s.seatNumber);
        if (found) s.rank = found.rank;
    });
    return students;
}

function getGrade(pct) {
    if (pct >= 85) return { letter:'A', label:'ممتاز' };
    if (pct >= 75) return { letter:'B', label:'جيد جداً' };
    if (pct >= 65) return { letter:'C', label:'جيد' };
    if (pct >= 50) return { letter:'D', label:'مقبول' };
    return { letter:'F', label:'راسب' };
}

// ── Theme ─────────────────────────────────────────────
function applyTheme(mode) {
    const btn = document.getElementById('themeToggle');
    if (mode === 'light') {
        document.body.classList.add('light');
        if (btn) { btn.textContent = '☀️'; btn.title = 'الوضع النهاري'; }
    } else {
        document.body.classList.remove('light');
        if (btn) { btn.textContent = '🌙'; btn.title = 'الوضع الليلي'; }
    }
    localStorage.setItem(KEYS.theme, mode);
}

function toggleTheme() {
    applyTheme(document.body.classList.contains('light') ? 'dark' : 'light');
}

// Seed defaults to localStorage on first run (so both pages share same data)
(function seedDefaults() {
    if (!localStorage.getItem(KEYS.subjects))
        saveSubjects(DEFAULT_SUBJECTS);
    if (!localStorage.getItem(KEYS.students)) {
        const students = recalcRanks(
            JSON.parse(JSON.stringify(DEFAULT_STUDENTS)),
            DEFAULT_SUBJECTS
        );
        saveStudents(students);
    }
    // Apply saved theme immediately
    applyTheme(localStorage.getItem(KEYS.theme) || 'dark');
})();
