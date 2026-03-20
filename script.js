// script.js — Result page logic (reads from shared store.js)

// ── DOM refs ──────────────────────────────────────────
const loginPage      = document.getElementById('loginPage');
const resultPage     = document.getElementById('resultPage');
const loginForm      = document.getElementById('loginForm');
const seatInput      = document.getElementById('seatNumber');
const errorMsg       = document.getElementById('errorMessage');
const loadingSpinner = document.getElementById('loadingSpinner');
const resultCard     = document.getElementById('resultCard');

// ── Init ──────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
    loadSearchHistory();
    seatInput.focus();
    resultCard.style.display = 'none';
});

// ── Search history ────────────────────────────────────
function saveSearchHistory(seat) {
    let h = JSON.parse(localStorage.getItem('searchHistory') || '[]');
    h = h.filter(x => x !== seat);
    h.unshift(seat);
    h = h.slice(0, 5);
    localStorage.setItem('searchHistory', JSON.stringify(h));
    loadSearchHistory();
}

function loadSearchHistory() {
    const h   = JSON.parse(localStorage.getItem('searchHistory') || '[]');
    const el  = document.getElementById('searchHistory');
    if (!el) return;
    el.innerHTML = h.length
        ? h.map(s => `<span class="search-item" onclick="quickSearch('${s}')">${s}</span>`).join('')
        : '<span style="color:#4a5568;font-size:.78rem">لا يوجد بحث سابق</span>';
}

function quickSearch(seat) {
    seatInput.value = seat;
    loginForm.dispatchEvent(new Event('submit'));
}

// ── Form submit ───────────────────────────────────────
loginForm.addEventListener('submit', function(e) {
    e.preventDefault();
    const seat = seatInput.value.trim();
    if (!seat) return;

    const btn = loginForm.querySelector('.submit-btn');
    btn.classList.add('btn-loading');
    errorMsg.classList.remove('show');

    setTimeout(() => {
        // Always read FRESH from localStorage (picks up admin changes)
        const students = getStudents();
        const student  = students.find(s => s.seatNumber === seat);

        if (student) {
            if (!student.feesPaid) {
                showFeesModal(student.name);
                btn.classList.remove('btn-loading');
                return;
            }
            saveSearchHistory(seat);
            showResult(student);
        } else {
            showError();
        }
        btn.classList.remove('btn-loading');
    }, 1200);
});

function showError() {
    errorMsg.classList.add('show');
    seatInput.style.borderColor = 'rgba(252,129,129,.6)';
    setTimeout(() => { seatInput.style.borderColor = ''; }, 3000);
}

// ── Show result ───────────────────────────────────────
function showResult(student) {
    loginPage.classList.remove('active');
    resultPage.classList.add('active');
    loadingSpinner.classList.add('show');
    resultCard.style.display = 'none';

    setTimeout(() => {
        const subjects = getSubjects();
        const total    = getStudentTotal(student.scores, subjects);
        const fullSum  = getTotalFull(subjects);
        const pct      = getStudentPct(student.scores, subjects);

        loadingSpinner.classList.remove('show');
        resultCard.style.display = 'block';

        document.getElementById('welcomeMessage').textContent = `أهلاً بك، ${student.name}!`;
        document.getElementById('studentName').textContent    = student.name;
        document.getElementById('studentSeat').textContent    = student.seatNumber;
        document.getElementById('percentage').textContent     = `${pct}%`;
        document.getElementById('totalScore').textContent     = `${total} / ${fullSum}`;
        document.getElementById('rank').textContent           = `#${student.rank}`;

        buildSubjectsTable(student.scores, subjects);
    }, 900);
}

function buildSubjectsTable(scores, subjects) {
    const tbody = document.getElementById('subjectsTable');
    tbody.innerHTML = '';
    subjects.forEach(sub => {
        const got  = scores[sub.code] || 0;
        const pct  = (got / sub.full) * 100;
        const g    = getGrade(pct);
        const tr   = document.createElement('tr');
        tr.innerHTML = `
            <td>${sub.code}</td>
            <td class="marks">${got} / ${sub.full}</td>
            <td><span class="grade ${g.letter}">${g.label}</span></td>`;
        tbody.appendChild(tr);
    });
}

