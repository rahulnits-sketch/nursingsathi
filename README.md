# Nurse Sathi — Nursing Officer Exam Test Series

A full website for nursing exam preparation, rebuilt from
[rahulnits-sketch/nursingsathi](https://github.com/rahulnits-sketch/nursingsathi).
The home page looks the same as <https://nursingsathi.vercel.app>, but everything
now comes from a real backend, and an admin can change all of it.

```
nursesathi/
├── backend/     Node.js + Express API (database, login, scoring, ranks, jobs, notifications)
├── frontend/    React + Vite + Tailwind website (student site + admin panel)
└── docker-compose.yml   optional: run everything with one command
```

---

## 1. Run it on your computer

You need **Node.js 20, 22 or 24** (the LTS versions).

**Backend** (first terminal):

```bash
cd backend
npm install
cp .env.example .env      # on Windows: copy .env.example .env
npm run dev               # API runs on http://localhost:5000
```

On the first start it creates the database (a local SQLite file, no setup needed),
the admin account, and the sample tests, notes and jobs from the original site.

**Frontend** (second terminal):

```bash
cd frontend
npm install
npm install              # open http://localhost:5173
```

**Admin login** (change it in `backend/.env` before going live):

| Email | Password |
|---|---|
| `admin@nursesathi.in` | `Admin@12345` |

After logging in as admin you are taken to **/admin**. Students who sign up get the
normal student site.

---

## 2. What students get

- **Home page** — same design as the reference site: hero card, 6 module tiles, featured tests, motto. Also shows the latest job alerts.
- **Test series** — mock tests and PYQs, filter by exam (AIIMS NORCET, PGI, ESIC…).
- **Exam screen** — timer, question palette, mark for review, clear answer. If the page reloads or the phone locks, the test continues where it was. When time runs out the answers are submitted by themselves.
- **Result** — score with negative marking, accuracy, all-India rank and percentile (real, based on everyone's best attempt), cut-off meter.
- **Detailed solutions** — explanation, why each other option is wrong, nursing tip, exam tip, key points. Filter by correct / wrong / skipped.
- **Ranks** — leaderboard for each test with your own position.
- **High-yield notes** — clinical tips and exam tips with search.
- **Job alerts** — list with open / closed filter and search; each job has start date, last date, exam date, vacancies, qualification, salary and official links. Share button.
- **Notifications bell** — red count of new alerts. Opens a list; tap to open the job or link.
- **Profile** — test history, overall accuracy, edit details, change password.

### Built for phones and tablets

| Screen | Phone | Tablet (portrait) | Tablet (landscape) / laptop |
|---|---|---|---|
| Navigation | Bottom tab bar | Links in the top bar | Links in the top bar |
| Home | Tiles 3 per row | All 6 tiles in one row, cards in 2 columns | Hero and tiles side by side, cards in 3 columns |
| Exam | Swipe left/right between questions, palette in a bottom sheet | Palette always visible beside the question | Same, plus keyboard: **A–D** or **1–4** to answer, **← →** to move, **M** to mark |
| Solutions | Swipe between questions | Larger, easier-to-read text | Arrow keys work |
| Admin panel | Menu drawer, cards instead of tables, full-screen forms | Icon sidebar | Full sidebar |

Other mobile details:

- Safe areas for notched iPhones and the home-bar area at the bottom.
- 44 px touch targets.
- No zoom-in when typing on iPhone.
- An "offline" banner when the connection drops.
- Loading placeholders instead of blank spinners.
- "Reduce motion" setting respected.
- Pages load in small pieces, so the first screen opens fast on mobile data.
- Students can **add the site to their home screen** like an app (icon and name are included).

## 3. What the admin can change (everything)

| Admin page | What you can do |
|---|---|
| Dashboard | Students, attempts, tests, jobs at a glance; latest results and sign-ups |
| Job Alerts | Add / edit / hide / delete jobs with dates and many links. Tick **"Send notification"** and every student sees it under the bell |
| Notifications | Send any announcement (admit card out, result out…) with an optional link |
| Tests & Questions | Create tests (time, negative marks, exam, mock/PYQ, show on home). Add questions with options, answer, explanation, why-wrong, tips, key points. **Bulk add** by pasting JSON |
| Notes | Add / edit / hide notes |
| Users | Search, make admin, block, reset password, delete, add users |
| Results | Every attempt by every student |
| Site Settings | Every text on the header and home page, the yellow announcement bar, the home tiles (label, icon, colour, link, order), exam categories, cut-off, helpline |

---

## 4. Put it online

### Option A — Vercel (frontend) + Render/Railway (backend) + Neon/Supabase (database)

1. **Database:** create a free PostgreSQL database on [Neon](https://neon.tech) or [Supabase](https://supabase.com). Copy its connection URL.
2. **Backend:** create a new Web Service from the `backend` folder.
   - Build: `npm install` · Start: `npm start`
   - Environment variables:
     - `DATABASE_URL` = your PostgreSQL URL
     - `JWT_SECRET` = a long random text
     - `ADMIN_EMAIL`, `ADMIN_PASSWORD` = your admin login
     - `CORS_ORIGIN` = your frontend address, e.g. `https://nursingsathi.vercel.app`
     - `WEB_CONCURRENCY` = `0` (uses all CPU cores)
     - `NODE_ENV` = `production`
3. **Frontend:** import the `frontend` folder on Vercel.
   - Environment variable `VITE_API_URL` = your backend address, e.g. `https://nursesathi-api.onrender.com`
   - `vercel.json` is already there so page reloads work.

### Option B — one server with Docker

```bash
docker compose up -d --build     # then open http://localhost:8080
```

Change the passwords in `docker-compose.yml` first.

---

## 5. Built to handle 10,000+ students

- **Server does the scoring.** Questions are sent without answers; the score, rank and solutions come from the server, so nobody can cheat by reading the page code.
- **Fast rank:** each student's best score per test is kept in its own table with an index, so finding a rank is one quick count, even with lakhs of attempts.
- **No waiting on submit:** submitting saves the attempt and the best score in one short transaction, and touches no shared row, so many students can submit in the same second.
- **Memory cache** for busy public data (settings, tests, jobs, notes, leaderboards). Admin changes clear it at once.
- **Uses every CPU core** (`WEB_CONCURRENCY=0`), stateless login tokens (any server can answer any student), gzip, security headers, and per-IP request limits.
- **Pages load in pieces:** the admin panel is downloaded only by admins, so students get a smaller site.

**Load test results** (this project's own test, on a small 2-core machine, with the
test tool, the server and the database all sharing those 2 cores; 10,000 students
and 10,000 results in the database; 200 connections at the same time; 0 failed requests):

| Scenario | SQLite | PostgreSQL |
|---|---|---|
| Opening the home page | ~5,000–8,000 req/s | ~6,500 req/s |
| Logged-in: history, bell, leaderboard + own rank | ~1,600–1,900 req/s | ~1,250 req/s |
| Exam rush: load questions + submit | ~1,200 req/s | ~975 req/s |

10,000 students who are all active and click once every 10 seconds make about
1,000 requests per second, so this covers 10,000 users even on a very small server.
For real traffic use **PostgreSQL** (safer for many writers, backups, more than one
server). For far more users, run more backend copies behind a load balancer — the
code needs no change for that.

Run the tests yourself:

```bash
cd backend
npm test            # 39 checks of every feature (fresh temporary database)
npm run load-test   # 10,000-student load test
# Test on PostgreSQL instead:  TEST_DATABASE_URL=postgres://... npm test
```

---

## 6. Bulk-add questions (format)

Admin → Tests & Questions → *Questions* → **Bulk add**, then paste a list like this:

```json
[
  {
    "subject": "Pharmacology",
    "topic": "Antidotes",
    "level": "Easy",
    "exam": "AIIMS NORCET 2025 • Memory Based",
    "question": "The antidote for heparin overdose is:",
    "options": [
      { "id": "A", "text": "Vitamin K" },
      { "id": "B", "text": "Protamine sulphate" },
      { "id": "C", "text": "Naloxone" },
      { "id": "D", "text": "Flumazenil" }
    ],
    "correctAnswer": "B",
    "explanation": ["Protamine binds heparin and stops its action."],
    "whyOtherOptionsWrong": [
      { "option": "A", "title": "Vitamin K", "text": "Antidote for warfarin." }
    ],
    "priorityNursingTip": "Check aPTT before and after.",
    "examTip": "Heparin → protamine; warfarin → vitamin K.",
    "highYieldKeyPoints": ["1 mg protamine neutralises about 100 units of heparin"]
  }
]
```

`level` is `Easy`, `Moderate` or `Hard`. Up to 500 questions at a time.

---

## 7. Code quality

Both folders use **ESLint** (finds bugs) and **Prettier** (same formatting everywhere). Both are clean right now.

```bash
npm run lint      # check
npm run format    # auto-format
```

A crash in one page shows a friendly "Something went wrong" screen instead of a blank page.

## 8. Main API routes (for reference)

| Route | Who |
|---|---|
| `POST /api/auth/register`, `POST /api/auth/login`, `GET/PUT /api/auth/me` | everyone |
| `GET /api/settings`, `/api/tests`, `/api/notes`, `/api/jobs`, `/api/jobs/:id`, `/api/notifications` | everyone |
| `GET /api/tests/:id/questions`, `POST /api/tests/:id/submit` | logged-in |
| `GET /api/me/attempts`, `GET /api/attempts/:id`, `POST /api/notifications/seen` | logged-in |
| `GET /api/tests/:id/leaderboard` | everyone (adds your rank if logged in) |
| `/api/admin/...` (stats, users, tests, questions, notes, jobs, notifications, attempts, settings) | admin only |

## 9. Before going live — checklist

- [ ] Change `JWT_SECRET`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`
- [ ] Use PostgreSQL (`DATABASE_URL`)
- [ ] Set `CORS_ORIGIN` to your real site address
- [ ] Delete the two **sample** job alerts (Admin → Job Alerts)
- [ ] Set the helpline number in Admin → Site Settings
#   N u r s i n g _ S a t h i  
 