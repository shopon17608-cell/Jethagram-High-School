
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
