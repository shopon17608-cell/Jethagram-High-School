import { auth, db } from './firebase.js';
import {
  signInWithEmailAndPassword, onAuthStateChanged, signOut
} from 'https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js';
import {
  collection, addDoc, getDocs, getDoc, deleteDoc, doc, setDoc,
  updateDoc, serverTimestamp
} from 'https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js';

const $ = id => document.getElementById(id);
const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[ch]));

function msg(message) {
  const node = $('adminMessage');
  node.textContent = message;
  node.style.display = 'block';
  clearTimeout(msg.timer);
  msg.timer = setTimeout(() => node.style.display = 'none', 4500);
}

async function rows(collectionName) {
  const snapshot = await getDocs(collection(db, collectionName));
  return snapshot.docs.map(item => ({ id: item.id, ...item.data() }));
}

async function isAdmin(uid) {
  return (await getDoc(doc(db, 'admins', uid))).exists();
}

function printDocument(title, body) {
  const popup = window.open('', '_blank');
  if (!popup) {
    msg('প্রিন্ট উইন্ডো খোলা যায়নি। ব্রাউজারের Pop-up অনুমতি চালু করুন।');
    return null;
  }
  popup.document.open();
  popup.document.write(`<!doctype html><html lang="bn"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title><link href="https://fonts.googleapis.com/css2?family=Hind+Siliguri:wght@400;500;600;700&display=swap" rel="stylesheet"><style>
  *{box-sizing:border-box}body{font-family:'Hind Siliguri',sans-serif;color:#14243a;margin:0;background:#fff}.sheet{width:210mm;min-height:297mm;margin:0 auto;padding:15mm 16mm}.school{text-align:center;border-bottom:3px double #174b7a;padding-bottom:12px}.school h1{font-size:25px;margin:0;color:#123e67}.school p{margin:2px 0;font-size:13px}.doc-title{text-align:center;font-size:21px;margin:18px 0;color:#123e67}.meta{display:flex;justify-content:space-between;gap:10px;font-size:13px;margin-bottom:14px}.details{width:100%;border-collapse:collapse}.details th,.details td{border:1px solid #9eacba;padding:7px 9px;text-align:left;font-size:14px;vertical-align:top}.details th{width:34%;background:#f1f5f9}.note{font-size:12px;color:#536273;margin-top:12px}.signatures{display:flex;justify-content:space-between;margin-top:65px}.signatures div{width:38%;border-top:1px solid #334155;text-align:center;padding-top:7px;font-size:13px}.print-actions{text-align:center;margin:16px}.print-actions button{padding:9px 22px;border:0;border-radius:6px;background:#174b7a;color:white;font:600 15px 'Hind Siliguri';cursor:pointer}@media print{.print-actions{display:none}.sheet{margin:0;padding:12mm 14mm;min-height:0}@page{size:A4;margin:0}}
  </style></head><body>${body}<div class="print-actions"><button onclick="window.print()">প্রিন্ট করুন / PDF সংরক্ষণ</button></div></body></html>`);
  popup.document.close();
  return popup;
}

function admissionPrintHtml(id, data) {
  const fields = [
    ['শিক্ষার্থীর নাম (বাংলা)', data.nameBn], ['শিক্ষার্থীর নাম (ইংরেজি)', data.nameEn],
    ['জন্ম নিবন্ধন নম্বর', data.birthRegNo], ['জন্মতারিখ', data.birthDate],
    ['পিতার নাম', data.fatherName], ['পিতার NID নম্বর', data.fatherNid],
    ['মাতার নাম', data.motherName], ['মাতার NID নম্বর', data.motherNid],
    ['অভিভাবকের ফোন', data.phone], ['ভর্তির শ্রেণি', data.className],
    ['পূর্বের বিদ্যালয়', data.previousSchool], ['পূর্বের শ্রেণি', data.previousClass],
    ['পূর্বের রোল', data.previousRoll], ['পূর্বের ফলাফল', data.previousResult],
    ['ঠিকানা', data.address], ['আবেদনের অবস্থা', data.status || 'নতুন']
  ];
  const rowsHtml = fields.map(([label, value]) => `<tr><th>${esc(label)}</th><td>${esc(value || '—')}</td></tr>`).join('');
  return `<main class="sheet"><header class="school"><h1>জেঠাগ্রাম উচ্চ বিদ্যালয়</h1><p>Jethagram High School</p><p>জেঠাগ্রাম, নাসিরনগর, ব্রাহ্মণবাড়িয়া, বাংলাদেশ</p></header><h2 class="doc-title">ভর্তি আবেদনপত্র</h2><div class="meta"><span>আবেদন নম্বর: ${esc(id)}</span><span>প্রিন্টের তারিখ: ${new Date().toLocaleDateString('bn-BD')}</span></div><table class="details">${rowsHtml}</table><p class="note">শিক্ষার্থীর ছবি আপাতত পরে বিদ্যালয়ে জমা দিতে হবে। প্রদত্ত তথ্য যাচাই করে বিদ্যালয় কর্তৃপক্ষ আবেদন নিষ্পত্তি করবে।</p><div class="signatures"><div>অভিভাবকের স্বাক্ষর</div><div>বিদ্যালয় কর্তৃপক্ষের স্বাক্ষর</div></div></main>`;
}

