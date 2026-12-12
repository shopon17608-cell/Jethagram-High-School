import { auth, db } from './firebase.js';
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  onAuthStateChanged,
  signOut,
  updateProfile,
  EmailAuthProvider,
  reauthenticateWithCredential,
  deleteUser
} from 'https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js';
import { collection, getDocs, query, where, addDoc, serverTimestamp } from 'https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js';

const $ = id => document.getElementById(id);
const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[ch]));

function friendlyError(error) {
  const code = error?.code || '';
  const messages = {
    'auth/email-already-in-use': 'এই ই-মেইল দিয়ে আগে থেকেই অ্যাকাউন্ট খোলা আছে। লগইন করুন।',
    'auth/invalid-email': 'সঠিক ই-মেইল ঠিকানা লিখুন।',
    'auth/weak-password': 'পাসওয়ার্ড অন্তত ৬ অক্ষরের হতে হবে।',
    'auth/user-not-found': 'এই ই-মেইলে কোনো অ্যাকাউন্ট পাওয়া যায়নি। আগে অ্যাকাউন্ট খুলুন।',
    'auth/wrong-password': 'পাসওয়ার্ড সঠিক নয়।',
    'auth/invalid-credential': 'ই-মেইল অথবা পাসওয়ার্ড সঠিক নয়।',
    'auth/too-many-requests': 'অনেকবার চেষ্টা করা হয়েছে। কিছুক্ষণ পরে আবার চেষ্টা করুন।',
    'auth/network-request-failed': 'ইন্টারনেট সংযোগ পরীক্ষা করে আবার চেষ্টা করুন.'
  };
  return messages[code] || error?.message || 'কাজটি সম্পন্ন হয়নি। আবার চেষ্টা করুন।';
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
    await signInWithEmailAndPassword(auth, $('studentEmail').value.trim(), $('studentPassword').value);
  } catch (error) {
    $('studentLoginMessage').textContent = 'লগইন হয়নি: ' + friendlyError(error);
  }
});

