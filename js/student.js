
import { auth, db } from './firebase.js';
import {
  createUserWithEmailAndPassword, signInWithEmailAndPassword,
  onAuthStateChanged, signOut, updateProfile,
  EmailAuthProvider, reauthenticateWithCredential, deleteUser
} from 'https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js';
import {
  collection, getDocs, query, where, addDoc, serverTimestamp
} from 'https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js';

const $ = id => document.getElementById(id);
const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[ch]));

function friendlyError(error) {
  const messages = {
    'auth/email-already-in-use': 'এই ই-মেইল দিয়ে আগে থেকেই অ্যাকাউন্ট খোলা আছে। লগইন করুন।',
    'auth/invalid-email': 'সঠিক ই-মেইল ঠিকানা লিখুন।',
    'auth/weak-password': 'পাসওয়ার্ড অন্তত ৬ অক্ষরের হতে হবে।',
    'auth/user-not-found': 'এই ই-মেইলে কোনো অ্যাকাউন্ট পাওয়া যায়নি। আগে অ্যাকাউন্ট খুলুন।',
    'auth/wrong-password': 'পাসওয়ার্ড সঠিক নয়।',
    'auth/invalid-credential': 'ই-মেইল অথবা পাসওয়ার্ড সঠিক নয়।',
    'auth/too-many-requests': 'অনেকবার চেষ্টা করা হয়েছে। কিছুক্ষণ পরে আবার চেষ্টা করুন।',
    'auth/network-request-failed': 'ইন্টারনেট সংযোগ পরীক্ষা করে আবার চেষ্টা করুন।'
  };
  return messages[error?.code] || error?.message || 'কাজটি সম্পন্ন হয়নি। আবার চেষ্টা করুন।';
}

function showLogin() {
  $('studentLoginForm').classList.remove('hidden');
  $('studentRegisterForm').classList.add('hidden');
  $('authHeading').textContent = 'লগইন করুন';
  $('authSubheading').textContent = 'আপনার অ্যাকাউন্টে প্রবেশ করুন';
  $('authSwitchText').classList.remove('hidden');
  $('backToLoginText').classList.add('hidden');
  $('studentLoginMessage').textContent = '';
}

function showRegister() {
  $('studentLoginForm').classList.add('hidden');
  $('studentRegisterForm').classList.remove('hidden');
  $('authHeading').textContent = 'নতুন অ্যাকাউন্ট তৈরি';
  $('authSubheading').textContent = 'নাম, ই-মেইল ও পাসওয়ার্ড দিয়ে অ্যাকাউন্ট খুলুন';
  $('authSwitchText').classList.add('hidden');
  $('backToLoginText').classList.remove('hidden');
  $('studentLoginMessage').textContent = '';
}

$('showRegister').addEventListener('click', showRegister);
$('showLogin').addEventListener('click', showLogin);

$('studentLoginForm').addEventListener('submit', async event => {
  event.preventDefault();
  $('studentLoginMessage').textContent = 'লগইন হচ্ছে…';
  try {
    await signInWithEmailAndPassword(
      auth,
      $('studentEmail').value.trim(),
      $('studentPassword').value
    );
  } catch (error) {
    $('studentLoginMessage').textContent = 'লগইন হয়নি: ' + friendlyError(error);
  }
});

$('studentRegisterForm').addEventListener('submit', async event => {
  event.preventDefault();
  const name = $('registerName').value.trim();
  const email = $('registerEmail').value.trim();
  const password = $('registerPassword').value;

  if (password !== $('registerPasswordConfirm').value) {
    $('studentLoginMessage').textContent = 'দুইবার লেখা পাসওয়ার্ড এক নয়।';
    return;
  }

  $('studentLoginMessage').textContent = 'অ্যাকাউন্ট তৈরি হচ্ছে…';

  try {
    const credential = await createUserWithEmailAndPassword(auth, email, password);
    await updateProfile(credential.user, { displayName: name });
    $('studentLoginMessage').textContent = 'অ্যাকাউন্ট তৈরি হয়েছে। পোর্টালে প্রবেশ করা হচ্ছে…';
  } catch (error) {
    $('studentLoginMessage').textContent = 'অ্যাকাউন্ট তৈরি হয়নি: ' + friendlyError(error);
  }
});