// ── Back ──────────────────────────────────────────────
function goBack() {
    resultPage.classList.remove('active');
    loginPage.classList.add('active');
    resultCard.style.display = 'none';
    loadingSpinner.classList.remove('show');
    seatInput.value = '';
    errorMsg.classList.remove('show');
    seatInput.focus();
    loadSearchHistory();
}

// ── Fees blocked modal ────────────────────────────────
function showFeesModal(name) {
    document.getElementById('feesModal')?.remove();
    const modal = document.createElement('div');
    modal.id = 'feesModal';
    modal.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.75);backdrop-filter:blur(10px);display:flex;align-items:center;justify-content:center;z-index:9999;animation:fadeInM .3s ease';
    modal.innerHTML = `
        <style>@keyframes fadeInM{from{opacity:0;transform:scale(.9)}to{opacity:1;transform:scale(1)}}</style>
        <div style="background:var(--modal-bg,#1a1a2e);border:1px solid rgba(252,129,129,.25);border-radius:24px;padding:2.5rem;max-width:420px;width:90%;text-align:center;box-shadow:0 40px 80px rgba(0,0,0,.5)">
            <div style="width:76px;height:76px;border-radius:50%;background:linear-gradient(135deg,#ff6b6b,#c53030);display:flex;align-items:center;justify-content:center;font-size:32px;margin:0 auto 1.5rem">🚫</div>
            <h2 style="color:#fc8181;font-size:1.35rem;font-weight:800;margin-bottom:.5rem;font-family:Cairo,sans-serif">النتيجة محجوبة</h2>
            <p style="color:#a0aec0;font-weight:600;margin-bottom:.8rem;font-family:Cairo,sans-serif">عزيزي / ${name}</p>
            <p style="color:#718096;font-size:.9rem;line-height:1.9;margin-bottom:1.5rem;font-family:Cairo,sans-serif">
                لم يتم سداد الرسوم الدراسية المستحقة.<br>
                يرجى التوجه إلى إدارة الكلية لسداد الرسوم<br>وسيتم رفع الحجب فور التسديد.
            </p>
            <div style="background:rgba(252,129,129,.08);border:1px solid rgba(252,129,129,.2);border-radius:10px;padding:.9rem;margin-bottom:1.5rem">
                <p style="color:#fc8181;font-size:.82rem;font-weight:700;font-family:Cairo,sans-serif">📞 للتواصل: شئون الطلاب — كلية الطب جامعة أسيوط</p>
            </div>
            <button onclick="document.getElementById('feesModal').remove()"
                style="background:linear-gradient(135deg,#667eea,#764ba2);color:white;border:none;border-radius:12px;padding:.9rem 2.5rem;font-size:1rem;font-weight:700;font-family:Cairo,sans-serif;cursor:pointer;width:100%">
                حسناً، فهمت
            </button>
        </div>`;
    modal.addEventListener('click', e => { if (e.target === modal) modal.remove(); });
    document.body.appendChild(modal);
}

// ── Print ─────────────────────────────────────────────
function printResult() { window.print(); }