async function printAdmission(id) {
  const popup = window.open('', '_blank');
  if (!popup) { msg('প্রিন্ট উইন্ডো খোলা যায়নি। Pop-up অনুমতি চালু করুন।'); return; }
  try {
    const snapshot = await getDoc(doc(db, 'admissions', id));
    if (!snapshot.exists()) { popup.close(); msg('আবেদনটি পাওয়া যায়নি।'); return; }
    popup.document.open();
    popup.document.write(`<!doctype html><html lang="bn"><head><meta charset="utf-8"><title>ভর্তি আবেদনপত্র</title><link href="https://fonts.googleapis.com/css2?family=Hind+Siliguri:wght@400;500;600;700&display=swap" rel="stylesheet"><style>*{box-sizing:border-box}body{font-family:'Hind Siliguri',sans-serif;color:#14243a;margin:0}.sheet{width:210mm;min-height:297mm;margin:auto;padding:15mm 16mm}.school{text-align:center;border-bottom:3px double #174b7a;padding-bottom:12px}.school h1{font-size:25px;margin:0;color:#123e67}.school p{margin:2px 0;font-size:13px}.doc-title{text-align:center;font-size:21px;margin:18px 0;color:#123e67}.meta{display:flex;justify-content:space-between;font-size:13px;margin-bottom:14px}.details{width:100%;border-collapse:collapse}.details th,.details td{border:1px solid #9eacba;padding:7px 9px;text-align:left;font-size:14px;vertical-align:top}.details th{width:34%;background:#f1f5f9}.note{font-size:12px;color:#536273;margin-top:12px}.signatures{display:flex;justify-content:space-between;margin-top:65px}.signatures div{width:38%;border-top:1px solid #334155;text-align:center;padding-top:7px;font-size:13px}.print-actions{text-align:center;margin:16px}.print-actions button{padding:9px 22px;border:0;border-radius:6px;background:#174b7a;color:white;font:600 15px 'Hind Siliguri';cursor:pointer}@media print{.print-actions{display:none}.sheet{margin:0;padding:12mm 14mm;min-height:0}@page{size:A4;margin:0}}</style></head><body>${admissionPrintHtml(id, snapshot.data())}<div class="print-actions"><button onclick="window.print()">প্রিন্ট করুন / PDF সংরক্ষণ</button></div></body></html>`);
    popup.document.close();
  } catch (error) { popup.close(); msg('আবেদনপত্র খোলা যায়নি: ' + error.message); }
}

onAuthStateChanged(auth, async user => {
  if (!user) {
    $('loginPanel').classList.remove('hidden');
    $('dashboard').classList.add('hidden');
    $('logoutBtn').classList.add('hidden');
    return;
  }
  try {
    if (!await isAdmin(user.uid)) {
      await signOut(auth);
      $('loginMessage').textContent = 'এই অ্যাকাউন্টটি অ্যাডমিন হিসেবে অনুমোদিত নয়।';
      return;
    }
    $('loginPanel').classList.add('hidden');
    $('dashboard').classList.remove('hidden');
    $('logoutBtn').classList.remove('hidden');
    $('adminWelcome').textContent = user.email || '';
    await refreshAll();
    await loadSettings();
  } catch (error) { msg('অ্যাডমিন ডেটা লোড হয়নি: ' + error.message); }
});

$('adminLoginForm').onsubmit = async event => {
  event.preventDefault();
  $('loginMessage').textContent = 'লগইন হচ্ছে…';
  try { await signInWithEmailAndPassword(auth, $('adminEmail').value.trim(), $('adminPassword').value); }
  catch (error) { $('loginMessage').textContent = 'লগইন হয়নি: ' + error.message; }
};
$('logoutBtn').onclick = () => signOut(auth);

