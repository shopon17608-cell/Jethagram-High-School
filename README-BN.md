# জেঠাগ্রাম উচ্চ বিদ্যালয় — ওয়েবসাইট প্যাকেজ

এই ZIP-এ আছে Public website, Admin dashboard, Student login portal, Firebase Authentication/Firestore integration এবং Firestore security rules।

## ১. Firebase প্রস্তুতি
Firebase project: `jethagram-high-school`

1. Firebase Console → Authentication → Get started → Sign-in method → **Email/Password** চালু করুন।
2. Firestore Database তৈরি করুন (Production mode বেছে নিন)।
3. Firestore → Rules-এ এই ZIP-এর `firestore.rules` ফাইলের সম্পূর্ণ কোড পেস্ট করে **Publish** করুন।
4. Firebase Web App configuration `js/firebase.js`-এ আগে থেকেই বসানো আছে। Analytics এই সংস্করণে ব্যবহার করা হয়নি।

## ২. প্রথম অ্যাডমিন তৈরি (অত্যন্ত গুরুত্বপূর্ণ)
1. Firebase Console → Authentication → Users → Add user থেকে অ্যাডমিনের ই-মেইল ও শক্তিশালী পাসওয়ার্ড দিয়ে user তৈরি করুন।
2. সেই user-এর **UID** কপি করুন।
3. Firestore → Data → Start collection → Collection ID লিখুন `admins`।
4. Document ID হিসেবে হুবহু ওই UID বসান; একটি field দিন `role` (string) = `admin`।
5. এখন `admin.html`-এ ওই ই-মেইল/পাসওয়ার্ড দিয়ে লগইন করা যাবে। UID allowlist Firestore Rules দ্বারা যাচাই হয়; ওয়েবসাইট থেকে কেউ নিজে অ্যাডমিন হতে পারবে না।

## ৩. শিক্ষার্থী অ্যাকাউন্ট তৈরি ও যুক্ত করা
1. Authentication → Users → Add user থেকে শিক্ষার্থীর Email/Password account তৈরি করুন এবং UID কপি করুন।
2. Admin panel-এর শিক্ষার্থী ফর্মে প্রোফাইল তৈরি করুন।
3. Firestore → `students` collection-এ ওই শিক্ষার্থীর তৈরি document খুলে `uid` field-এ Authentication UID বসান (string)।
4. শিক্ষার্থী `student.html`-এ ওই ই-মেইল/পাসওয়ার্ড দিয়ে লগইন করবে। শিক্ষার্থী কেবল নিজের UID-র সঙ্গে যুক্ত profile দেখতে পারবে।

**নোট:** Admin panel-এর শিক্ষার্থী ফর্ম শুধু Firestore profile বানায়; নিরাপত্তার জন্য এটি Authentication account বানায় না।

## ৪. GitHub Pages-এ প্রকাশ
1. ZIP extract করুন।
2. GitHub-এ একটি repository তৈরি করুন।
3. ZIP-এর ভেতরের ফাইল/ফোল্ডারগুলো repository root-এ upload করুন (ZIP ফাইলটি নয়)।
4. Repository → Settings → Pages → Deploy from a branch → `main` এবং `/ (root)` নির্বাচন করে Save করুন।
5. Firebase Console → Authentication → Settings → Authorized domains-এ আপনার GitHub Pages host (যেমন `yourname.github.io`) যোগ করুন।

