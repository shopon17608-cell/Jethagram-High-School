
import { SCHOOL_IMAGES, PLACEHOLDER } from './images.js';
import { db } from './firebase.js';

import {
  collection,
  getDocs,
  query,
  where,
  doc,
  getDoc,
  addDoc,
  serverTimestamp
} from 'https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js';

const $ = id => document.getElementById(id);

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;'
}[c]));

$('year').textContent = new Date().getFullYear();

// Mobile menu
$('menuToggle').onclick = () => {
  $('mainNav').classList.toggle('open');
};

document.querySelectorAll('#mainNav a').forEach(a => {
  a.onclick = () => $('mainNav').classList.remove('open');
});

// Image setup
const setImage = (el, src) => {
  if (!el) return;

  el.src = src || PLACEHOLDER;

  el.onerror = () => {
    el.onerror = null;
    el.src = PLACEHOLDER;
  };
};

setImage(
  document.querySelector('[data-image-slot="hero"]'),
  SCHOOL_IMAGES.hero
);

setImage(
  document.querySelector('[data-image-slot="about"]'),
  SCHOOL_IMAGES.about
);

// Website settings from Firebase
try {
  const snap = await getDoc(doc(db, 'settings', 'site'));

  if (snap.exists()) {
    const d = snap.data();

    const put = (selector, value) => {
      const n = document.querySelector(selector);
      if (n && value) n.textContent = value;
    };

    put('.site-header .brand b', d.schoolName);
    put('.hero h1', d.heroTitle || d.schoolName);
    put('.hero h2', d.englishName);
    put('.hero-content p', d.heroText);
    put('#about .about-grid h3', d.aboutHeading);

    put(
      '#about .about-grid>div:nth-child(2)>p:first-of-type',
      d.aboutText
    );

    put(
      '#contact .contact-card>div:nth-child(1) p',
      d.address
    );

    put(
      '#contact .contact-card>div:nth-child(3) p',
      [d.phone, d.email].filter(Boolean).join(' · ') ||
      'বিদ্যালয় কর্তৃপক্ষের তথ্য পরে যুক্ত করা হবে।'
    );

    if (d.established) {
      put('.hero-stats div:first-child b', d.established);
    }

    setImage(
      document.querySelector('[data-image-slot="hero"]'),
      d.heroImage || SCHOOL_IMAGES.hero
    );

    setImage(
      document.querySelector('[data-image-slot="about"]'),
      d.aboutImage || SCHOOL_IMAGES.about
    );

    // Gallery images
    if (d.galleryImages) {
      const paths = d.galleryImages
        .split(',')
        .map(x => x.trim())
        .filter(Boolean);

      const names = [
        'বিদ্যালয় প্রাঙ্গণ',
        'শ্রেণিকক্ষ',
        'শিক্ষা কার্যক্রম',
        'গ্যালারি'
      ];

      $('schoolGallery').innerHTML = paths.map((src, i) => `
        <figure>
          <img
            src="${esc(src)}"
            alt="${names[i % names.length]}"
            loading="lazy"
          >
          <figcaption>${names[i % names.length]}</figcaption>
        </figure>
      `).join('');
    }
  }

} catch (e) {
  console.warn('Site settings not loaded:', e);
}

// =====================================
// PUBLIC NOTICES - FIRESTORE
// =====================================

const el = $('publicNotices');

function getDateValue(value) {
  if (!value) return 0;

  if (value.toDate) {
    return value.toDate().getTime();
  }

  const time = new Date(value).getTime();

  return Number.isNaN(time) ? 0 : time;
}

function showDate(value) {
  if (!value) return '';

  if (value.toDate) {
    return value.toDate().toLocaleDateString('bn-BD');
  }

  return String(value);
}

async function loadPublicNotices() {
  if (!el) return;

  el.innerHTML = '<p class="muted">নোটিশ লোড হচ্ছে...</p>';

  try {
    // পুরো notices collection থেকে তথ্য আনা
    const snap = await getDocs(query(collection(db, 'notices'), where('published', '==', true)));

    // প্রকাশিত নোটিশ বাছাই
    // published ফিল্ড না থাকলেও নোটিশ দেখানো হবে
    const notices = snap.docs
      .map(d => ({
        id: d.id,
        ...d.data()
      }))
      .filter(n => n.published === true)
      .sort((a, b) => {
        return getDateValue(b.date) - getDateValue(a.date);
      });

    if (notices.length === 0) {
      el.innerHTML = `
        <p class="muted">এই মুহূর্তে কোনো নোটিশ নেই।</p>
      `;
      return;
    }

    el.innerHTML = notices.map(n => `
      <article class="notice-item">
        <div>
          <h3>${esc(n.title || 'নোটিশ')}</h3>
          <p>${esc(n.body || '')}</p>
        </div>

        <span class="notice-date">
          ${esc(showDate(n.date))}
        </span>
      </article>
    `).join('');

  } catch (e) {
    console.error('Notice loading error:', e);

    el.innerHTML = `
      <p class="muted">
        নোটিশ লোড করা যায়নি।
        Firebase সংযোগ ও Firestore Rules পরীক্ষা করুন।
      </p>
    `;
  }
}