$('adminNav').onclick = event => {
  const button = event.target.closest('[data-view]');
  if (!button) return;
  document.querySelectorAll('#adminNav button').forEach(item => item.classList.toggle('active', item === button));
  document.querySelectorAll('.admin-view').forEach(item => item.classList.remove('active'));
  $('view-' + button.dataset.view).classList.add('active');
};

const configs = {
  students: { title: x => `${x.name || ''} · ${x.studentId || ''}`, sub: x => `শ্রেণি ${x.className || '—'} · রোল ${x.roll || '—'} · UID ${x.uid || 'যুক্ত নয়'}` },
  teachers: { title: x => x.name || 'শিক্ষক', sub: x => `${x.designation || ''} · ${x.subject || ''} · ${x.phone || ''}` },
  notices: { title: x => x.title || 'নোটিশ', sub: x => `${x.date || ''} · ${x.published ? 'প্রকাশিত' : 'খসড়া'}` },
  classes: { title: x => x.name || 'শ্রেণি', sub: x => `${x.section || ''} · ${x.year || ''}` },
  admissions: { title: x => x.nameBn || x.nameEn || 'আবেদনকারী', sub: x => `${x.phone || ''} · ${x.className || ''} · ${x.status || 'নতুন'}` },
  results: { title: x => `${x.studentName || ''} · রোল ${x.roll || ''} · ${x.exam || ''}`, sub: x => `${x.className || ''} · ${x.subject || ''}: ${x.marks ?? ''}/${x.totalMarks ?? ''} · ${x.published ? 'প্রকাশিত' : 'অপ্রকাশিত'}` },
  routines: { title: x => `${x.className || ''} · ${x.subject || ''}`, sub: x => `${x.day || ''} · ${x.time || ''} · ${x.teacher || ''}` },
  attendance: { title: x => `${x.studentName || x.studentId || x.uid || ''} · ${x.date || ''}`, sub: x => `${x.status || ''}` }
};

async function render(collectionName) {
  const target = $('list-' + collectionName);
  if (!target) return;
  try {
    const data = await rows(collectionName);
    target.innerHTML = data.map(item => `<div class="admin-item"><div><b>${esc(configs[collectionName].title(item))}</b><small>${esc(configs[collectionName].sub(item))}</small>${collectionName === 'admissions' ? `<small>আবেদন নম্বর: ${esc(item.id)} · ${esc(item.email || '')}</small>` : ''}</div><div class="admin-actions">${collectionName === 'admissions' ? `<select data-admission-status="${esc(item.id)}"><option ${item.status === 'নতুন' ? 'selected' : ''}>নতুন</option><option ${item.status === 'যাচাই চলছে' ? 'selected' : ''}>যাচাই চলছে</option><option ${item.status === 'অনুমোদিত' ? 'selected' : ''}>অনুমোদিত</option><option ${item.status === 'বাতিল' ? 'selected' : ''}>বাতিল</option><option ${item.status === 'ভর্তি সম্পন্ন' ? 'selected' : ''}>ভর্তি সম্পন্ন</option></select><button class="edit-btn" data-print-admission="${esc(item.id)}">আবেদনপত্র প্রিন্ট</button>` : ''}<button class="edit-btn" data-edit="${collectionName}" data-id="${esc(item.id)}">সম্পাদনা</button><button class="danger-btn" data-delete="${collectionName}" data-id="${esc(item.id)}">মুছুন</button></div></div>`).join('') || '<p class="muted">কোনো তথ্য নেই।</p>';
  } catch (error) { target.textContent = 'তথ্য লোড হয়নি: ' + error.message; }
}

async function refreshCounts() {
  for (const collectionName of ['students', 'teachers', 'notices', 'admissions']) {
    try {
      const data = await rows(collectionName);
      $('count-' + collectionName).textContent = collectionName === 'notices' ? data.filter(x => x.published).length : data.length;
    } catch { $('count-' + collectionName).textContent = '—'; }
  }
}

async function refreshAll() {
  for (const collectionName of Object.keys(configs)) await render(collectionName);
  await refreshCounts();
}

function formObject(form) {
  const output = {};
  for (const [key, value] of new FormData(form).entries()) output[key] = value;
  for (const element of form.querySelectorAll('input[type="checkbox"]')) output[element.name] = element.checked;
  for (const element of form.querySelectorAll('input[type="number"]')) {
    if (output[element.name] !== undefined && output[element.name] !== '') output[element.name] = Number(output[element.name]);
  }
  return output;
}