$('studentLogout').addEventListener('click', () => signOut(auth));

$('deleteStudentAccount').addEventListener('click', async () => {
  const user = auth.currentUser;
  if (!user) return;

  if (!confirm('আপনি কি নিশ্চিতভাবে আপনার লগইন অ্যাকাউন্টটি ডিলিট করতে চান? বিদ্যালয়ে জমা থাকা আবেদন/শিক্ষা-রেকর্ড স্বয়ংক্রিয়ভাবে মুছবে না।')) return;

  const message = $('deleteAccountMessage');

  try {
    if (user.providerData.some(provider => provider.providerId === 'password')) {
      const password = prompt('নিরাপত্তার জন্য বর্তমান পাসওয়ার্ডটি আবার লিখুন:');
      if (password === null) return;

      await reauthenticateWithCredential(
        user,
        EmailAuthProvider.credential(user.email, password)
      );
    }

    message.textContent = 'অ্যাকাউন্ট ডিলিট হচ্ছে…';
    await deleteUser(user);
    message.textContent = 'অ্যাকাউন্ট ডিলিট হয়েছে।';

  } catch (error) {
    message.textContent = error?.code === 'auth/requires-recent-login'
      ? 'নিরাপত্তার জন্য আবার লগইন করে অ্যাকাউন্ট ডিলিট করুন।'
      : 'অ্যাকাউন্ট ডিলিট হয়নি: ' + friendlyError(error);
  }
});