$('studentRegisterForm').addEventListener('submit', async event => {
  event.preventDefault();
  const name = $('registerName').value.trim();
  const email = $('registerEmail').value.trim();
  const password = $('registerPassword').value;
  const confirmPassword = $('registerPasswordConfirm').value;
  if (password !== confirmPassword) {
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

// Permanently delete the signed-in Firebase Authentication account.
// School records in Firestore are intentionally retained for administrative review.
$('deleteStudentAccount').addEventListener('click', async () => {
  const user = auth.currentUser;
  if (!user) return;
  const ok = confirm('আপনি কি নিশ্চিতভাবে আপনার লগইন অ্যাকাউন্টটি ডিলিট করতে চান? এই কাজটি ফেরানো যাবে না। বিদ্যালয়ে জমা থাকা আবেদন/শিক্ষা-রেকর্ড স্বয়ংক্রিয়ভাবে মুছবে না।');
  if (!ok) return;
  const message = $('deleteAccountMessage');
  try {
    if (user.providerData.some(p => p.providerId === 'password')) {
      const password = prompt('নিরাপত্তার জন্য আপনার বর্তমান পাসওয়ার্ডটি আবার লিখুন:');
      if (password === null) return;
      const credential = EmailAuthProvider.credential(user.email, password);
      await reauthenticateWithCredential(user, credential);
    }
    message.textContent = 'অ্যাকাউন্ট ডিলিট হচ্ছে…';
    await deleteUser(user);
    message.textContent = 'অ্যাকাউন্ট ডিলিট হয়েছে।';
  } catch (error) {
    const code = error?.code || '';
    message.textContent = code === 'auth/wrong-password' || code === 'auth/invalid-credential'
      ? 'পাসওয়ার্ড সঠিক নয়। আবার চেষ্টা করুন।'
      : code === 'auth/requires-recent-login'
        ? 'নিরাপত্তার জন্য আবার লগইন করে অ্যাকাউন্ট ডিলিট করুন।'
        : 'অ্যাকাউন্ট ডিলিট হয়নি: ' + friendlyError(error);
  }
});

async function loadPersonalData(user) {
  const jobs=[['results','studentResults',x=>`${esc(x.exam||'')} · ${esc(x.subject||'')} — ${esc(x.marks??'')}/${esc(x.totalMarks??'')}`],['attendance','studentAttendance',x=>`${esc(x.date||'')} · ${esc(({present:'উপস্থিত',absent:'অনুপস্থিত',late:'বিলম্বে'})[x.status]||x.status||'')}`]];
  for(const [col,target,render] of jobs){try{const snap=await getDocs(query(collection(db,col),where('uid','==',user.uid)));const arr=snap.docs.map(d=>d.data());$(target).innerHTML=arr.length?arr.map(x=>`<div class="list-row">${render(x)}</div>`).join(''):'<p class="muted">এখনো কোনো তথ্য প্রকাশ করা হয়নি।</p>'}catch(e){$(target).textContent='তথ্য লোড করা যায়নি।'}}
  try{const snap=await getDocs(collection(db,'routines'));const arr=snap.docs.map(d=>d.data());$('studentRoutines').innerHTML=arr.length?arr.map(x=>`<div class="list-row">${esc(x.className||'')} · ${esc(x.subject||'')} — ${esc(x.day||'')} ${esc(x.time||'')}</div>`).join(''):'<p class="muted">কোনো রুটিন প্রকাশ করা হয়নি।</p>'}catch(e){$('studentRoutines').textContent='রুটিন লোড করা যায়নি।'}
}

async function loadNotices() {
  const target = $('studentNotices');
  try {
    const snapshot = await getDocs(query(collection(db, 'notices'), where('published', '==', true)));
    const notices = snapshot.docs.map(item => item.data()).sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
    target.innerHTML = notices.length ? notices.map(item => `
      <div class="list-row"><div><b>${esc(item.title)}</b><small>${esc(item.date)} · ${esc(item.body)}</small></div></div>
    `).join('') : '<p class="muted">কোনো প্রকাশিত নোটিশ নেই।</p>';
  } catch (error) {
    target.textContent = 'নোটিশ লোড করা যায়নি। ইন্টারনেট বা Firestore Rules পরীক্ষা করুন।';
  }
}

const admissionForm = $('admissionForm');
admissionForm.addEventListener('submit', async event => {
  event.preventDefault();
  const user = auth.currentUser;
  if (!user) { $('admissionMessage').textContent = 'আবেদন করতে আগে লগইন করুন।'; return; }
  const data = Object.fromEntries(new FormData(admissionForm).entries());
  if (data.className === 'ষষ্ঠ' && (!data.previousSchool.trim() || !data.previousClass.trim())) {
    $('admissionMessage').textContent = 'ষষ্ঠ শ্রেণির জন্য পূর্বের বিদ্যালয় ও শ্রেণি লিখতে হবে।'; return;
  }
  data.uid = user.uid;
  data.email = user.email || '';
  data.status = 'নতুন';
  data.photoStatus = 'পরে জমা দেবে';
  data.createdAt = serverTimestamp();
  try {
    const ref = await addDoc(collection(db, 'admissions'), data);
    $('admissionMessage').textContent = 'আবেদন জমা হয়েছে। আবেদন নম্বর: ' + ref.id;
    admissionForm.reset();
    await loadMyAdmissions(user);
  } catch (error) { $('admissionMessage').textContent = 'আবেদন জমা হয়নি: ' + friendlyError(error); }
});

async function loadMyAdmissions(user) {
  const target = $('myAdmissions');
  try {
    const snap = await getDocs(query(collection(db, 'admissions'), where('uid', '==', user.uid)));
    target.innerHTML = snap.empty ? '<p class="muted">এখনো কোনো আবেদন জমা দেননি।</p>' : snap.docs.map(d => {
      const x = d.data();
      return `<div class="list-row"><b>আবেদন নম্বর: ${esc(d.id)}</b><br>শ্রেণি: ${esc(x.className || '')} · অবস্থা: <b>${esc(x.status || 'নতুন')}</b></div>`;
    }).join('');
  } catch (e) { target.textContent = 'আবেদনের তথ্য লোড করা যায়নি।'; }
}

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

  // If the school has linked a student record to this Firebase UID, show it.
  // An ordinary self-registered account can still use the portal without a record.
  try {
    const profileSnapshot = await getDocs(query(collection(db, 'students'), where('uid', '==', user.uid)));
    if (!profileSnapshot.empty) {
      const profile = profileSnapshot.docs[0].data();
      $('studentName').textContent = `${profile.name || user.displayName || 'শিক্ষার্থী'} — ${profile.studentId || ''}`;
      $('studentInfo').innerHTML = [
        ['নাম', profile.name], ['শিক্ষার্থী আইডি', profile.studentId], ['শ্রেণি', profile.className],
        ['শাখা', profile.section], ['রোল', profile.roll], ['অভিভাবকের ফোন', profile.guardianPhone]
      ].map(([label, value]) => `<div class="student-info"><small>${esc(label)}</small><b>${esc(value || '—')}</b></div>`).join('');
      $('profileNotice').classList.add('hidden');
    }
  } catch (error) {
    // Keep the general account portal available if no student record is linked.
    console.warn('Student profile could not be loaded:', error);
  }
  await loadNotices();
  await loadPersonalData(user);
  await loadMyAdmissions(user);
});
