# HabitOS — Minimal Habit & Streak Analytics Tracker

![React](https://img.shields.io/badge/React-19-38BDF8?style=flat-square&logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4.1-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-6-646CFF?style=flat-square&logo=vite&logoColor=white)
![License](https://img.shields.io/badge/License-MIT-10B981?style=flat-square)

**Live Demo:** https://md-shaikh.github.io/HabitOS/

A fast, zero-login habit tracker and progress analytics web application featuring **Apple Liquid Glass / visionOS spatial glassmorphism** and distraction-free minimalist themes. All data saves locally in the browser with full CSV and JSON backup/restore support.

---

## Highlights

- **Interactive Multi-Month Grid & Daily List Views**
  - Switch seamlessly between a **14-day rolling matrix**, **full-month calendar grid**, and **daily focus cards**.
  - Track **Completed**, **Partial (`%`)**, **Skipped** (preserves active streaks), **Missed (`✕`)**, and unscheduled/pre-start days (`///`).
  - Right-click any day cell or click any habit to open the **Inspector Drawer** with a built-in **Focus Stopwatch**, quantitative stepper (`mins`, `pages`, `ml`, `times`), checklists, daily notes, and a monthly mini-calendar.
- **Full Progress Analytics Dashboard**
  - **86-Week Rolling Contribution Heatmap** — click any month label to drill directly into that month.
  - **Average Daily Score** with trend sparkline and *Empty / Partial / Perfect* day breakdown.
  - **Weekly Rhythm** (`Mon–Sun` completion bar chart), **Missed Breakdown** ring (`Skipped` vs `Missed`), and colorful **Peak Focus Zones** (*Morning*, *Afternoon*, *Evening*).
  - **Sortable Habits & Life Areas Table** filterable by **This Week, Last Week, This Month, Specific Month & Year, This Year, All Time, Custom Date Range**, and **Habit-wise / Area-wise**.
- **5 Built-In Workspace Themes (Settings → Theme & appearance)**
  - **Apple Liquid Glass (Dark)** — Midnight spatial vibrancy with 3-edge Fresnel specular bevels
  - **Apple Liquid Glass (Light)** — Daylight frosted translucent glass with crisp white rims
  - **visionOS Spatial Glass** — Frosted titanium spatial panels over an aurora mesh
  - **Carbon Minimal** — Zero-blur matte dark planes
  - **Studio Minimal** — Clean gallery-paper daylight surfaces
- **Off Mode, Mood Journal & Zero-Lock-In Data Tools**
  - Schedule **Off Mode** rest/vacation windows so streaks stay protected.
  - Export all check-ins to **CSV**, download full **JSON backups**, restore backups across devices, or clear sample data in 1 click.

---

## Getting Started Locally

### Prerequisites
- **Node.js** `v18+` and `npm`

### Installation

```bash
# 1. Clone the repository
git clone https://github.com/Md-Shaikh/HabitOS.git
cd HabitOS

# 2. Install dependencies
npm install

# 3. Start the local development server
npm run dev
```

To create an optimized production bundle:

```bash
npm run build
```

---

## Project Structure

```text
├── .github/workflows/deploy.yml   # Automatic GitHub Pages deployment
├── src/
│   ├── components/
│   │   ├── HabitsBoard.tsx        # 14-day & full-month check-in matrix + daily list view
│   │   ├── ProgressDashboard.tsx  # Heatmap, rings, focus zones & filterable analytics
│   │   ├── HabitDetailDrawer.tsx  # Stopwatch, quantitative progress, notes & mini-calendar
│   │   ├── Sidebar.tsx            # Time-of-day, life areas & navigation rail
│   │   ├── HabitFormModal.tsx     # Create/edit habits, schedules, goals & checklists
│   │   ├── AreaFormModal.tsx      # Life area organizer modal
│   │   └── PreferencesViews.tsx   # 5-theme studio, Off Mode, Mood journal & CSV/JSON tools
│   ├── lib/
│   │   ├── analytics.ts           # Streak engine & multi-period dashboard calculations
│   │   ├── dataService.ts         # Zero-login local persistence & JSON snapshot manager
│   │   ├── dateUtils.ts           # Timezone-safe YYYY-MM-DD calendar math
│   │   └── themes.ts              # Theme presets & zero-flash DOM controller
│   ├── types/
│   │   └── habit.ts               # Core TypeScript data models
│   ├── App.tsx                    # Root workspace controller
│   └── index.css                  # Apple Liquid Glass & minimalist CSS token system
└── package.json
```

---

## Deploying a Live Demo

- **GitHub Pages (Included):** Go to your repository **Settings → Pages → Build and deployment → Source** and select **GitHub Actions**. Every push to `main` automatically deploys your live demo.
- **Vercel / Netlify / Cloudflare Pages:** Import the repository with build command `npm run build` and output directory `dist`.

---

## License

Released under the [MIT License](./LICENSE).