function applicationPrintHtml(id, data) {
  const fields = [
    ['শিক্ষার্থীর নাম (বাংলা)', data.nameBn],
    ['শিক্ষার্থীর নাম (ইংরেজি)', data.nameEn],
    ['জন্ম নিবন্ধন নম্বর', data.birthRegNo],
    ['জন্মতারিখ', data.birthDate],
    ['পিতার নাম', data.fatherName],
    ['পিতার NID নম্বর', data.fatherNid],
    ['মাতার নাম', data.motherName],
    ['মাতার NID নম্বর', data.motherNid],
    ['অভিভাবকের ফোন', data.phone],
    ['ভর্তির শ্রেণি', data.className],
    ['পূর্বের বিদ্যালয়', data.previousSchool],
    ['পূর্বের শ্রেণি', data.previousClass],
    ['পূর্বের রোল', data.previousRoll],
    ['পূর্বের ফলাফল', data.previousResult],
    ['বর্তমান ও স্থায়ী ঠিকানা', data.address],
    ['আবেদনের অবস্থা', data.status || 'নতুন']
  ];

  const rows = fields.map(([label, value]) =>
    `<tr><th>${esc(label)}</th><td>${esc(value || '—')}</td></tr>`
  ).join('');

  let dateText = '—';

  if (data.createdAt?.toDate) {
    dateText = data.createdAt.toDate().toLocaleDateString('bn-BD');
  } else if (data.createdAt) {
    dateText = new Date(data.createdAt).toLocaleDateString('bn-BD');
  }

  return `<!doctype html>
<html lang="bn">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>ভর্তি আবেদনপত্র</title>

<link href="https://fonts.googleapis.com/css2?family=Hind+Siliguri:wght@400;500;600;700&display=swap" rel="stylesheet">

<style>
* {
  box-sizing: border-box;
}

body {
  font-family: 'Hind Siliguri', sans-serif;
  color: #14243a;
  margin: 0;
}

.sheet {
  width: 210mm;
  min-height: 297mm;
  margin: auto;
  padding: 15mm 16mm;
}

.school {
  text-align: center;
  border-bottom: 3px double #174b7a;
  padding-bottom: 12px;
}

.school h1 {
  font-size: 25px;
  margin: 0;
  color: #123e67;
}

.school p {
  margin: 2px 0;
  font-size: 13px;
}

.doc-title {
  text-align: center;
  font-size: 21px;
  margin: 18px 0;
  color: #123e67;
}

.meta {
  display: flex;
  justify-content: space-between;
  font-size: 13px;
  margin-bottom: 14px;
}

/* শিক্ষার্থীর ছবির বক্স */
.photo-box {
  width: 35mm;
  height: 45mm;
  border: 1.5px solid #333;
  display: flex;
  align-items: center;
  justify-content: center;
  text-align: center;
  font-size: 13px;
  color: #555;
  margin: 10px 0 15px auto;
}

.details {
  width: 100%;
  border-collapse: collapse;
}

.details th,
.details td {
  border: 1px solid #9eacba;
  padding: 7px 9px;
  text-align: left;
  font-size: 14px;
  vertical-align: top;
}

.details th {
  width: 34%;
  background: #f1f5f9;
}

.note {
  font-size: 12px;
  color: #536273;
  margin-top: 12px;
}

.signatures {
  display: flex;
  justify-content: space-between;
  margin-top: 65px;
}

.signatures div {
  width: 38%;
  border-top: 1px solid #334155;
  text-align: center;
  padding-top: 7px;
  font-size: 13px;
}

.actions {
  text-align: center;
  margin: 16px;
}

.actions button {
  padding: 9px 22px;
  border: 0;
  border-radius: 6px;
  background: #174b7a;
  color: white;
  font: 600 15px 'Hind Siliguri';
  cursor: pointer;
}

@page {
  size: A4;
  margin: 0;
}

@media print {
  .actions {
    display: none;
  }

  .sheet {
    margin: 0;
    padding: 12mm 14mm;
    min-height: 0;
  }
}
</style>
</head>

<body>
<main class="sheet">

  <header class="school">
    <h1>জেঠাগ্রাম উচ্চ বিদ্যালয়</h1>
    <p>Jethagram High School</p>
    <p>জেঠাগ্রাম, নাসিরনগর, ব্রাহ্মণবাড়িয়া, বাংলাদেশ</p>
  </header>

  <h2 class="doc-title">ভর্তি আবেদনপত্র</h2>

  <div class="meta">
    <span>আবেদন নম্বর: ${esc(id)}</span>
    <span>আবেদনের তারিখ: ${esc(dateText)}</span>
  </div>

  <div class="photo-box">
    শিক্ষার্থীর ছবি<br>
    ৩৫ × ৪৫ মিমি
  </div>

  <table class="details">
    ${rows}
  </table>

  <p class="note">
    শিক্ষার্থীর ছবি আপাতত পরে বিদ্যালয়ে জমা দিতে হবে।
    প্রদত্ত তথ্য যাচাই করে বিদ্যালয় কর্তৃপক্ষ আবেদন নিষ্পত্তি করবে।
  </p>

  <div class="signatures">
    <div>অভিভাবকের স্বাক্ষর</div>
    <div>বিদ্যালয় কর্তৃপক্ষের স্বাক্ষর</div>
  </div>

</main>

<div class="actions">
  <button onclick="window.print()">প্রিন্ট করুন / PDF সংরক্ষণ</button>
</div>

</body>
</html>`;
}

const myAdmissionRecords = new Map();

function printMyApplication(id) {
  const data = myAdmissionRecords.get(id);
  if (!data) return;

  const popup = window.open('', '_blank');

  if (!popup) {
    $('admissionMessage').textContent = 'Pop-up অনুমতি চালু করে আবার চেষ্টা করুন।';
    return;
  }

  popup.document.open();
  popup.document.write(applicationPrintHtml(id, data));
  popup.document.close();
}