document.querySelectorAll('.data-form').forEach(form => {
  form.addEventListener('submit', async event => {
    event.preventDefault();
    const collectionName = form.dataset.collection;
    const data = formObject(form);
    data.updatedAt = serverTimestamp();
    if (collectionName === 'students' || collectionName === 'attendance') data.uid = String(data.uid || '').trim();
    if (collectionName === 'students') data.createdAt = serverTimestamp();
    if (collectionName === 'results') {
      data.exam = String(data.exam || '').trim();
      data.className = String(data.className || '').trim();
      data.studentName = String(data.studentName || '').trim();
      data.roll = String(data.roll || '').trim();
      data.subject = String(data.subject || '').trim();
      data.published = data.published === true;
      if (!data.totalMarks || data.totalMarks <= 0 || data.marks < 0 || data.marks > data.totalMarks) {
        msg('প্রাপ্ত নম্বর ০ থেকে পূর্ণ নম্বরের মধ্যে হতে হবে।');
        return;
      }
    }
    try {
      await addDoc(collection(db, collectionName), data);
      form.reset();
      if (collectionName === 'results') form.querySelector('[name="published"]').checked = true;
      msg('তথ্য সফলভাবে সংরক্ষণ হয়েছে।');
      await render(collectionName);
      await refreshCounts();
    } catch (error) { msg('সংরক্ষণ হয়নি: ' + error.message); }
  });
});

document.body.addEventListener('change', async event => {
  const statusSelect = event.target.closest('[data-admission-status]');
  if (!statusSelect) return;
  try {
    await updateDoc(doc(db, 'admissions', statusSelect.dataset.admissionStatus), { status: statusSelect.value, updatedAt: serverTimestamp() });
    msg('আবেদনের অবস্থা আপডেট হয়েছে।');
  } catch (error) { msg('স্ট্যাটাস আপডেট হয়নি: ' + error.message); }
});

document.body.addEventListener('click', async event => {
  const printButton = event.target.closest('[data-print-admission]');
  const deleteButton = event.target.closest('[data-delete]');
  const editButton = event.target.closest('[data-edit]');
  if (printButton) { await printAdmission(printButton.dataset.printAdmission); return; }
  if (deleteButton) {
    if (!confirm('এই তথ্যটি স্থায়ীভাবে মুছবেন?')) return;
    try {
      await deleteDoc(doc(db, deleteButton.dataset.delete, deleteButton.dataset.id));
      msg('তথ্য মুছে ফেলা হয়েছে।');
      await render(deleteButton.dataset.delete);
      await refreshCounts();
    } catch (error) { msg('মুছতে সমস্যা: ' + error.message); }
    return;
  }
  if (editButton) {
    const collectionName = editButton.dataset.edit;
    const id = editButton.dataset.id;
    try {
      const reference = doc(db, collectionName, id);
      const snapshot = await getDoc(reference);
      if (!snapshot.exists()) return;
      const data = snapshot.data();
      for (const [key, value] of Object.entries(data)) {
        if (['createdAt', 'updatedAt'].includes(key) || (typeof value === 'object' && value !== null)) continue;
        const next = prompt(`${key} পরিবর্তন করুন`, String(value ?? ''));
        if (next !== null && next !== String(value ?? '')) {
          const updated = key === 'published' ? next === 'true' : ['marks', 'totalMarks'].includes(key) ? Number(next) : next;
          await updateDoc(reference, { [key]: updated, updatedAt: serverTimestamp() });
        }
      }
      msg('সম্পাদনা সংরক্ষিত হয়েছে।');
      await render(collectionName);
    } catch (error) { msg('সম্পাদনা হয়নি: ' + error.message); }
  }
});

const settingNames = ['schoolName', 'englishName', 'heroTitle', 'heroText', 'established', 'phone', 'email', 'address', 'aboutHeading', 'aboutText', 'heroImage', 'aboutImage', 'galleryImages'];
async function loadSettings() {
  try {
    const snapshot = await getDoc(doc(db, 'settings', 'site'));
    const data = snapshot.exists() ? snapshot.data() : {};
    for (const key of settingNames) {
      const element = $('settingsForm').elements[key];
      if (element) element.value = data[key] ?? '';
    }
  } catch (error) { msg('সেটিংস লোড হয়নি: ' + error.message); }
}

$('settingsForm').onsubmit = async event => {
  event.preventDefault();
  const data = formObject(event.target);
  data.updatedAt = serverTimestamp();
  data.updatedBy = auth.currentUser?.uid || '';
  try {
    await setDoc(doc(db, 'settings', 'site'), data, { merge: true });
    msg('ওয়েবসাইটের সেটিংস সংরক্ষণ হয়েছে।');
  } catch (error) { msg('সেটিংস সংরক্ষণ হয়নি: ' + error.message); }
};