loadPublicNotices();

// =====================================
// DEFAULT SCHOOL GALLERY
// =====================================

if (!$('schoolGallery').children.length) {
  $('schoolGallery').innerHTML = SCHOOL_IMAGES.gallery.map(x => `
    <figure>
      <img
        src="${esc(x.src || PLACEHOLDER)}"
        alt="${esc(x.title)}"
        loading="lazy"
      >
      <figcaption>${esc(x.title)}</figcaption>
    </figure>
  `).join('');
}

// Image fallback
document.querySelectorAll('[data-image-slot="hero"]').forEach(x => {
  if (!x.getAttribute('src')) {
    setImage(x, SCHOOL_IMAGES.hero);
  }
});

document.querySelectorAll('[data-image-slot="about"]').forEach(x => {
  if (!x.getAttribute('src')) {
    setImage(x, SCHOOL_IMAGES.about);
  }
});

// =====================================
// ADMISSION FORM
// =====================================

const admissionForm = $('admissionForm');

if (admissionForm) {
  admissionForm.onsubmit = async e => {
    e.preventDefault();

    const d = Object.fromEntries(
      new FormData(admissionForm).entries()
    );

    d.status = 'নতুন';
    d.createdAt = serverTimestamp();

    $('admissionMessage').textContent = 'আবেদন জমা হচ্ছে…';

    try {
      await addDoc(collection(db, 'admissions'), d);

      admissionForm.reset();

      $('admissionMessage').textContent =
        'আপনার আবেদন জমা হয়েছে। বিদ্যালয় কর্তৃপক্ষ যোগাযোগ করবে।';

    } catch (err) {
      console.error('Admission submission error:', err);

      $('admissionMessage').textContent =
        'আবেদন জমা হয়নি। পরে আবার চেষ্টা করুন।';
    }
  };
}

// =====================================
// PUBLIC EXAM RESULT SEARCH
// Result documents do not use Firebase UID or Student ID.
// Each subject is stored as one document with exam, className,
// studentName, roll, subject, marks, totalMarks, grade, published.
// =====================================

const resultForm = $('publicResultSearch');
let lastFoundResults = [];