## ৫. নতুন অ্যাডমিন প্যানেলের সুবিধা
- ওয়েবসাইট সেটিংস: স্কুলের নাম, ইংরেজি নাম, হোমপেজের শিরোনাম/বর্ণনা, ঠিকানা, ফোন, ই-মেইল, প্রতিষ্ঠাকাল, পরিচিতি এবং ছবির ফাইল-পাথ পরিবর্তন।
- শিক্ষার্থী: প্রোফাইল তৈরি, Firebase UID যুক্ত, তালিকা, সম্পাদনা ও মুছে ফেলা।
- শিক্ষক: তথ্য যোগ, তালিকা, সম্পাদনা ও মুছে ফেলা।
- নোটিশ: খসড়া/প্রকাশিত নোটিশ যোগ, সম্পাদনা ও মুছে ফেলা।
- শ্রেণি: শ্রেণি, শাখা ও শিক্ষাবর্ষ পরিচালনা।
- ভর্তি: ওয়েবসাইটের অনলাইন আবেদন ফর্ম থেকে আসা আবেদন দেখা, সম্পাদনা ও মুছে ফেলা।
- ফলাফল: শিক্ষার্থীর Firebase UID দিয়ে বিষয়ভিত্তিক নম্বর যোগ, সম্পাদনা ও মুছে ফেলা; শিক্ষার্থী নিজের পোর্টালে দেখতে পারবে।
- রুটিন: শ্রেণি, বিষয়, দিন, সময়, কক্ষ ও শিক্ষক সংরক্ষণ; শিক্ষার্থী পোর্টালে রুটিন দেখা।
- উপস্থিতি: UID-ভিত্তিক উপস্থিতির রেকর্ড; শিক্ষার্থী নিজের তথ্য দেখতে পারবে।
- মোবাইল-উপযোগী অ্যাডমিন নেভিগেশন।

## ৬. সেটিংস ও ছবি পরিবর্তন
1. Admin → ওয়েবসাইট সেটিংস থেকে লেখা/যোগাযোগের তথ্য পরিবর্তন করে সংরক্ষণ করুন।
2. ছবি বদলাতে নতুন ছবি GitHub repository-র `assets/images/` ফোল্ডারে আপলোড করুন।
3. Admin-এর ছবির পাথ ঘরে যেমন `assets/images/new-hero.jpg` লিখে সংরক্ষণ করুন।
4. গ্যালারির একাধিক ছবির পাথ কমা দিয়ে আলাদা করে লিখুন।
5. এই প্রকল্পে Firebase Storage ব্যবহার করা হয়নি; তাই Admin থেকে সরাসরি ছবি ফাইল আপলোড হয় না। শুধু GitHub-এ থাকা ছবির পাথ সেট করা যায়।

## ৭. Firebase Rules ও প্রকাশ
1. Firebase Console → Firestore Database → Rules-এ এই ZIP-এর `firestore.rules`-এর সম্পূর্ণ কোড বসিয়ে Publish করুন।
2. আগের Admin UID document (`admins/{UID}`) অপরিবর্তিত রাখুন।
3. GitHub repository-তে পুরোনো প্রকল্পের ফাইলগুলোর পরিবর্তে ZIP extract করে ভেতরের সব ফাইল ও ফোল্ডার repository root-এ আপলোড করুন। ZIP ফাইলটি নিজে GitHub-এ আপলোড করবেন না।
4. Firebase Authentication → Settings → Authorized domains-এ GitHub Pages domain যুক্ত রাখুন।

## নিরাপত্তা ও গুরুত্বপূর্ণ নোট
- Firebase Web API key frontend-এ থাকা স্বাভাবিক; এটি server secret নয়। Service-account private key কখনো GitHub-এ দেবেন না।
- অ্যাডমিন অনুমতি `admins` collection-এর document ID-তে থাকা Auth UID দিয়ে যাচাই হয়।
- শিক্ষার্থীর ফলাফল ও উপস্থিতি `uid` ফিল্ডের মাধ্যমে সংশ্লিষ্ট Firebase Authentication UID-তে সীমাবদ্ধ। ফলাফল/উপস্থিতি যোগ করার সময় সঠিক UID লিখুন।
- শিক্ষার্থী অ্যাকাউন্ট খুললেই স্বয়ংক্রিয়ভাবে স্কুলের শিক্ষার্থী রেকর্ড যুক্ত হয় না। Admin-এ শিক্ষার্থীর প্রোফাইলে তার Firebase Auth UID বসাতে হবে।
- ভর্তি আবেদন ফর্মে জমা হওয়া তথ্য অ্যাডমিনে দেখা যাবে। প্রকাশ্য ফর্মে ব্যক্তিগত তথ্য দেওয়ার আগে অভিভাবকের সম্মতি নিন।
- Firebase Spark plan-এর সীমা আছে। বাস্তব শিক্ষার্থীর তথ্য ব্যবহারের আগে ব্যাকআপ ও গোপনীয়তা নীতি নিশ্চিত করুন।
- GitHub Pages static hosting; server-side code চলে না।
