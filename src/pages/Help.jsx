// src/pages/Help.jsx
import { useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { chatWithAI } from '../utils/ai'
import {
  HelpCircle, Send, BookOpen, Calendar, FileText, Brain,
  MessageSquare, Timer, BarChart2, Users, Trophy,
  Zap, ChevronDown, ChevronUp, Layers, ClipboardList,
  Star, Globe, Shield, Palette, Link2, Repeat, GraduationCap
} from 'lucide-react'
import './AccountPages.css'
import './Help.css'
import { usePageMeta } from '../utils/pageMeta'
import RichText from '../components/RichText'

const APP_ARCHITECTURE = `RevisionFlow is a free UK GCSE, AS-Level and A-Level revision web app. AS-Level is a standalone qualification, kept completely separate from A-Level throughout the app (own topics, exam dates, past papers, grade scale) — not treated as "year one of A-Level". Here is the complete up-to-date feature set:

PAGES & FEATURES:
- Dashboard: Today's sessions, next exam countdown, streak (with weekly streak freezes — 1/week free, 3/week Pro, automatically covers a single missed day so the streak doesn't break), XP level bar (infinite levels, 1.15x XP formula), daily AI briefing, daily quests, predicted grade per subject (blended from quiz history, past paper scores and topic confidence — free shows one subject, Pro shows all), weak topics this week (auto-surfaced from topic confidence ratings), badge showcase, recent papers carousel, referral code entry. New users see a personalised welcome card with their subjects listed and suggested first steps.
- AI Advisor (/ai): Chat with context-aware AI (30 messages/day free, 150/day Pro), grade predictor, next-topic suggestion, resource recommendations, study plan generator (Pro gets longer, week-by-week multi-week plans; free gets a phase-level plan), exam technique tips.
- Calendar: Monthly/weekly view, 7-step schedule builder (rules-based, not AI), ICS import/export. Tasks appear as coloured multi-day blocks spanning their full duration.
- Exam Dates: Add upcoming exams with subject, board, paper, date. Emergency Mode triggers when exam is within 7 days.
- Past Papers: Log paper attempts (score, grade, year, tier). Auto-fills grade boundaries (AQA/Edexcel/OCR, 2019–2025, 2026 estimated). A paper with no official year (a mock, a practice paper or a teacher's paper) can be logged as Unofficial with a name and its own total marks; its grade comes from another year's boundaries (only where real ones exist) or from boundaries you enter yourself, and the result says which were used. Grade trajectory charts. Mistakes tab — log, view and manage mistakes from papers.
- Topics: Confidence ratings (1-5) per spec topic. Views: List, Overview (your own confidence ratings summarised by topic, self-assessed), Resources, Notes (your own per-subject revision notes; there are no AI-generated topic notes). All 5 supported boards (AQA, Edexcel, OCR, Eduqas / WJEC, CCEA), GCSE, AS-Level and A-Level, each kept fully separate. Cambridge International is not currently supported. Each topic has a Resources button: hand-checked direct links for the most-used GCSE Maths, Science and English topics, otherwise a revision-notes page for the student's board and subject, otherwise a site search for the topic on Corbett Maths, Save My Exams, BBC Bitesize and PMT (a search link may not land on the exact page). Some courses have options (for example Further Maths, English Literature texts, History and Physics): students choose theirs in onboarding, Profile or Topics, and topics from options not chosen are hidden from topic lists while ratings and notes are kept.
- Study Tools (/study): Five tabs:
  * Flashcards — AI generator (up to 50 cards for Pro, 20 for free), saved sets (private by default; sets a student writes can be made public, AI-generated sets always stay private), create custom sets, flip-card UI, confidence rating, on-demand AI memory aids for cards you keep missing, Quizlet copy, CSV download, public sets library with search/filter
  * Practice — spaced repetition. Pulls due cards from every saved set (not just one), ranked so the ones you keep getting wrong come back the most often; cards you know well get spaced further apart automatically
  * Quiz — Multiple choice (AI generates plausible wrong answers, not random ones), written, or mixed mode. Timed challenge mode (3 tries in all on the free plan, no limit on Pro). Quiz history with scores saved automatically. Press Save progress in a multiple-choice or mixed quiz to carry on later: when you pick that set again, Continue your quiz offers Continue or Start new. Browse and quiz on public sets, not just your own. Filter by subject
  * Exam Questions — AI-generated practice questions in the style of AQA/Edexcel/OCR/Eduqas-WJEC/CCEA. These are drafts, not official exam content: check them and their mark schemes against your teacher's or the board's materials. Command words by mark value. Mark scheme hidden until revealed. Copy all button
  * Answer Marker — Submit a question and your answer (typed, pasted, or photographed), plus the mark scheme if you have it, and choose subject/board/qualification/marks. It returns an AI marking estimate (not official examiner marking; without a mark scheme it is clearly labelled as a guide based on the question and what is typically expected): awarded marks, credited points, not-credited points, AO breakdown, how to improve, annotation. Inline coaching on what the question's command word (e.g. "evaluate") actually requires. If your marks are consistently weak on one command word, it offers 3 targeted flashcards on just that skill. Recent marking history panel
- Tutor (/tutor): Maths step-by-step solver (reveals one step at a time rather than the full answer, so it teaches the method) and English essay feedback (strengths, areas to improve, structure, technical accuracy, a rough indicative band). Both accept a photo instead of typing — see Photo scanning below. Free accounts get 5 Maths solves in all (no more than 2 a day) and 2 essay feedback requests in all (no more than 1 a day); Pro has no limit on Maths solves and up to 15 essay feedback requests a day.
- Photo scanning: on the Tutor page and the Answer Marker, students can take a photo or upload one instead of typing — a maths problem, an exam question, or a handwritten essay/answer. The photo is transcribed into the text box (handwriting gets an educated-guess transcription, not left blank if messy) so it can be checked and corrected before solving or marking. Photo scans of a question, and scans on the Tutor page, are 5 a day on the free plan and 25 a day on Pro. Photographing your own handwritten answer for the Answer Marker to mark is 3 in all on the free plan and has no counter on Pro.
- Timer: Countdown (MM:SS input), Stopwatch with laps, and Alarm (a clock time or a countdown). It keeps running while you move around RevisionFlow and the time shows in the browser tab. Animated background scenes, ambient sounds generated in the browser (rain, ocean, forest birds, white and brown noise, coffee shop, fireplace, lo-fi), optional music playlists that play through YouTube, and five alert tones. A finished countdown earns 1 XP per minute, max 100 (a scheduled session pays its own XP instead).
- Analytics (Study Insights): Study time charts, subject distribution, grade trajectory, consistency heatmap. It counts from the start of the academic year by default; the student can choose their own start date (Count data from), All time, or This academic year. Earlier records are kept, just left out of the charts.
- Friends: Add friends by username, accept/decline requests, friends leaderboard.
- Leaderboard: Global XP leaderboard with opt-out, profile icons shown.
- Profile: 30 badges (7 categories), public profile URL (/u/username), profile icon selector, badge audit button. Public profiles are viewable without login.
- Settings: Subjects/boards/tiers (with per-subject qualification — you can mix AS-Level and A-Level subjects on the same account), themes (10 colour themes: most unlock with XP and badges, and Neon and Minimal are Pro only), profile icon, privacy, notifications, grade boundaries viewer, qualification switcher (GCSE/AS-Level/A-Level/BTEC).
- Help: AI assistant + FAQ (this page).
- Emergency Mode: AI generates a last-minute revision plan when an exam is within 7 days.

GAMIFICATION:
- XP awarded automatically: session complete (+50/+75), task done (+20), note saved (+10), mistake logged (+10), mistake resolved (+20), paper logged (+100), friend added (+25 each), daily login (+10)
- Infinite levels using formula: XP needed = floor(100 × 1.15^(level-1))
- 30 badges across 7 categories: milestone, streak, mastery, improvement, consistency, social, special
- Badge audit: runs automatically on login, also triggerable manually from Profile page
- Daily quests: 3 quests per day, reset at midnight, +50 XP bonus for completing all 3
- XP popup toasts appear whenever XP is awarded
- Streaks: broken if you miss a day of actual activity (not just login)

REFERRALS:
- Each user has a unique referral code (first 8 chars of their UID), found in Profile
- Referral link: www.revisionflow.co.uk/signup?ref=CODE
- When signing up with a code, the referrer's name is shown in real-time before you submit
- Both referrer and new user receive XP and unlock the Rocket profile icon
- Existing users can enter a referral code from the Dashboard

PUBLIC PROFILES:
- Every user gets a public profile at /u/username (or /u/uid if no username set)
- Viewable by anyone without logging in — shows name, level, XP, streak, badges, subjects
- Shareable link in Profile page
- Private by default if settings.profilePublic is set to false

FLASHCARDS & QUIZ:
- AI generates up to 20 flashcards per topic on free, 50 on Pro
- Multiple choice options are AI-generated distractors — plausible wrong answers, not random other cards — with a real-answer fallback shown instantly while the AI ones load in the background
- Quiz modes: multiple choice, written (AI-marked), mixed
- Timed challenge mode (3 tries in all on the free plan, no limit on Pro): configurable seconds per question, auto-advances on timeout
- Practice tab: spaced repetition across every saved set — cards you keep missing come back sooner, cards you know well get spaced further apart
- Quiz history saved automatically per user, viewable from the Quiz tab
- Admin can bulk-generate public flashcard sets for all topics in a subject

EXAM QUESTIONS & MARKING:
- Board-specific: AQA, Edexcel, OCR, Eduqas / WJEC, CCEA at GCSE, AS-Level and A-Level
- Correct command words per board per mark value (e.g. AQA 6-mark = Evaluate/Discuss)
- Mark scheme formats: point-mark for lower marks, level-based for higher marks
- Maths questions use plain-text notation (no LaTeX)
- Answer Marker gives: score, grade estimate, credited/not-credited points, AO breakdown, how to improve, an AI feedback note, inline command-word coaching, and a targeted flashcard suggestion if one command word is consistently weak
- Question and answer can be typed, pasted, or photographed (typing has no limit; marking a photographed handwritten answer is 3 in all on the free plan)
- Recent marking history stored locally in session

RESOURCES (Topics page):
- Every topic has a Resources button
- 3-tier system: verified direct links (hand-checked) > subject hub pages > a YouTube search and Google site-searches for the exact topic
- Admin can import additional verified links via Admin → Resources tab
- Cognito, Corbett Maths, Save My Exams, BBC Bitesize, PMT all covered

THEMES & CUSTOMISATION:
- 10 colour themes in Settings → Appearance: most unlock with XP and badges; Neon and Minimal are Pro only (beta users count as Pro)
- 12 profile icons (drawn icons): most unlock with XP and badges; Robot and Gem are Pro only. Any badge a student has earned can also be used as their icon
- Dark/light mode toggle in sidebar

AI CONFIG:
- Model: mistral-small-latest, including photo/handwriting transcription
- All features use full student context (subjects, topics, papers, mistakes, priorities, streaks)
- Daily briefing cached per day to Firestore
- Free and Pro limits are listed in the FREE VS PRO section below

FREE VS PRO (exact limits):
- Maths solver (Tutor): free 5 in all, no more than 2 a day; Pro has no counter
- Essay feedback (Tutor): free 2 in all, no more than 1 a day; Pro up to 15 a day
- Marking a photographed handwritten answer (Answer Marker): free 3 in all; Pro has no counter
- Other photo scans (a question, or on the Tutor page): free 5 a day; Pro 25 a day
- Timed challenge quiz: free 3 in all; Pro has no counter
- Recommended topics: free 3 in all, one per day (opening it again the same day is free); Pro has no counter
- Timetable generator: free 1 timetable for life (adding and editing your own sessions is always free); Pro has no counter
- Predicted grade: free 1 subject; Pro every subject
- AI Advisor messages: free 30 a day; Pro 150 a day
- Flashcards per generation: free 20; Pro 50
- Streak freezes: free 1 a week; Pro 3 a week
- General AI requests: free 150 a day; Pro 2,000 a day
- Not limited on either plan: sessions, past papers, topics, Practice, typing answers into the Answer Marker, leaderboard, friends and profile
- Themes and profile icons: most unlock with XP and badges. The Neon and Minimal themes and the Robot and Gem profile icons are Pro only
- Beta users have Pro for life

DATA STORAGE (Firebase Firestore):
- users/{uid}: main profile, XP, streak, streak freeze usage, badges, referral code, display name, username
- users/{uid}/sessions: revision sessions
- users/{uid}/paperAttempts: past paper results
- users/{uid}/topics: confidence ratings per topic
- users/{uid}/mistakes: mistake log
- users/{uid}/notes: revision notes
- users/{uid}/tasks: tasks
- users/{uid}/quests/{date}: daily quest progress
- users/{uid}/flashcardSets: saved flashcard sets, including per-card mastery and spaced-repetition schedule
- users/{uid}/quizResults: quiz history
- users/{uid}/quizDrafts: an unfinished quiz saved by Save progress (one per flashcard set), removed when the quiz is finished or started again
- publicFlashcards: public flashcard sets
- topicResourceLinks: admin-curated verified resource links`

const QUICK_QUESTIONS = [
  'How do I generate a revision schedule?',
  'How does the XP and level system work?',
  'How do I use flashcards and save a set?',
  'How do I use the quiz mode?',
  'How do I get my answer marked by AI?',
  'How do I log a past paper?',
  'How do I earn badges?',
  'What are daily quests?',
  'How does the referral system work?',
  'How do I view my public profile?',
  'How do I use Emergency Mode?',
  'How do I switch from GCSE to A-Level or AS-Level?',
  'How do I find resources for a topic?',
  'How do exam questions work?',
]

const FAQ = [
  {
    q: 'How do I get started?',
    a: 'Complete the onboarding flow after signup — add your subjects, exam boards, and target grades. You\'ll see a personalised welcome card on your Dashboard with suggested first steps. Then go to Calendar → Generate Schedule to build your first revision timetable from your subjects and availability (it follows set rules and does not use AI; free accounts can generate one timetable, and adding or editing your own sessions is always free), and add your exam dates so the app can count down and trigger Emergency Mode.'
  },
  {
    q: 'How does the level and XP system work?',
    a: 'You earn XP automatically for every action: completing sessions (+50), logging papers (+100), resolving mistakes (+20), saving notes (+10), completing tasks (+20), adding friends (+25), and daily logins (+10). Levels use an exponential formula so each level requires slightly more XP than the last. There are infinite levels — no cap. A floating XP popup appears every time you earn XP.'
  },
  {
    q: 'How do I use the flashcard system?',
    a: 'Go to Study Tools → Flashcards. Generate AI flashcards by picking a subject and topic (up to 50 cards), or create your own set manually. During a session, tap a card to flip it, then rate your confidence. AI-generated cards are drafts and can contain mistakes, so check them against your notes or textbook. Save sets to your account; they are private by default. Sets you write yourself can be made public for other students, but AI-generated sets always stay private. You can also browse public sets from other users.'
  },
  {
    q: 'How does quiz mode work?',
    a: 'Go to Study Tools → Quiz. Pick a saved flashcard set, choose multiple choice, written, or mixed mode, set how many questions, and optionally turn on timed challenge mode (a countdown bar per question). Your results are saved to quiz history automatically. In a multiple-choice or mixed quiz you can press Save progress and carry on later: when you pick that set again, choose Continue to pick up where you stopped or Start new to begin again. You can also browse public quiz sets.'
  },
  {
    q: 'How do I get my answer marked by AI?',
    a: 'Go to Study Tools → Answer Marker (or AI Advisor). Select your subject, exam board, qualification, and how many marks the question is worth. Paste the question and your answer, and add the mark scheme if you have it, then hit Mark. You get an AI marking estimate; it is never official examiner marking. With a mark scheme it is marked against the points you supplied. Without one you still get an estimate, clearly labelled as a guide based on the question and what is typically expected, so add the mark scheme (published free on your exam board website under past papers) for a more reliable result. Always compare it with your teacher\'s or the board\'s published mark scheme. It shows awarded marks, an estimated grade, what was credited and what was missed, an AO breakdown, and specific tips to reach the next mark band. Your recent marks are saved in the session history panel on the left.'
  },
  {
    q: 'How do exam questions work?',
    a: 'Go to Study Tools → Exam Questions. Pick your subject, board, level, topic, number of questions, and total marks. The AI generates board-accurate questions using the correct command words and mark allocations for your board (e.g. AQA uses Evaluate for 6-mark questions). The mark scheme is hidden by default — click "Reveal mark scheme" to see it after you\'ve attempted the question.'
  },
  {
    q: 'How do I find resources for a topic?',
    a: 'In Topics, select your subject and find any topic in the list. Click the "Resources" button next to it. For the most-used GCSE Maths, Science and English topics you will see hand-checked direct links. Otherwise you will see a revision-notes page for your board and subject, a YouTube search for your exact topic, and site-search links for Save My Exams, PMT, and BBC Bitesize that search for your exact topic name. We cannot hand-check a link for every topic, so a search link may not land on the exact page.'
  },
  {
    q: 'How do I import flashcards to Quizlet?',
    a: 'After generating or studying a set, click "Quizlet import" — this copies all cards in tab-separated format (term[tab]definition). Then go to quizlet.com → Create → Import from Word/Google Docs → paste → set "Between term and definition" to Tab → Import. Done.'
  },
  {
    q: 'What are daily quests?',
    a: 'Each day you get 3 quests (e.g. log a past paper, write a note, resolve a mistake). Complete them to earn XP — completing all 3 gives an extra +50 XP bonus. Quests reset at midnight and progress is tracked automatically when you complete actions anywhere in the app.'
  },
  {
    q: 'How do I earn badges?',
    a: 'Badges are awarded automatically when you hit certain milestones — streaks, session counts, paper scores, friends added, etc. If you had activity before badges were introduced, go to Profile and click "Check for missing badges" to run a retroactive audit. New badges are also checked on every login.'
  },
  {
    q: 'How does the referral system work?',
    a: 'Your referral code is shown in Profile. Share your link (www.revisionflow.co.uk/signup?ref=YOURCODE) with a friend. When they type your code into the signup form, your name appears in real-time confirming the code works. When they complete signup, you both get XP and unlock the Rocket profile icon. Existing users can enter a referral code from the Dashboard.'
  },
  {
    q: 'How do public profiles work?',
    a: 'Every user gets a public profile at /u/username (or /u/uid if no username is set). It shows your display name, level, XP, streak, badges, and subjects — no email or revision data. Public profiles are viewable without logging in, so you can share your link with anyone. Set a username in Settings to get a nicer URL like /u/femi instead of /u/abc12345.'
  },
  {
    q: 'What is Emergency Mode?',
    a: 'If you have an exam within the next 7 days, a red banner appears on your Dashboard. Click "Open Emergency Mode" and the AI generates a focused last-minute revision plan just for that exam — key topics, time allocation, and exam technique tips.'
  },
  {
    q: 'How do I track past papers and mistakes?',
    a: 'Go to Past Papers → Log Paper. Enter your score, grade, year, and paper number — grade boundaries are auto-filled. The app tracks your grade trajectory over time. Mistakes are in Past Papers → Mistakes tab: log specific errors, mark them as resolved when you understand them.'
  },
  {
    q: 'How do I use topic confidence ratings?',
    a: 'Go to Topics, select your subject, and rate each topic 1–5 (1=struggling, 5=strong). The AI uses these to personalise all advice. The Overview tab shows your ratings by topic. They are your own self-assessments, so they show how confident you feel, not what you have mastered. Click Resources on any topic to find revision materials for that specific topic.'
  },
  {
    q: 'Can I use RevisionFlow for A-Levels or AS-Levels?',
    a: 'Yes. Go to Settings → Qualification and switch to AS-Level or A-Level. The app supports GCSE (9–1), AS-Level (A–E) and A-Level (A*–E) with correct grade scales and spec topics for all 5 supported boards (AQA, Edexcel, OCR, Eduqas / WJEC and CCEA) — AS-Level is kept completely separate from A-Level (its own topics, exam dates and past papers), not treated as the first year of A-Level. You can even mix them: when switching, you can set each subject to AS-Level or A-Level individually, so e.g. A-Level Maths alongside AS-Level Further Maths works correctly. Topic lists, exam questions, and flashcards all adjust automatically.'
  },
  {
    q: 'Is my data private?',
    a: 'Yes. All data is stored in Firebase with security rules — only you can read your own revision data. Public profiles show only name/level/badges/subjects — no revision scores or email. You can delete your account from Settings. We never sell data or show ads. See /privacy for full details.'
  },
  {
    q: 'How do I export my revision calendar?',
    a: 'In Calendar, click the export button to download an .ics file. Import this into Google Calendar, Apple Calendar, or Outlook — all sessions and events will appear in your calendar app.'
  },
  {
    q: 'How does the Tutor work, and can I use a photo instead of typing?',
    a: 'The Tutor has two modes: a Maths step-by-step solver that reveals one step at a time so you actually learn the method, and English essay feedback covering strengths, areas to improve, structure and technical accuracy. Both let you take a photo or upload one instead of typing — a printed or handwritten question, or a handwritten essay page. The photo is transcribed into the text box first so you can check and fix anything before solving or submitting. The Answer Marker on Study Tools also accepts photos, for both the question and your own answer. On the free plan you get 5 Maths solves in all (no more than 2 a day) and 2 essay feedback requests in all (no more than 1 a day); Pro has no limit on Maths solves and up to 15 essay feedback requests a day. Photo scans of a question or on the Tutor are 5 a day on free and 25 a day on Pro, and marking a photographed handwritten answer is 3 in all on free.'
  },
  {
    q: 'What is Practice mode / spaced repetition?',
    a: 'Study Tools → Practice pulls due cards from every flashcard set you have, not just one, and ranks them so the ones you keep getting wrong come back the soonest. Rate a card "Got it!" and it gets spaced further apart next time; rate it "Didn\'t know" and it comes straight back tomorrow. It runs on the same cards and ratings as the regular Flashcards tab, so studying either one keeps the schedule up to date.'
  },
  {
    q: 'What is a streak freeze?',
    a: 'If you miss exactly one day, a streak freeze automatically fills the gap so your streak continues instead of resetting to zero — you don\'t have to do anything to activate it. Free accounts get 1 a week, Pro gets 3. It only covers a single missed day; missing two or more in a row still breaks the streak. Check the Streak card on your Dashboard to see how many you have left this week.'
  },
  {
    q: 'What are course options?',
    a: 'Some courses include options, for example Further Maths, English Literature texts, History and Physics. You choose yours when you add the subject in onboarding, or later from your Profile or the Topics page. Topics from options you did not choose are hidden from your topic lists. Your ratings and notes for them are kept, and the topics come back if you change your choice.'
  },
  {
    q: 'Can I change when my analytics start?',
    a: 'Yes. In Analytics, use the "Count data from" date at the top. By default RevisionFlow counts from the start of the academic year. You can pick your own start date, choose All time, or go back to This academic year. Records from before your start date are not deleted, they are just left out of the charts.'
  },
  {
    q: 'Can I trust AI-generated content?',
    a: 'AI-generated flashcards, practice questions, marking estimates and plans are drafts to help you revise. They can contain mistakes and they are not official exam content or examiner marking. Check them against your teacher or the board materials, especially mark schemes and facts you will be tested on. AI-generated flashcard sets stay private to you.'
  },
  {
    q: 'What is the difference between free and Pro?',
    a: 'Most of RevisionFlow is free with no limit: sessions, past papers, topics, Practice, typing answers into the Answer Marker, the leaderboard, friends and your profile. A few bigger features are free for a small number of tries: 5 Maths solves and 2 essay feedback requests on the Tutor, 3 timed challenge quizzes, 3 looks at recommended topics, 3 photo-scan markings of a handwritten answer, and 1 timetable. Pro removes those counters (essay feedback up to 15 a day) and raises the daily limits: AI Advisor messages go from 30 to 150 a day, flashcards per generation from 20 to 50, streak freezes from 1 to 3 a week, and photo scans of a question from 5 to 25 a day. Pro also shows predicted grades for every subject instead of one. Themes and profile icons mostly unlock with XP and badges; Neon, Minimal, Robot and Gem are Pro only. The Pro page always shows exactly what is included.'
  },
]

const FEATURES = [
  { icon: BookOpen,      title: 'Dashboard',        desc: 'XP, streak, next exam countdown, daily quests, AI briefing, welcome card for new users', colour: 'var(--accent)' },
  { icon: Calendar,      title: 'Calendar',          desc: 'Schedule builder (rules-based), multi-day task blocks, ICS import/export', colour: '#3b82f6' },
  { icon: FileText,      title: 'Past Papers',       desc: 'Grade tracking, boundaries (2019–2025, 2026 estimated), mistakes log', colour: '#f59e0b' },
  { icon: Brain,         title: 'Topics',            desc: 'Confidence ratings, overview, notes, course options, per-topic resource links', colour: '#0369a1' },
  { icon: Layers,        title: 'Flashcards',        desc: 'AI generator (20 free / 50 Pro), custom sets, public library, on-demand memory aids', colour: '#f43f5e' },
  { icon: Repeat,        title: 'Practice',          desc: 'Spaced repetition across every set — cards you keep missing come back the most', colour: '#14b8a6' },
  { icon: ClipboardList, title: 'Exam Questions',    desc: 'AI-generated practice questions for AQA, Edexcel, OCR, Eduqas / WJEC and CCEA, command words, hidden mark schemes', colour: '#84cc16' },
  { icon: Star,          title: 'Answer Marker',     desc: 'AI marking estimate (not official marking) — score, AO breakdown, command-word coaching, photo input', colour: '#ec4899' },
  { icon: MessageSquare, title: 'AI Advisor',        desc: 'Chat, grade predictor, next steps, study plans (longer on Pro), resource recommendations', colour: '#06b6d4' },
  { icon: GraduationCap, title: 'Tutor',             desc: 'Maths step-by-step solver and English essay feedback, both accept a photo. A few free tries, more on Pro', colour: '#0891b2' },
  { icon: Timer,         title: 'Timer',             desc: 'Countdown, stopwatch and alarm, scenes and sounds, XP per minute', colour: '#f97316' },
  { icon: BarChart2,     title: 'Analytics',         desc: 'Study charts, subject distribution, grade trajectory, heatmap, your own start date', colour: '#22c55e' },
  { icon: Users,         title: 'Friends',           desc: 'Add friends, friends leaderboard, referral system with name preview', colour: '#f97316' },
  { icon: Trophy,        title: 'Gamification',      desc: 'Infinite levels, 30 badges, daily quests, XP popups, activity-based streaks', colour: '#eab308' },
  { icon: Link2,         title: 'Resources',         desc: 'Hand-checked links for the most-used topics, board pages, a YouTube search and site-search fallbacks (Corbett, Save My Exams, BBC Bitesize, PMT)', colour: '#10b981' },
  { icon: Globe,         title: 'Public Profiles',   desc: 'Shareable profile URL viewable without login — shows level, badges, subjects', colour: '#6366f1' },
  { icon: Palette,       title: 'Customisation',     desc: '10 colour themes, 12 profile icons (most unlock with XP and badges), dark/light mode', colour: '#e879f9' },
  { icon: Shield,        title: 'Privacy & Safety',  desc: 'GDPR compliant, Firebase security rules, account deletion', colour: '#64748b' },
]

export default function Help() {
  const { profile } = useAuth()
  usePageMeta({ title: 'Help centre | RevisionFlow' })
  const [question, setQuestion] = useState('')
  const [showAllChips, setShowAllChips] = useState(false)
  const [answer,   setAnswer]   = useState('')
  const [loading,  setLoading]  = useState(false)
  const [openFaq,  setOpenFaq]  = useState(null)
  const [openCat,  setOpenCat]  = useState('getting-started')

  async function ask(q) {
    const query = q || question.trim()
    if (!query) return
    setLoading(true)
    setAnswer('')
    setQuestion('')

    const prompt = `You are the help assistant for RevisionFlow, a UK revision web app. Answer concisely and helpfully.

APP ARCHITECTURE:
${APP_ARCHITECTURE}

USER: ${profile?.displayName || 'Student'} (${profile?.qualification || 'GCSE'}, ${(profile?.subjects || []).length} subjects)

QUESTION: ${query}

Give a clear, friendly answer specific to RevisionFlow. Be concise (2-4 sentences). Mention which page or feature to use.`

    try {
      const res = await chatWithAI([{ role: 'user', content: prompt }], '')
      setAnswer(typeof res === 'string' ? res : res?.text || "Sorry, I couldn't find an answer.")
    } catch {
      setAnswer('Sorry, something went wrong. Please try again.')
    }
    setLoading(false)
  }

  const faqCategories = [
    { id: 'getting-started', label: 'Getting Started',  questions: FAQ.filter((_, i) => [0, 15, 16].includes(i)) },
    { id: 'xp-badges',       label: 'XP & Badges',      questions: FAQ.filter((_, i) => [1, 9, 20].includes(i)) },
    { id: 'study-tools',     label: 'Study Tools',       questions: FAQ.filter((_, i) => [2, 3, 4, 5, 6, 7, 18, 19, 23].includes(i)) },
    { id: 'features',        label: 'Features',          questions: FAQ.filter((_, i) => [8, 10, 11, 12, 13, 14, 17, 21, 22, 24].includes(i)) },
    { id: 'privacy',         label: 'Privacy & Data',    questions: FAQ.filter((_, i) => [16].includes(i)) },
  ]

  return (
    <div className="fade-in ap-page ap-page--wide">

      {/* Header */}
      <div className="ap-page-head" style={{ marginBottom: 24 }}>
        <div>
          <h2 style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <HelpCircle size={22} color="var(--accent-text)" /> Help Centre
          </h2>
          <p className="ap-page-sub">Everything you need to know about RevisionFlow · Last updated November 2026</p>
        </div>
      </div>

      {/* AI assistant */}
      <div className="card accent-card" style={{ padding: 20, marginBottom: 24 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
          <Zap size={16} color="var(--accent-text)" />
          <span style={{ fontWeight: 700, fontSize: '0.9rem' }}>Ask AI anything about RevisionFlow</span>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          <input
            className="input"
            style={{ flex: '1 1 180px', minWidth: 0 }}
            value={question}
            onChange={e => setQuestion(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && ask()}
            placeholder="e.g. How does timed quiz mode work?"
          />
          <button className="btn btn-primary" onClick={() => ask()} disabled={loading || !question.trim()} style={{ flexShrink: 0 }}>
            {loading ? '…' : <><Send size={14} /> Ask</>}
          </button>
        </div>
        {(loading || answer) && (
          <div style={{ marginTop: 14, padding: '12px 16px', background: 'var(--bg-surface)', border: '1.5px solid var(--border)', borderRadius: 'var(--r-md)', fontSize: '0.88rem', lineHeight: 1.7 }}>
            <div style={{ fontWeight: 700, marginBottom: 4, color: 'var(--accent-text)', fontSize: '0.78rem' }}>RevisionFlow Assistant</div>
            {loading
              ? <span className="ap-typing-dots"><span /><span /><span /></span>
              : <RichText text={answer} style={{ color: 'var(--text-secondary)' }} />
            }
          </div>
        )}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 14 }}>
          {(showAllChips ? QUICK_QUESTIONS : QUICK_QUESTIONS.slice(0, 6)).map(q => (
            <button key={q} onClick={() => ask(q)} className="ap-chat-chip hp-touch">
              {q}
            </button>
          ))}
          {QUICK_QUESTIONS.length > 6 && (
            <button type="button" onClick={() => setShowAllChips(v => !v)} className="ap-chat-chip hp-touch" aria-expanded={showAllChips}>
              {showAllChips ? 'Show fewer questions' : 'More questions'}
            </button>
          )}
        </div>
      </div>

      {/* What's new banner */}
      <div className="card" style={{ marginBottom: 24, background: 'var(--accent-pale)', borderColor: 'var(--border-strong)' }}>
        <div style={{ fontWeight: 700, fontSize: '0.88rem', color: 'var(--accent)', marginBottom: 8 }}>Recently added</div>
        <ul style={{ display: 'flex', flexDirection: 'column', gap: 5, margin: 0, paddingLeft: '1.2em', fontSize: '0.83rem', color: 'var(--text-secondary)' }}>
          <li><strong>Unofficial papers</strong> — Log a mock, practice or teacher's paper by name, then grade it with boundaries from another year or your own</li>
          <li><strong>Continue your quiz</strong> — Press Save progress in a multiple-choice or mixed quiz and carry on where you stopped</li>
          <li><strong>Tutor</strong> — Maths step-by-step solver and English essay feedback, both accept a photo instead of typing. A few free tries, more on Pro</li>
          <li><strong>Photo scanning</strong> — Take or upload a photo of a question, problem or handwritten essay on the Tutor page and Answer Marker; it's transcribed into the text box for you to check before solving</li>
          <li><strong>Practice tab</strong> — Spaced repetition across every saved flashcard set, prioritising the cards you keep getting wrong</li>
          <li><strong>Predicted grade &amp; weak topics widgets</strong> — On the Dashboard, blended from quiz history, past paper scores and topic confidence</li>
          <li><strong>Streak freeze</strong> — Automatically covers one missed day so your streak doesn't break (1/week free, 3/week Pro)</li>
          <li><strong>Command-word coaching &amp; skill flashcards</strong> — The Answer Marker now explains what "evaluate", "assess" etc. actually require, and suggests targeted flashcards if one command word keeps costing you marks</li>
          <li><strong>On-demand memory aids</strong> — Get an AI mnemonic for any flashcard you keep missing</li>
          <li><strong>Timed challenge mode</strong> — Per-question countdown in Quiz (3 free tries, then Pro), plus browsing public/premade quizzes by subject and a quiz history viewer</li>
          <li><strong>Smarter multiple choice</strong> — Wrong answers in Quiz mode are AI-generated to actually look plausible, not just random other cards</li>
          <li><strong>Exam Questions revamp</strong> — AI-generated practice questions in each board's style with command words and hidden mark schemes (drafts, not official content)</li>
          <li><strong>Answer Marker revamp</strong> — AI marking estimate against your mark scheme, with AO breakdown, credited/not-credited points and mark band tips (not official marking)</li>
          <li><strong>Per-topic resources</strong> — Resources button on every topic with verified links where we have them, plus a YouTube search and site-search links for your exact topic</li>
          <li><strong>Public profiles</strong> — Viewable without login at /u/username</li>
          <li><strong>Personalised welcome</strong> — New users see a welcome card and personalised tour on first login</li>
          <li><strong>AS-Level launch</strong> — AS-Level is a fully separate qualification from A-Level everywhere in the app, with its own exam dates. Mix AS-Level and A-Level subjects on one account.</li>
        </ul>
      </div>

      {/* FAQ — categorised */}
      <div style={{ marginBottom: 28 }}>
        <h3 style={{ marginBottom: 14, fontSize: '1rem' }}>Frequently Asked Questions</h3>
        <div className="tabs" style={{ marginBottom: 14 }}>
          {faqCategories.map(cat => (
            <button
              key={cat.id}
              className={`tab hp-touch${openCat === cat.id ? ' active' : ''}`}
              onClick={() => setOpenCat(openCat === cat.id ? null : cat.id)}
            >
              {cat.label}
            </button>
          ))}
        </div>
        {faqCategories.filter(cat => cat.id === openCat).map(cat => (
          <div key={cat.id} className="ap-faq-list">
            {cat.questions.map((item, i) => (
              <div key={i} className="ap-faq-item">
                <button
                  className="ap-faq-question"
                  onClick={() => setOpenFaq(openFaq === `${cat.id}-${i}` ? null : `${cat.id}-${i}`)}
                >
                  {item.q}
                  {openFaq === `${cat.id}-${i}` ? <ChevronUp size={16} style={{ flexShrink: 0 }} /> : <ChevronDown size={16} style={{ flexShrink: 0 }} />}
                </button>
                {openFaq === `${cat.id}-${i}` && (
                  <div className="ap-faq-answer">{item.a}</div>
                )}
              </div>
            ))}
          </div>
        ))}
      </div>

      {/* Feature overview grid */}
      <div style={{ marginBottom: 28 }}>
        <h3 style={{ marginBottom: 12, fontSize: '1rem' }}>Feature Overview</h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 10 }}>
          {FEATURES.map(f => {
            const Icon = f.icon
            return (
              <div key={f.title} className="card ap-feature-tile" style={{ padding: '16px 14px' }}>
                <div className="ap-feature-tile-icon" style={{ background: `${f.colour}18` }}>
                  <Icon size={18} color={f.colour} />
                </div>
                <div style={{ fontWeight: 700, fontSize: '0.88rem' }}>{f.title}</div>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', lineHeight: 1.4 }}>{f.desc}</div>
              </div>
            )
          })}
        </div>
      </div>

      {/* XP quick reference */}
      <div className="card" style={{ marginBottom: 24 }}>
        <h4 className="card-eyebrow" style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
          <Zap size={16} color="var(--accent-text)" /> XP Quick Reference
        </h4>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 8 }}>
          {[
            { action: 'Complete a session',     xp: '+50 (or +75 for 60+ min)' },
            { action: 'Log a past paper',        xp: '+100' },
            { action: 'Complete a task',         xp: '+20' },
            { action: 'Save a note',             xp: '+10' },
            { action: 'Log a mistake',           xp: '+10' },
            { action: 'Resolve a mistake',       xp: '+20' },
            { action: 'Add a friend',            xp: '+25 each' },
            { action: 'Daily login',             xp: '+10' },
            { action: 'Timer session',           xp: '+1/min (max 100); a scheduled session pays its own XP instead' },
            { action: 'Complete a quest',        xp: '+15 to +40' },
            { action: 'All 3 quests done',       xp: '+50 bonus' },
            { action: 'Earn a badge',            xp: '+50 to +600' },
            { action: 'Referral accepted',       xp: '+100–200' },
          ].map(r => (
            <div key={r.action} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, padding: '6px 10px', background: 'var(--bg-hover)', borderRadius: 'var(--r-sm)' }}>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', minWidth: 0 }}>{r.action}</span>
              <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--accent-text)', minWidth: 0, textAlign: 'right' }}>{r.xp}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Contact */}
      <div className="card" style={{ textAlign: 'center', padding: '24px 16px' }}>
        <h4 style={{ marginBottom: 6 }}>Still need help?</h4>
        <p style={{ fontSize: '0.85rem', marginBottom: 4 }}>
          Contact us at <strong style={{ color: 'var(--accent-text)' }}>admin@revisionflow.co.uk</strong>
        </p>
        <p style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>We usually respond within 24 hours</p>
      </div>
    </div>
  )
}