async function loadPersonalData(user, profile) {
  try {
    const snapshot = await getDocs(
      query(collection(db, 'attendance'), where('uid', '==', user.uid))
    );

    const records = snapshot.docs.map(item => item.data());

    $('studentAttendance').innerHTML = records.length
      ? records.map(item =>
          `<div class="list-row">${esc(item.date || '')} · ${esc(({ present: 'উপস্থিত', absent: 'অনুপস্থিত', late: 'বিলম্বে' })[item.status] || item.status || '')}</div>`
        ).join('')
      : '<p class="muted">এখনো কোনো উপস্থিতির তথ্য প্রকাশ করা হয়নি।</p>';

  } catch (error) {
    $('studentAttendance').textContent = 'উপস্থিতির তথ্য লোড করা যায়নি।';
  }

  if (profile?.className && profile?.roll && profile?.name) {
    try {
      const snapshot = await getDocs(
        query(collection(db, 'results'), where('published', '==', true))
      );

      const records = snapshot.docs.map(item => item.data()).filter(item =>
        String(item.className || '').trim() === String(profile.className).trim() &&
        String(item.roll || '').trim() === String(profile.roll).trim() &&
        String(item.studentName || '').trim().toLocaleLowerCase() === String(profile.name).trim().toLocaleLowerCase()
      ).sort((a, b) =>
        String(a.exam || '').localeCompare(String(b.exam || ''), 'bn') ||
        String(a.subject || '').localeCompare(String(b.subject || ''), 'bn')
      );

      $('studentResults').innerHTML = records.length
        ? records.map(item =>
            `<div class="list-row"><b>${esc(item.exam || '')}</b> · ${esc(item.subject || '')} — ${esc(item.marks ?? '')}/${esc(item.totalMarks ?? '')} · গ্রেড ${esc(item.grade || '—')}</div>`
          ).join('')
        : '<p class="muted">আপনার শ্রেণি, রোল ও নামের সঙ্গে মিলে এমন প্রকাশিত ফলাফল এখনো নেই।</p>';

    } catch (error) {
      $('studentResults').textContent = 'ফলাফল লোড করা যায়নি।';
    }

  } else {
    $('studentResults').innerHTML = '<p class="muted">আপনার অ্যাকাউন্টে ফলাফল দেখাতে বিদ্যালয় কর্তৃপক্ষকে শিক্ষার্থী পরিচালনা বিভাগে আপনার নাম, শ্রেণি, রোল এবং অ্যাকাউন্ট UID যুক্ত করতে হবে। ফলাফল এন্ট্রি করার সময় UID লাগবে না।</p>';
  }

  try {
    const snapshot = await getDocs(collection(db, 'routines'));
    const records = snapshot.docs.map(item => item.data());

    $('studentRoutines').innerHTML = records.length
      ? records.map(item =>
          `<div class="list-row">${esc(item.className || '')} · ${esc(item.subject || '')} — ${esc(item.day || '')} ${esc(item.time || '')}</div>`
        ).join('')
      : '<p class="muted">কোনো রুটিন প্রকাশ করা হয়নি।</p>';

  } catch (error) {
    $('studentRoutines').textContent = 'রুটিন লোড করা যায়নি।';
  }
}

async function loadNotices() {
  try {
    const snapshot = await getDocs(
      query(collection(db, 'notices'), where('published', '==', true))
    );

    const notices = snapshot.docs.map(item => item.data())
      .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));

    $('studentNotices').innerHTML = notices.length
      ? notices.map(item =>
          `<div class="list-row"><div><b>${esc(item.title)}</b><small>${esc(item.date)} · ${esc(item.body)}</small></div></div>`
        ).join('')
      : '<p class="muted">কোনো প্রকাশিত নোটিশ নেই।</p>';

  } catch (error) {
    $('studentNotices').textContent = 'নোটিশ লোড করা যায়নি। ইন্টারনেট বা Firestore Rules পরীক্ষা করুন।';
  }
}

const admissionForm = $('admissionForm');