if (resultForm) {
  resultForm.addEventListener('submit', async event => {
    event.preventDefault();
    const form = new FormData(resultForm);
    const search = {
      exam: String(form.get('exam') || '').trim().toLocaleLowerCase(),
      className: String(form.get('className') || '').trim(),
      roll: String(form.get('roll') || '').trim(),
      studentName: String(form.get('studentName') || '').trim().toLocaleLowerCase()
    };
    const message = $('publicResultMessage');
    const output = $('publicResultOutput');
    message.textContent = 'ফলাফল খোঁজা হচ্ছে…';
    output.textContent = 'অনুগ্রহ করে অপেক্ষা করুন…';
    try {
      // Only records marked published:true are downloaded.
      // Class, exam, roll and name are matched exactly in the browser.
      const snapshot = await getDocs(query(
        collection(db, 'results'),
        where('published', '==', true)
      ));
      const matches = snapshot.docs.map(item => ({ id: item.id, ...item.data() })).filter(item =>
        String(item.className || '').trim() === search.className &&
        String(item.exam || '').trim().toLocaleLowerCase() === search.exam &&
        String(item.roll || '').trim() === search.roll &&
        String(item.studentName || '').trim().toLocaleLowerCase() === search.studentName
      ).sort((a, b) => String(a.subject || '').localeCompare(String(b.subject || ''), 'bn'));
      lastFoundResults = matches;
      if (!matches.length) {
        message.textContent = 'মিল থাকা কোনো প্রকাশিত ফলাফল পাওয়া যায়নি। তথ্যগুলো আবার পরীক্ষা করুন।';
        output.innerHTML = '<p class="muted">কোনো ফলাফল পাওয়া যায়নি।</p>';
        return;
      }
      const first = matches[0];
      const total = matches.reduce((sum, item) => sum + Number(item.marks || 0), 0);
      const full = matches.reduce((sum, item) => sum + Number(item.totalMarks || 0), 0);
      output.innerHTML = `<div id="resultPrintArea"><h3 style="text-align:center">জেঠাগ্রাম উচ্চ বিদ্যালয়</h3><p style="text-align:center">${esc(first.exam)} · শ্রেণি ${esc(first.className)}</p><p><b>শিক্ষার্থীর নাম:</b> ${esc(first.studentName)} &nbsp; <b>রোল:</b> ${esc(first.roll)}</p><table style="width:100%;border-collapse:collapse"><thead><tr><th style="border:1px solid #ccd6e0;padding:8px">বিষয়</th><th style="border:1px solid #ccd6e0;padding:8px">প্রাপ্ত নম্বর</th><th style="border:1px solid #ccd6e0;padding:8px">পূর্ণ নম্বর</th><th style="border:1px solid #ccd6e0;padding:8px">গ্রেড</th></tr></thead><tbody>${matches.map(item => `<tr><td style="border:1px solid #ccd6e0;padding:8px">${esc(item.subject)}</td><td style="border:1px solid #ccd6e0;padding:8px">${esc(item.marks)}</td><td style="border:1px solid #ccd6e0;padding:8px">${esc(item.totalMarks)}</td><td style="border:1px solid #ccd6e0;padding:8px">${esc(item.grade || '—')}</td></tr>`).join('')}</tbody><tfoot><tr><th style="border:1px solid #ccd6e0;padding:8px">মোট</th><th style="border:1px solid #ccd6e0;padding:8px">${total}</th><th style="border:1px solid #ccd6e0;padding:8px">${full}</th><th style="border:1px solid #ccd6e0;padding:8px">—</th></tr></tfoot></table></div><p style="text-align:center;margin-top:16px"><button class="btn btn-primary" type="button" id="printFoundResult">ফলাফল প্রিন্ট / PDF</button></p>`;
      message.textContent = `${matches.length}টি বিষয়ের ফলাফল পাওয়া গেছে।`;
    } catch (error) {
      console.error('Result search error:', error);
      message.textContent = 'ফলাফল খোঁজা যায়নি। Firebase Rules ও সংযোগ পরীক্ষা করুন।';
      output.textContent = 'ফলাফল লোডে সমস্যা হয়েছে।';
    }
  });

  document.addEventListener('click', event => {
    if (event.target.id !== 'printFoundResult' || !lastFoundResults.length) return;
    const first = lastFoundResults[0];
    const total = lastFoundResults.reduce((sum, item) => sum + Number(item.marks || 0), 0);
    const full = lastFoundResults.reduce((sum, item) => sum + Number(item.totalMarks || 0), 0);
    const popup = window.open('', '_blank');
    if (!popup) { $('publicResultMessage').textContent = 'Pop-up অনুমতি চালু করে আবার চেষ্টা করুন।'; return; }
    popup.document.write(`<!doctype html><html lang="bn"><head><meta charset="utf-8"><title>পরীক্ষার ফলাফল</title><link href="https://fonts.googleapis.com/css2?family=Hind+Siliguri:wght@400;500;600;700&display=swap" rel="stylesheet"><style>body{font-family:'Hind Siliguri',sans-serif;padding:18mm;color:#123}h2,p{text-align:center}table{width:100%;border-collapse:collapse;margin-top:20px}th,td{border:1px solid #789;padding:8px;text-align:center}.actions{text-align:center;margin:20px}@page{size:A4;margin:0}@media print{.actions{display:none}}</style></head><body><h2>জেঠাগ্রাম উচ্চ বিদ্যালয়</h2><p>পরীক্ষার ফলাফল</p><p>${esc(first.exam)} · শ্রেণি ${esc(first.className)}</p><p>শিক্ষার্থীর নাম: ${esc(first.studentName)} · রোল: ${esc(first.roll)}</p><table><thead><tr><th>বিষয়</th><th>প্রাপ্ত নম্বর</th><th>পূর্ণ নম্বর</th><th>গ্রেড</th></tr></thead><tbody>${lastFoundResults.map(item => `<tr><td>${esc(item.subject)}</td><td>${esc(item.marks)}</td><td>${esc(item.totalMarks)}</td><td>${esc(item.grade || '—')}</td></tr>`).join('')}</tbody><tfoot><tr><th>মোট</th><th>${total}</th><th>${full}</th><th>—</th></tr></tfoot></table><div class="actions"><button onclick="window.print()">প্রিন্ট / PDF সংরক্ষণ</button></div></body></html>`);
    popup.document.close();
  });
}