// ── PDF export ────────────────────────────────────────
function exportToPDF() {
    const name = document.getElementById('studentName').textContent;
    const seat = document.getElementById('studentSeat').textContent;
    const pct  = document.getElementById('percentage').textContent;
    const tot  = document.getElementById('totalScore').textContent;
    const rank = document.getElementById('rank').textContent;

    const rows = [...document.querySelectorAll('#subjectsTable tr')].map((row, i) => {
        const c = row.querySelectorAll('td');
        if (c.length < 3) return '';
        const bg = i % 2 === 0 ? '#f7f9ff' : '#fff';
        const gc = {'ممتاز':'#276749','جيد جداً':'#553c9a','جيد':'#b7791f','مقبول':'#c05621','راسب':'#c53030'};
        const gt = c[2].textContent.trim();
        return `<tr style="background:${bg}">
            <td style="padding:9px 14px;border-bottom:1px solid #e8ecff;font-size:13px">${c[0].textContent}</td>
            <td style="padding:9px 14px;border-bottom:1px solid #e8ecff;font-size:13px;font-weight:700;text-align:center">${c[1].textContent}</td>
            <td style="padding:9px 14px;border-bottom:1px solid #e8ecff;text-align:center;font-size:12px;font-weight:700;color:${gc[gt]||'#2d3748'}">${gt}</td>
        </tr>`;
    }).join('');

    const date = new Date().toLocaleDateString('ar-EG');
    const win  = window.open('', '_blank');
    if (!win) { alert('يرجى السماح بالنوافذ المنبثقة'); return; }
    win.document.write(`<!DOCTYPE html><html lang="ar" dir="rtl">
<head><meta charset="UTF-8"><title>نتيجة — ${name}</title>
<link href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700;900&display=swap" rel="stylesheet">
<style>
*{margin:0;padding:0;box-sizing:border-box}
body{font-family:'Cairo',sans-serif;background:#f0f2ff;padding:28px;direction:rtl}
.card{background:#fff;border-radius:16px;overflow:hidden;max-width:750px;margin:0 auto;box-shadow:0 4px 24px rgba(102,126,234,.15)}
.hdr{background:linear-gradient(135deg,#667eea,#764ba2);color:white;padding:22px 28px;text-align:center}
.hdr h1{font-size:20px;font-weight:900;margin-bottom:4px}
.hdr p{font-size:13px;opacity:.85}
.badge{background:rgba(255,255,255,.15);display:inline-block;padding:3px 14px;border-radius:20px;font-size:11px;font-weight:700;margin-top:8px;letter-spacing:1px}
.body{padding:22px 28px}
.grid{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:20px}
.box{background:#f5f7ff;border-right:4px solid #667eea;border-radius:10px;padding:10px 14px}
.box .lbl{font-size:11px;color:#718096;margin-bottom:3px}
.box .val{font-size:15px;font-weight:800;color:#1a1a2e}
.stats{display:flex;justify-content:space-around;background:#f5f7ff;border-radius:12px;padding:16px;margin-bottom:20px}
.si{text-align:center}
.si .sv{font-size:22px;font-weight:900;color:#667eea;line-height:1;margin-bottom:4px}
.si .sl{font-size:11px;color:#718096}
.sdiv{width:1px;background:#dde3ff}
table{width:100%;border-collapse:collapse;border-radius:10px;overflow:hidden}
thead tr{background:linear-gradient(135deg,#667eea,#764ba2)}
thead th{color:white;padding:10px 14px;font-size:13px;font-weight:700;text-align:right}
.ftr{text-align:center;font-size:11px;color:#a0aec0;padding:14px 28px;border-top:1px solid #e8ecff}
@media print{body{background:white;padding:0}.card{box-shadow:none;border-radius:0}@page{margin:.8cm}}
</style></head><body>
<div class="card">
  <div class="hdr">
    <h1>كلية الطب — جامعة أسيوط</h1>
    <p>نتيجة الفرقة الثالثة ٢٠٢٦ — MED 64</p>
    <div class="badge">🔒 نتيجة رسمية</div>
  </div>
  <div class="body">
    <div class="grid">
      <div class="box"><div class="lbl">اسم الطالب</div><div class="val">${name}</div></div>
      <div class="box"><div class="lbl">رقم الجلوس</div><div class="val">${seat}</div></div>
    </div>
    <div class="stats">
      <div class="si"><div class="sv">${pct}</div><div class="sl">النسبة الكلية</div></div>
      <div class="sdiv"></div>
      <div class="si"><div class="sv">${tot}</div><div class="sl">المجموع الإجمالي</div></div>
      <div class="sdiv"></div>
      <div class="si"><div class="sv">${rank}</div><div class="sl">الترتيب</div></div>
    </div>
    <table>
      <thead><tr><th>المادة</th><th style="text-align:center">الدرجة / الكاملة</th><th style="text-align:center">التقدير</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>
  </div>
  <div class="ftr">✓ نتيجة مولّدة إلكترونياً وتُعدّ رسمية &nbsp;|&nbsp; ${date}</div>
</div>
<script>window.onload=()=>window.print()<\/script>
</body></html>`);
    win.document.close();
}

// ── Keyboard shortcuts ────────────────────────────────
document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && resultPage.classList.contains('active')) goBack();
});

// ── Secret admin tap ──────────────────────────────────
let adminTaps = 0, adminTimer = null;
function handleAdminTap() {
    adminTaps++;
    clearTimeout(adminTimer);
    adminTimer = setTimeout(() => { adminTaps = 0; }, 2000);
    if (adminTaps >= 5) { adminTaps = 0; window.open('admin.html', '_blank'); }
}