admissionForm.addEventListener('submit', async event => {
  event.preventDefault();

  const user = auth.currentUser;

  if (!user) {
    $('admissionMessage').textContent = 'আবেদন করতে আগে লগইন করুন।';
    return;
  }

  const data = Object.fromEntries(new FormData(admissionForm).entries());

  if (data.className === 'ষষ্ঠ' && (!data.previousSchool.trim() || !data.previousClass.trim())) {
    $('admissionMessage').textContent = 'ষষ্ঠ শ্রেণির জন্য পূর্বের বিদ্যালয় ও শ্রেণি লিখতে হবে।';
    return;
  }

  data.uid = user.uid;
  data.email = user.email || '';
  data.status = 'নতুন';
  data.photoStatus = 'পরে জমা দেবে';
  data.createdAt = serverTimestamp();

  $('admissionMessage').textContent = 'আবেদন জমা হচ্ছে…';

  try {
    const reference = await addDoc(collection(db, 'admissions'), data);

    $('admissionMessage').textContent = 'আবেদন জমা হয়েছে। আবেদন নম্বর: ' + reference.id;

    admissionForm.reset();
    await loadMyAdmissions(user);

  } catch (error) {
    $('admissionMessage').textContent = 'আবেদন জমা হয়নি: ' + friendlyError(error);
  }
});

async function loadMyAdmissions(user) {
  const target = $('myAdmissions');

  try {
    const snapshot = await getDocs(
      query(collection(db, 'admissions'), where('uid', '==', user.uid))
    );

    myAdmissionRecords.clear();

    if (snapshot.empty) {
      target.innerHTML = '<p class="muted">এখনো কোনো আবেদন জমা দেননি।</p>';
      return;
    }

    const records = snapshot.docs.map(item => {
      myAdmissionRecords.set(item.id, item.data());
      return { id: item.id, ...item.data() };
    });

    target.innerHTML = records.map(item =>
      `<div class="list-row"><b>আবেদন নম্বর: ${esc(item.id)}</b><br>শ্রেণি: ${esc(item.className || '')} · অবস্থা: <b>${esc(item.status || 'নতুন')}</b><br><button type="button" class="btn btn-primary" style="margin-top:8px" data-print-my-application="${esc(item.id)}">আবেদনপত্র প্রিন্ট / PDF</button></div>`
    ).join('');

  } catch (error) {
    target.textContent = 'আবেদনের তথ্য লোড করা যায়নি।';
  }
}

document.addEventListener('click', event => {
  const button = event.target.closest('[data-print-my-application]');
  if (button) printMyApplication(button.dataset.printMyApplication);
});

onAuthStateChanged(auth, async user => {
  if (!user) {
    $('studentLogin').classList.remove('hidden');
    $('studentDashboard').classList.add('hidden');
    return;
  }

  $('studentLogin').classList.add('hidden');
  $('studentDashboard').classList.remove('hidden');
  $('studentName').textContent = user.displayName || user.email || 'স্বাগতম';

  $('studentInfo').innerHTML = `<div class="student-info"><small>অ্যাকাউন্টের ই-মেইল</small><b>${esc(user.email || '—')}</b></div><div class="student-info"><small>অ্যাকাউন্টের অবস্থা</small><b>সক্রিয়</b></div>`;

  $('profileNotice').classList.remove('hidden');

  let profile = null;

  try {
    const profileSnapshot = await getDocs(
      query(collection(db, 'students'), where('uid', '==', user.uid))
    );

    if (!profileSnapshot.empty) {
      profile = profileSnapshot.docs[0].data();

      $('studentName').textContent = `${profile.name || user.displayName || 'শিক্ষার্থী'}${profile.studentId ? ' — ' + profile.studentId : ''}`;

      $('studentInfo').innerHTML = [
        ['নাম', profile.name],
        ['শিক্ষার্থী আইডি', profile.studentId],
        ['শ্রেণি', profile.className],
        ['শাখা', profile.section],
        ['রোল', profile.roll],
        ['অভিভাবকের ফোন', profile.guardianPhone]
      ].map(([label, value]) =>
        `<div class="student-info"><small>${esc(label)}</small><b>${esc(value || '—')}</b></div>`
      ).join('');

      $('profileNotice').classList.add('hidden');
    }

  } catch (error) {
    console.warn('Student profile could not be loaded:', error);
  }

  await loadNotices();
  await loadPersonalData(user, profile);
  await loadMyAdmissions(user);
});
