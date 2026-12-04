// src/data/paperDatabase.js
// ─────────────────────────────────────────────────────────────────────────────
// GRADE_BOUNDARIES holds the boards' WHOLE-QUALIFICATION boundaries (for example 240 marks for three 80-mark papers)
// as the boards publish them; scaleBoundariesToPaper() converts a set to a single paper by percentage.
// A few untiered GCSE subjects are keyed per paper (BOARD-Subject-P<n>) because the board publishes one set per paper.
// The board documents used are listed under each year in GRADE_BOUNDARIES. An entry whose note contains '~' or 'estimat'
// is an estimate, not a board figure, and the app labels it as one.

import { TIERED_SUBJECTS } from './subjects'
import { canonicalBoard } from './boards'
// GCSE format: boundaries [G9,G8,G7,G6,G5,G4,G3,G2,G1], with null in a slot the tier does not award
// (Combined Science entries carry their own `grades` labels, 9-9 ... 1-1)
// A-Level format: [A*,A,B,C,D,E] — 6 entries (AS-Level: [A,B,C,D,E])
// ─────────────────────────────────────────────────────────────────────────────

export const PAPER_DATABASE = {
  'AQA-Mathematics-Higher-P1':              { maxMarks:80,  duration:90  },
  'AQA-Mathematics-Higher-P2':              { maxMarks:80,  duration:90  },
  'AQA-Mathematics-Higher-P3':              { maxMarks:80,  duration:90  },
  'AQA-Mathematics-Foundation-P1':          { maxMarks:80,  duration:90  },
  'AQA-Mathematics-Foundation-P2':          { maxMarks:80,  duration:90  },
  'AQA-Mathematics-Foundation-P3':          { maxMarks:80,  duration:90  },
  'AQA-Further Mathematics-N/A-P1':         { maxMarks:80,  duration:105 },
  'AQA-Further Mathematics-N/A-P2':         { maxMarks:80,  duration:105 },
  'AQA-English Language-N/A-P1':            { maxMarks:80,  duration:105 },
  'AQA-English Language-N/A-P2':            { maxMarks:80,  duration:105 },
  'AQA-English Literature-N/A-P1':          { maxMarks:64,  duration:105 },
  'AQA-English Literature-N/A-P2':          { maxMarks:96,  duration:135 },
  'AQA-Biology-Higher-P1':                  { maxMarks:100, duration:105 },
  'AQA-Biology-Higher-P2':                  { maxMarks:100, duration:105 },
  'AQA-Biology-Foundation-P1':              { maxMarks:100, duration:105 },
  'AQA-Biology-Foundation-P2':              { maxMarks:100, duration:105 },
  'AQA-Chemistry-Higher-P1':                { maxMarks:100, duration:105 },
  'AQA-Chemistry-Higher-P2':                { maxMarks:100, duration:105 },
  'AQA-Chemistry-Foundation-P1':            { maxMarks:100, duration:105 },
  'AQA-Chemistry-Foundation-P2':            { maxMarks:100, duration:105 },
  'AQA-Physics-Higher-P1':                  { maxMarks:100, duration:105 },
  'AQA-Physics-Higher-P2':                  { maxMarks:100, duration:105 },
  'AQA-Physics-Foundation-P1':              { maxMarks:100, duration:105 },
  'AQA-Physics-Foundation-P2':              { maxMarks:100, duration:105 },
  'AQA-Combined Science-Higher-P1':         { maxMarks:70,  duration:75  },
  'AQA-Combined Science-Higher-P2':         { maxMarks:70,  duration:75  },
  'AQA-Combined Science-Higher-P3':         { maxMarks:70,  duration:75  },
  'AQA-Combined Science-Higher-P4':         { maxMarks:70,  duration:75  },
  'AQA-Combined Science-Higher-P5':         { maxMarks:70,  duration:75  },
  'AQA-Combined Science-Higher-P6':         { maxMarks:70,  duration:75  },
  'AQA-Combined Science-Foundation-P1':     { maxMarks:70,  duration:75  },
  'AQA-Combined Science-Foundation-P2':     { maxMarks:70,  duration:75  },
  'AQA-Combined Science-Foundation-P3':     { maxMarks:70,  duration:75  },
  'AQA-Combined Science-Foundation-P4':     { maxMarks:70,  duration:75  },
  'AQA-Combined Science-Foundation-P5':     { maxMarks:70,  duration:75  },
  'AQA-Combined Science-Foundation-P6':     { maxMarks:70,  duration:75  },
  'AQA-Geography-N/A-P1':                   { maxMarks:88,  duration:90  },
  'AQA-Geography-N/A-P2':                   { maxMarks:88,  duration:90  },
  'AQA-Geography-N/A-P3': { maxMarks:76, duration:90 },
  'AQA-History-N/A-P1': { maxMarks:84, duration:120 },
  'AQA-History-N/A-P2': { maxMarks:84, duration:120 },
  'AQA-Religious Studies-N/A-P1': { maxMarks:102, duration:105, note:'Paper total 102: 96 marks plus 6 for spelling, punctuation and grammar' },
  'AQA-Religious Studies-N/A-P2': { maxMarks:99, duration:105, note:'Paper total 99: 96 marks plus 3 for spelling, punctuation and grammar; AQA scales it by 1.03 to 102 when it combines the two components' },
  'AQA-Sociology-N/A-P1':                   { maxMarks:100, duration:105 },
  'AQA-Sociology-N/A-P2':                   { maxMarks:100, duration:105 },
  'AQA-Psychology-N/A-P1':                  { maxMarks:100, duration:105 },
  'AQA-Psychology-N/A-P2':                  { maxMarks:100, duration:105 },
  'AQA-Media Studies-N/A-P1':               { maxMarks:84,  duration:90  },
  'AQA-Media Studies-N/A-P2':               { maxMarks:84,  duration:90  },
  'AQA-Business-N/A-P1': { maxMarks:90, duration:105 },
  'AQA-Business-N/A-P2': { maxMarks:90, duration:105 },
  'AQA-Drama-N/A-P1': { maxMarks:80, duration:105 },
  'AQA-Music-N/A-P1':                       { maxMarks:96,  duration:90  },
  'AQA-Physical Education-N/A-P1': { maxMarks:78, duration:75 },
  'AQA-Physical Education-N/A-P2': { maxMarks:78, duration:75 },
  'AQA-Food Preparation & Nutrition-N/A-P1':{ maxMarks:100, duration:105 },
  'AQA-Design & Technology-N/A-P1':         { maxMarks:100, duration:120 },
  'AQA-Statistics-N/A-P1': { maxMarks:80, duration:105 },
  'AQA-Statistics-N/A-P2': { maxMarks:80, duration:105 },
  'AQA-German-Higher-P1': { maxMarks:50, duration:45 },
  'AQA-German-Higher-P2': { maxMarks:50, duration:12, note:'Non-exam speaking test: 7-9 min (Foundation) or 10-12 min (Higher) plus 15 min supervised preparation; duration is the upper limit' },
  'AQA-German-Higher-P3': { maxMarks:50, duration:60 },
  'AQA-German-Higher-P4': { maxMarks:50, duration:75 },
  'AQA-French-Higher-P1': { maxMarks:50, duration:45 },
  'AQA-French-Higher-P2': { maxMarks:50, duration:12, note:'Non-exam speaking test: 7-9 min (Foundation) or 10-12 min (Higher) plus 15 min supervised preparation; duration is the upper limit' },
  'AQA-French-Higher-P3': { maxMarks:50, duration:60 },
  'AQA-French-Higher-P4': { maxMarks:50, duration:75 },
  'AQA-Spanish-Higher-P1': { maxMarks:50, duration:45 },
  'AQA-Spanish-Higher-P2': { maxMarks:50, duration:12, note:'Non-exam speaking test: 7-9 min (Foundation) or 10-12 min (Higher) plus 15 min supervised preparation; duration is the upper limit' },
  'AQA-Spanish-Higher-P3': { maxMarks:50, duration:60 },
  'AQA-Spanish-Higher-P4': { maxMarks:50, duration:75 },
  'OCR-Computer Science-N/A-P1':            { maxMarks:80,  duration:90  },
  'OCR-Computer Science-N/A-P2':            { maxMarks:80,  duration:90  },
  'OCR-Mathematics-Higher-P1': { maxMarks:100, duration:90 },
  'OCR-Mathematics-Higher-P2': { maxMarks:100, duration:90 },
  'OCR-Mathematics-Higher-P3': { maxMarks:100, duration:90 },
  'OCR-Mathematics-Foundation-P1': { maxMarks:100, duration:90 },
  'OCR-Mathematics-Foundation-P2': { maxMarks:100, duration:90 },
  'OCR-Mathematics-Foundation-P3': { maxMarks:100, duration:90 },
  'OCR-Geography-N/A-P1':                   { maxMarks:70,  duration:90  },
  'OCR-Geography-N/A-P2':                   { maxMarks:70,  duration:90  },
  'OCR-Geography-N/A-P3': { maxMarks:60, duration:90 },
  'OCR-Biology A-Higher-P1': { maxMarks:90, duration:105 },
  'OCR-Biology A-Higher-P2': { maxMarks:90, duration:105 },
  'OCR-Biology A-Foundation-P1': { maxMarks:90, duration:105 },
  'OCR-Biology A-Foundation-P2': { maxMarks:90, duration:105 },
  'OCR-Biology B-Higher-P1': { maxMarks:90, duration:105 },
  'OCR-Biology B-Higher-P2': { maxMarks:90, duration:105 },
  'OCR-Biology B-Foundation-P1': { maxMarks:90, duration:105 },
  'OCR-Biology B-Foundation-P2': { maxMarks:90, duration:105 },
  'OCR-Chemistry A-Higher-P1': { maxMarks:90, duration:105 },
  'OCR-Chemistry A-Higher-P2': { maxMarks:90, duration:105 },
  'OCR-Chemistry A-Foundation-P1': { maxMarks:90, duration:105 },
  'OCR-Chemistry A-Foundation-P2': { maxMarks:90, duration:105 },
  'OCR-Chemistry B-Higher-P1': { maxMarks:90, duration:105 },
  'OCR-Chemistry B-Higher-P2': { maxMarks:90, duration:105 },
  'OCR-Chemistry B-Foundation-P1': { maxMarks:90, duration:105 },
  'OCR-Chemistry B-Foundation-P2': { maxMarks:90, duration:105 },
  'OCR-Physics A-Higher-P1': { maxMarks:90, duration:105 },
  'OCR-Physics A-Higher-P2': { maxMarks:90, duration:105 },
  'OCR-Physics A-Foundation-P1': { maxMarks:90, duration:105 },
  'OCR-Physics A-Foundation-P2': { maxMarks:90, duration:105 },
  'OCR-Physics B-Higher-P1': { maxMarks:90, duration:105 },
  'OCR-Physics B-Higher-P2': { maxMarks:90, duration:105 },
  'OCR-Physics B-Foundation-P1': { maxMarks:90, duration:105 },
  'OCR-Physics B-Foundation-P2': { maxMarks:90, duration:105 },
  'OCR-Combined Science A-Higher-P1': { maxMarks:60, duration:70 },
  'OCR-Combined Science A-Higher-P2': { maxMarks:60, duration:70 },
  'OCR-Combined Science A-Higher-P3': { maxMarks:60, duration:70 },
  'OCR-Combined Science A-Higher-P4': { maxMarks:60, duration:70 },
  'OCR-Combined Science A-Higher-P5': { maxMarks:60, duration:70 },
  'OCR-Combined Science A-Higher-P6': { maxMarks:60, duration:70 },
  'OCR-Combined Science A-Foundation-P1': { maxMarks:60, duration:70 },
  'OCR-Combined Science A-Foundation-P2': { maxMarks:60, duration:70 },
  'OCR-Combined Science A-Foundation-P3': { maxMarks:60, duration:70 },
  'OCR-Combined Science A-Foundation-P4': { maxMarks:60, duration:70 },
  'OCR-Combined Science A-Foundation-P5': { maxMarks:60, duration:70 },
  'OCR-Combined Science A-Foundation-P6': { maxMarks:60, duration:70 },
  'OCR-English Language-N/A-P1':            { maxMarks:80,  duration:120 },
  'OCR-English Language-N/A-P2':            { maxMarks:80,  duration:120 },
  'OCR-English Literature-N/A-P1':          { maxMarks:80,  duration:120 },
  'OCR-English Literature-N/A-P2':          { maxMarks:80,  duration:120 },
  'OCR-History A-N/A-P1': { maxMarks:105, duration:105, note:'Component group 1: period study with non-British depth study (J410/01-07); maximum includes SPaG marks' },
  'OCR-History A-N/A-P2': { maxMarks:50, duration:60, note:'Component group 2: thematic study (J410/08-10)' },
  'OCR-History A-N/A-P3': { maxMarks:55, duration:75, note:'Component group 3: British depth study with a study of the historic environment (J410/11-13); maximum includes SPaG marks' },
  'OCR-Business-N/A-P1':                    { maxMarks:80,  duration:90  },
  'OCR-Business-N/A-P2':                    { maxMarks:80,  duration:90  },
  'OCR-Religious Studies-N/A-P1': { maxMarks:63, duration:60, note:'J625/01 Christianity (the 02-05 faith papers are also 63 marks, 1 h)' },
  'OCR-Religious Studies-N/A-P2': { maxMarks:126, duration:120, note:'J625/06 Religion, philosophy and ethics in the modern world from a Christian perspective (the 07-10 papers are also 126 marks, 2 h)' },
  'OCR-Sociology-N/A-P1':                   { maxMarks:80,  duration:90  },
  'OCR-Sociology-N/A-P2':                   { maxMarks:80,  duration:90  },
  'OCR-Psychology-N/A-P1': { maxMarks:90, duration:90 },
  'OCR-Psychology-N/A-P2': { maxMarks:90, duration:90 },
  'OCR-Media Studies-N/A-P1': { maxMarks:70, duration:105 },
  'OCR-Media Studies-N/A-P2':               { maxMarks:70,  duration:75  },
  'OCR-Physical Education-N/A-P1':          { maxMarks:60,  duration:60  },
  'OCR-Physical Education-N/A-P2':          { maxMarks:60,  duration:60  },
  'OCR-Economics-N/A-P1':                   { maxMarks:80,  duration:90  },
  'OCR-Economics-N/A-P2':                   { maxMarks:80,  duration:90  },
  'OCR-Drama-N/A-P1':                       { maxMarks:80,  duration:90  },
  'OCR-Music-N/A-P1': { maxMarks:80, duration:90 },
  'OCR-Food Preparation & Nutrition-N/A-P1':{ maxMarks:100, duration:90  },
  'OCR-Design & Technology-N/A-P1':         { maxMarks:100, duration:120 },
  'Edexcel-Mathematics-Higher-P1':          { maxMarks:80,  duration:90  },
  'Edexcel-Mathematics-Higher-P2':          { maxMarks:80,  duration:90  },
  'Edexcel-Mathematics-Higher-P3':          { maxMarks:80,  duration:90  },
  'Edexcel-Mathematics-Foundation-P1':      { maxMarks:80,  duration:90  },
  'Edexcel-Mathematics-Foundation-P2':      { maxMarks:80,  duration:90  },
  'Edexcel-Mathematics-Foundation-P3':      { maxMarks:80,  duration:90  },
  'Edexcel-Business-N/A-P1':        { maxMarks:90,  duration:105 },
  'Edexcel-Business-N/A-P2':        { maxMarks:90,  duration:105 },
  'Edexcel-English Language-N/A-P1': { maxMarks:64, duration:105 },
  'Edexcel-English Language-N/A-P2': { maxMarks:96, duration:125 },
  'Edexcel-English Literature-N/A-P1':      { maxMarks:80,  duration:105 },
  'Edexcel-English Literature-N/A-P2': { maxMarks:80, duration:135 },
  'Edexcel-History-N/A-P1': { maxMarks:52, duration:80, note:'Thematic study and historic environment (1HI0/10-13)' },
  'Edexcel-History-N/A-P2': { maxMarks:64, duration:110, note:'Period study and British depth study (1HI0/2A-2W)' },
  'Edexcel-History-N/A-P3': { maxMarks:52, duration:90, note:'Modern depth study (1HI0/30-33)' },
  'Edexcel-Geography A-N/A-P1': { maxMarks:94, duration:105 },
  'Edexcel-Geography A-N/A-P2': { maxMarks:94, duration:90 },
  'Edexcel-Geography A-N/A-P3': { maxMarks:64, duration:90 },
  'Edexcel-Religious Studies A-N/A-P1': { maxMarks:102, duration:105, note:'Area of Study 1: Study of Religion (1RA0/1A-1C)' },
  'Edexcel-Religious Studies A-N/A-P2': { maxMarks:51, duration:50, note:'Area of Study 2: Study of Second Religion (1RA0/2A-2G)' },
  'Edexcel-Economics-N/A-P1':               { maxMarks:80,  duration:90  },
  'Edexcel-Economics-N/A-P2':               { maxMarks:80,  duration:90  },
  'Edexcel-Biology-Higher-P1':              { maxMarks:100, duration:105 },
  'Edexcel-Biology-Higher-P2':              { maxMarks:100, duration:105 },
  'Edexcel-Biology-Foundation-P1':          { maxMarks:100, duration:105 },
  'Edexcel-Biology-Foundation-P2':          { maxMarks:100, duration:105 },
  'Edexcel-Chemistry-Higher-P1':            { maxMarks:100, duration:105 },
  'Edexcel-Chemistry-Higher-P2':            { maxMarks:100, duration:105 },
  'Edexcel-Chemistry-Foundation-P1':        { maxMarks:100, duration:105 },
  'Edexcel-Chemistry-Foundation-P2':        { maxMarks:100, duration:105 },
  'Edexcel-Physics-Higher-P1':              { maxMarks:100, duration:105 },
  'Edexcel-Physics-Higher-P2':              { maxMarks:100, duration:105 },
  'Edexcel-Physics-Foundation-P1':          { maxMarks:100, duration:105 },
  'Edexcel-Physics-Foundation-P2':          { maxMarks:100, duration:105 },
  'Edexcel-Combined Science-Higher-P1': { maxMarks:60, duration:70 },
  'Edexcel-Combined Science-Higher-P2': { maxMarks:60, duration:70 },
  'Edexcel-Combined Science-Higher-P3': { maxMarks:60, duration:70 },
  'Edexcel-Combined Science-Higher-P4': { maxMarks:60, duration:70 },
  'Edexcel-Combined Science-Higher-P5': { maxMarks:60, duration:70 },
  'Edexcel-Combined Science-Higher-P6': { maxMarks:60, duration:70 },
  'Edexcel-Combined Science-Foundation-P1': { maxMarks:60, duration:70 },
  'Edexcel-Combined Science-Foundation-P2': { maxMarks:60, duration:70 },
  'Edexcel-Combined Science-Foundation-P3': { maxMarks:60, duration:70 },
  'Edexcel-Combined Science-Foundation-P4': { maxMarks:60, duration:70 },
  'Edexcel-Combined Science-Foundation-P5': { maxMarks:60, duration:70 },
  'Edexcel-Combined Science-Foundation-P6': { maxMarks:60, duration:70 },
  'Edexcel-Computer Science-N/A-P1': { maxMarks:75, duration:90 },
  'Edexcel-Computer Science-N/A-P2': { maxMarks:75, duration:120 },
  'Edexcel-Psychology-N/A-P1': { maxMarks:98, duration:105 },
  'Edexcel-Psychology-N/A-P2': { maxMarks:79, duration:80 },
  'Edexcel-Sociology-N/A-P1':               { maxMarks:90,  duration:105 },
  'Edexcel-Sociology-N/A-P2':               { maxMarks:90,  duration:105 },
  'Edexcel-Physical Education-N/A-P1': { maxMarks:80, duration:90, note:'Component 1: Fitness and body systems' },
  'Edexcel-Physical Education-N/A-P2': { maxMarks:60, duration:75, note:'Component 2: Health and performance' },
  'Edexcel-Drama-N/A-P1': { maxMarks:60, duration:105, note:'Component 3: Theatre makers in practice (the written exam)' },
  'Edexcel-Music-N/A-P1': { maxMarks:80, duration:105, note:'Component 3: Appraising (the written exam)' },
  'Edexcel-Statistics-N/A-P1':              { maxMarks:80,  duration:90  },
  'Edexcel-Statistics-N/A-P2':              { maxMarks:80,  duration:90  },
  'WJEC-Mathematics-Higher-P1': { maxMarks:120, duration:135, note:'Component 1: Non-calculator Mathematics' },
  'WJEC-Mathematics-Higher-P2': { maxMarks:120, duration:135, note:'Component 2: Calculator-allowed Mathematics' },
  'WJEC-Mathematics-Foundation-P1': { maxMarks:120, duration:135, note:'Component 1: Non-calculator Mathematics' },
  'WJEC-Mathematics-Foundation-P2': { maxMarks:120, duration:135, note:'Component 2: Calculator-allowed Mathematics' },
  'WJEC-English Language-N/A-P1': { maxMarks:80, duration:105, note:'Component 1: 20th Century Literature Reading and Creative Prose Writing' },
  'WJEC-English Language-N/A-P2': { maxMarks:80, duration:120, note:'Component 2: 19th and 21st Century Non-Fiction Reading and Transactional/Persuasive Writing' },
  'WJEC-English Literature-N/A-P1': { maxMarks:80, duration:120, note:'Component 1: Shakespeare and Poetry' },
  'WJEC-English Literature-N/A-P2': { maxMarks:120, duration:150, note:'Component 2: Post-1914 Prose/Drama, 19th Century Prose and Unseen Poetry' },
  'WJEC-Biology-Higher-P1': { maxMarks:80, duration:105, note:'WJEC (Wales) Unit 1: Cells, Organ Systems and Ecosystems' },
  'WJEC-Biology-Higher-P2': { maxMarks:80, duration:105, note:'WJEC (Wales) Unit 2: Variation, Homeostasis and Micro-organisms' },
  'WJEC-Chemistry-Higher-P1': { maxMarks:80, duration:105, note:'WJEC (Wales) Unit 1: Chemical Substances, Reactions and Essential Resources' },
  'WJEC-Chemistry-Higher-P2': { maxMarks:80, duration:105, note:'WJEC (Wales) Unit 2: Chemical Bonding, Application of Chemical Reactions and Organic Chemistry' },
  'WJEC-Physics-Higher-P1': { maxMarks:80, duration:105, note:'WJEC (Wales) Unit 1: Electricity, Energy and Waves' },
  'WJEC-Physics-Higher-P2': { maxMarks:80, duration:105, note:'WJEC (Wales) Unit 2: Forces, Space and Radioactivity' },
  'WJEC-Geography-N/A-P1': { maxMarks:100, duration:105, note:'Component 1: Investigating Geographical Issues (Geography B, C112; Geography A is 88/88/76 marks, 1 h 30 each)' },
  'WJEC-Geography-N/A-P2': { maxMarks:76, duration:90, note:'Component 2: Problem Solving Geography' },
  'WJEC-History-N/A-P1': { maxMarks:106, duration:120, note:'Component 1: Studies in Depth (British 53 marks, 1 h + non-British 53 marks, 1 h)' },
  'WJEC-History-N/A-P2': { maxMarks:104, duration:120, note:'Component 2: Studies in Breadth (Period Study 40 marks, 45 min + Thematic Study 64 marks, 1 h 15)' },
  'CCEA-Mathematics-Higher-P1': { maxMarks:100, duration:120, note:'Higher Unit 3 (GMC31)' },
  'CCEA-Mathematics-Higher-P2': { maxMarks:100, duration:120, note:'Higher Unit 4 (GMC41)' },
  'CCEA-Mathematics-Higher-P3':             { maxMarks:60,  duration:90  },
  'CCEA-Mathematics-Foundation-P1': { maxMarks:100, duration:105, note:'Foundation Unit 1 (GMC11)' },
  'CCEA-Mathematics-Foundation-P2': { maxMarks:100, duration:105, note:'Foundation Unit 2 (GMC21)' },
  'CCEA-Biology-N/A-P1':                    { maxMarks:75,  duration:75  },
  'CCEA-Biology-N/A-P2':                    { maxMarks:75,  duration:75  },
  'CCEA-Chemistry-N/A-P1':                  { maxMarks:75,  duration:75  },
  'CCEA-Chemistry-N/A-P2':                  { maxMarks:75,  duration:75  },
  'CCEA-Physics-N/A-P1':                    { maxMarks:75,  duration:75  },
  'CCEA-Physics-N/A-P2':                    { maxMarks:75,  duration:75  },
  'CCEA-English Language-N/A-P1': { maxMarks:150, duration:105, note:'Unit 1 Writing for Purpose (GEN11)' },
  'CCEA-English Literature-N/A-P1':         { maxMarks:60,  duration:90  },
  'CCEA-English Literature-N/A-P2':         { maxMarks:60,  duration:90  },
  'CCEA-History-N/A-P1':                    { maxMarks:80,  duration:90  },
  'CCEA-History-N/A-P2':                    { maxMarks:80,  duration:90  },
  'CCEA-Geography-N/A-P1':                  { maxMarks:75,  duration:75  },
  'CCEA-Geography-N/A-P2':                  { maxMarks:75,  duration:75  },
  'CCEA-Business Studies-N/A-P1': { maxMarks:90, duration:90, note:'Unit 1 (GBU11)' },
  'CCEA-Business Studies-N/A-P2': { maxMarks:90, duration:90, note:'Unit 2 (GBU21)' },
  'CCEA-Computer Science-N/A-P1':           { maxMarks:80,  duration:90  },
  'CCEA-Computer Science-N/A-P2':           { maxMarks:80,  duration:90  },
  // A-Level papers
  'AQA-Mathematics-N/A-Alevel-P1':          { maxMarks:100, duration:120, level:'A-Level' },
  'AQA-Mathematics-N/A-Alevel-P2':          { maxMarks:100, duration:120, level:'A-Level' },
  'AQA-Mathematics-N/A-Alevel-P3':          { maxMarks:100, duration:120, level:'A-Level' },
  'AQA-Further Mathematics-N/A-Alevel-P1':  { maxMarks:100, duration:120, level:'A-Level' },
  'AQA-Further Mathematics-N/A-Alevel-P2':  { maxMarks:100, duration:120, level:'A-Level' },
  'AQA-Biology-N/A-Alevel-P1':              { maxMarks:91,  duration:120, level:'A-Level' },
  'AQA-Biology-N/A-Alevel-P2':              { maxMarks:91,  duration:120, level:'A-Level' },
  'AQA-Biology-N/A-Alevel-P3':              { maxMarks:78,  duration:120, level:'A-Level' },
  'AQA-Chemistry-N/A-Alevel-P1':            { maxMarks:105, duration:120, level:'A-Level' },
  'AQA-Chemistry-N/A-Alevel-P2':            { maxMarks:105, duration:120, level:'A-Level' },
  'AQA-Chemistry-N/A-Alevel-P3':            { maxMarks:90,  duration:120, level:'A-Level' },
  'AQA-Physics-N/A-Alevel-P1':              { maxMarks:85,  duration:120, level:'A-Level' },
  'AQA-Physics-N/A-Alevel-P2':              { maxMarks:85,  duration:120, level:'A-Level' },
  'AQA-Physics-N/A-Alevel-P3': { maxMarks:80, duration:120, level:'A-Level', note:'Section A compulsory (practical skills and data analysis, 45 marks); Section B one optional topic (35 marks)' },
  'AQA-Computer Science-N/A-Alevel-P1': { maxMarks:100, duration:150, level:'A-Level', note:'Paper 1: on-screen exam' },
  'AQA-Computer Science-N/A-Alevel-P2': { maxMarks:100, duration:150, level:'A-Level', note:'Paper 2: written exam' },
  'AQA-Psychology-N/A-Alevel-P1': { maxMarks:96, duration:120, level:'A-Level', note:'Paper 1: Introductory topics in Psychology' },
  'AQA-Psychology-N/A-Alevel-P2': { maxMarks:96, duration:120, level:'A-Level', note:'Paper 2: Psychology in context' },
  'AQA-Psychology-N/A-Alevel-P3': { maxMarks:96, duration:120, level:'A-Level', note:'Paper 3: Issues and options in Psychology' },
  'AQA-Sociology-N/A-Alevel-P1': { maxMarks:80, duration:120, level:'A-Level', note:'Paper 1: Education with Theory and Methods' },
  'AQA-Sociology-N/A-Alevel-P2': { maxMarks:80, duration:120, level:'A-Level', note:'Paper 2: Topics in Sociology' },
  'AQA-Sociology-N/A-Alevel-P3': { maxMarks:80, duration:120, level:'A-Level', note:'Paper 3: Crime and Deviance with Theory and Methods' },
  'AQA-Economics-N/A-Alevel-P1': { maxMarks:80, duration:120, level:'A-Level', note:'Paper 1: Markets and market failure' },
  'AQA-Economics-N/A-Alevel-P2': { maxMarks:80, duration:120, level:'A-Level', note:'Paper 2: National and international economy' },
  'AQA-Economics-N/A-Alevel-P3': { maxMarks:80, duration:120, level:'A-Level', note:'Paper 3: Economic principles and issues' },
  'AQA-Business-N/A-Alevel-P1': { maxMarks:100, duration:120, level:'A-Level', note:'Paper 1: Business 1' },
  'AQA-Business-N/A-Alevel-P2': { maxMarks:100, duration:120, level:'A-Level', note:'Paper 2: Business 2' },
  'AQA-Business-N/A-Alevel-P3': { maxMarks:100, duration:120, level:'A-Level', note:'Paper 3: Business 3' },
  'AQA-Geography-N/A-Alevel-P1': { maxMarks:120, duration:150, level:'A-Level', note:'Component 1: Physical geography' },
  'AQA-Geography-N/A-Alevel-P2': { maxMarks:120, duration:150, level:'A-Level', note:'Component 2: Human geography' },
  'AQA-Geography-N/A-Alevel-P3':            { maxMarks:80,  duration:120, level:'A-Level' },
  'AQA-History-N/A-Alevel-P1': { maxMarks:80, duration:150, level:'A-Level', note:'Component 1: Breadth study' },
  'AQA-History-N/A-Alevel-P2': { maxMarks:80, duration:150, level:'A-Level', note:'Component 2: Depth study' },
  'AQA-History-N/A-Alevel-P3':              { maxMarks:50,  duration:90,  level:'A-Level' },
  'AQA-Law-N/A-Alevel-P1': { maxMarks:100, duration:120, level:'A-Level', note:'Paper 1: nature of law and the English legal system (25 marks) and Criminal law (75 marks)' },
  'AQA-Law-N/A-Alevel-P2': { maxMarks:100, duration:120, level:'A-Level', note:'Paper 2: nature of law and the English legal system (25 marks) and Tort (75 marks)' },
  'AQA-German-N/A-Alevel-P1': { maxMarks:100, duration:150, level:'A-Level', note:'Paper 1: Listening, reading and writing' },
  'AQA-German-N/A-Alevel-P2': { maxMarks:80, duration:120, level:'A-Level', note:'Paper 2: Writing' },
  'AQA-French-N/A-Alevel-P1': { maxMarks:100, duration:150, level:'A-Level', note:'Paper 1: Listening, reading and writing' },
  'AQA-French-N/A-Alevel-P2': { maxMarks:80, duration:120, level:'A-Level', note:'Paper 2: Writing' },
  'AQA-Spanish-N/A-Alevel-P1': { maxMarks:100, duration:150, level:'A-Level', note:'Paper 1: Listening, reading and writing' },
  'AQA-Spanish-N/A-Alevel-P2': { maxMarks:80, duration:120, level:'A-Level', note:'Paper 2: Writing' },
  'Edexcel-Mathematics-N/A-Alevel-P1':      { maxMarks:100, duration:120, level:'A-Level' },
  'Edexcel-Mathematics-N/A-Alevel-P2':      { maxMarks:100, duration:120, level:'A-Level' },
  'Edexcel-Mathematics-N/A-Alevel-P3':      { maxMarks:100, duration:120, level:'A-Level' },
  'Edexcel-Further Mathematics-N/A-Alevel-P1': { maxMarks:75, duration:90, level:'A-Level', note:'Core Pure Mathematics 1' },
  'Edexcel-Further Mathematics-N/A-Alevel-P2': { maxMarks:75, duration:90, level:'A-Level', note:'Core Pure Mathematics 2' },
  'Edexcel-Biology-N/A-Alevel-P1': { maxMarks:90, duration:105, level:'A-Level' },
  'Edexcel-Biology-N/A-Alevel-P2': { maxMarks:90, duration:105, level:'A-Level' },
  'Edexcel-Biology-N/A-Alevel-P3': { maxMarks:120, duration:150, level:'A-Level' },
  'Edexcel-Chemistry-N/A-Alevel-P1': { maxMarks:90, duration:105, level:'A-Level' },
  'Edexcel-Chemistry-N/A-Alevel-P2': { maxMarks:90, duration:105, level:'A-Level' },
  'Edexcel-Chemistry-N/A-Alevel-P3': { maxMarks:120, duration:150, level:'A-Level' },
  'Edexcel-Physics-N/A-Alevel-P1': { maxMarks:90, duration:105, level:'A-Level' },
  'Edexcel-Physics-N/A-Alevel-P2': { maxMarks:90, duration:105, level:'A-Level' },
  'Edexcel-Physics-N/A-Alevel-P3': { maxMarks:120, duration:150, level:'A-Level' },
  'Edexcel-History-N/A-Alevel-P1': { maxMarks:60, duration:135, level:'A-Level', note:'Breadth study with interpretations (9HI0/1A-1H)' },
  'Edexcel-History-N/A-Alevel-P2': { maxMarks:40, duration:90, level:'A-Level', note:'Depth study (9HI0/2A-2H)' },
  'Edexcel-History-N/A-Alevel-P3': { maxMarks:60, duration:135, level:'A-Level', note:'Themes in breadth with aspects in depth (9HI0/30-39)' },
  'Edexcel-Geography-N/A-Alevel-P1': { maxMarks:105, duration:135, level:'A-Level' },
  'Edexcel-Geography-N/A-Alevel-P2': { maxMarks:105, duration:135, level:'A-Level' },
  'Edexcel-Geography-N/A-Alevel-P3': { maxMarks:70, duration:135, level:'A-Level', note:'Paper 3 (synoptic investigation); the independent investigation (Paper 4, 70 marks) is non-exam' },
  'Edexcel-Psychology-N/A-Alevel-P1': { maxMarks:90, duration:135, level:'A-Level' },
  'Edexcel-Psychology-N/A-Alevel-P2': { maxMarks:90, duration:135, level:'A-Level' },
  'Edexcel-Psychology-N/A-Alevel-P3': { maxMarks:80, duration:120, level:'A-Level' },
  'Edexcel-Sociology-N/A-Alevel-P1':        { maxMarks:90,  duration:120, level:'A-Level' },
  'Edexcel-Sociology-N/A-Alevel-P2':        { maxMarks:90,  duration:120, level:'A-Level' },
  'Edexcel-Sociology-N/A-Alevel-P3':        { maxMarks:90,  duration:120, level:'A-Level' },
  'Edexcel-Economics A-N/A-Alevel-P1': { maxMarks:100, duration:120, level:'A-Level' },
  'Edexcel-Economics A-N/A-Alevel-P2': { maxMarks:100, duration:120, level:'A-Level' },
  'Edexcel-Economics A-N/A-Alevel-P3': { maxMarks:100, duration:120, level:'A-Level' },
  'Edexcel-Business-N/A-Alevel-P1':         { maxMarks:100, duration:120, level:'A-Level' },
  'Edexcel-Business-N/A-Alevel-P2':         { maxMarks:100, duration:120, level:'A-Level' },
  'Edexcel-Business-N/A-Alevel-P3':         { maxMarks:100, duration:120, level:'A-Level' },
  'OCR-Biology A-N/A-Alevel-P1':            { maxMarks:100, duration:135, level:'A-Level' },
  'OCR-Biology A-N/A-Alevel-P2':            { maxMarks:100, duration:135, level:'A-Level' },
  'OCR-Biology A-N/A-Alevel-P3': { maxMarks:70, duration:90, level:'A-Level' },
  'OCR-Chemistry A-N/A-Alevel-P1':          { maxMarks:100, duration:135, level:'A-Level' },
  'OCR-Chemistry A-N/A-Alevel-P2':          { maxMarks:100, duration:135, level:'A-Level' },
  'OCR-Chemistry A-N/A-Alevel-P3': { maxMarks:70, duration:90, level:'A-Level' },
  'OCR-Physics A-N/A-Alevel-P1':            { maxMarks:100, duration:135, level:'A-Level' },
  'OCR-Physics A-N/A-Alevel-P2':            { maxMarks:100, duration:135, level:'A-Level' },
  'OCR-Physics A-N/A-Alevel-P3': { maxMarks:70, duration:90, level:'A-Level' },
  'OCR-Mathematics A-N/A-Alevel-P1':        { maxMarks:100, duration:120, level:'A-Level' },
  'OCR-Mathematics A-N/A-Alevel-P2':        { maxMarks:100, duration:120, level:'A-Level' },
  'OCR-Mathematics A-N/A-Alevel-P3':        { maxMarks:100, duration:120, level:'A-Level' },
  'OCR-Computer Science-N/A-Alevel-P1':     { maxMarks:140, duration:150, level:'A-Level' },
  'OCR-Computer Science-N/A-Alevel-P2':     { maxMarks:140, duration:150, level:'A-Level' },
  'OCR-Economics-N/A-Alevel-P1':            { maxMarks:80,  duration:120, level:'A-Level' },
  'OCR-Economics-N/A-Alevel-P2':            { maxMarks:80,  duration:120, level:'A-Level' },
  'OCR-Economics-N/A-Alevel-P3':            { maxMarks:80,  duration:120, level:'A-Level' },
  'OCR-Geography-N/A-Alevel-P1':            { maxMarks:66,  duration:90,  level:'A-Level' },
  'OCR-Geography-N/A-Alevel-P2':            { maxMarks:66,  duration:90,  level:'A-Level' },
  'OCR-Geography-N/A-Alevel-P3':            { maxMarks:108, duration:150, level:'A-Level' },
  'OCR-Psychology-N/A-Alevel-P1': { maxMarks:90, duration:120, level:'A-Level' },
  'OCR-Psychology-N/A-Alevel-P2': { maxMarks:105, duration:120, level:'A-Level' },
  'OCR-Psychology-N/A-Alevel-P3': { maxMarks:105, duration:120, level:'A-Level' },
  'OCR-Law-N/A-Alevel-P1':                  { maxMarks:80,  duration:120, level:'A-Level' },
  'OCR-Law-N/A-Alevel-P2':                  { maxMarks:80,  duration:120, level:'A-Level' },
  'OCR-Law-N/A-Alevel-P3':                  { maxMarks:80,  duration:120, level:'A-Level' },
  'OCR-Business-N/A-Alevel-P1':             { maxMarks:80,  duration:120, level:'A-Level' },
  'OCR-Business-N/A-Alevel-P2':             { maxMarks:80,  duration:120, level:'A-Level' },
  'OCR-Business-N/A-Alevel-P3':             { maxMarks:80,  duration:120, level:'A-Level' },
  'OCR-Sociology-N/A-Alevel-P1': { maxMarks:90, duration:90, level:'A-Level' },
  'OCR-Sociology-N/A-Alevel-P2': { maxMarks:105, duration:135, level:'A-Level' },
  'OCR-Sociology-N/A-Alevel-P3': { maxMarks:105, duration:135, level:'A-Level' },
  'OCR-Religious Studies-N/A-Alevel-P1': { maxMarks:120, duration:120, level:'A-Level' },
  'OCR-Religious Studies-N/A-Alevel-P2': { maxMarks:120, duration:120, level:'A-Level' },
  'OCR-Religious Studies-N/A-Alevel-P3': { maxMarks:120, duration:120, level:'A-Level' },

  // ── AS-LEVEL PAPERS ──────────────────────────────────────────────────────
  // AQA figures below are directly verified against AQA's official "Subject grade boundaries –
  // June 2025 exams" PDF (aqa.org.uk, published 14 August 2025, Version 1.0), which gives exact
  // per-paper maximum marks. Durations are not stated in that document and are populated from
  // AQA's separate "specification at a glance" pages — Biology (7401) was spot-checked directly
  // (1h30 each paper) and matched; other AQA durations follow each spec's stated paper length.
  'AQA-Mathematics-N/A-ASLevel-P1': { maxMarks:80, duration:90, level:'AS-Level' },
  'AQA-Mathematics-N/A-ASLevel-P2': { maxMarks:80, duration:90, level:'AS-Level' },
  'AQA-Further Mathematics-N/A-ASLevel-P1': { maxMarks:80, duration:90, level:'AS-Level', note:'Paper 1: core content (Proof, Complex numbers, Matrices, Further algebra and functions, Further calculus, Further vectors, Polar coordinates, Hyperbolic functions)' },
  'AQA-Further Mathematics-N/A-ASLevel-P2': { maxMarks:80, duration:90, level:'AS-Level', note:'Paper 2: students sit one of three option pairs (Discrete and Statistics; Statistics and Mechanics; Mechanics and Discrete); same marks and duration for each' },
  'AQA-Biology-N/A-ASLevel-P1':              { maxMarks:75, duration:90,  level:'AS-Level' },
  'AQA-Biology-N/A-ASLevel-P2':              { maxMarks:75, duration:90,  level:'AS-Level' },
  'AQA-Chemistry-N/A-ASLevel-P1': { maxMarks:80, duration:90, level:'AS-Level' },
  'AQA-Chemistry-N/A-ASLevel-P2': { maxMarks:80, duration:90, level:'AS-Level' },
  'AQA-Physics-N/A-ASLevel-P1':              { maxMarks:70, duration:90,  level:'AS-Level' },
  'AQA-Physics-N/A-ASLevel-P2':              { maxMarks:70, duration:90,  level:'AS-Level' },
  'AQA-Computer Science-N/A-ASLevel-P1': { maxMarks:75, duration:105, level:'AS-Level', note:'Paper 1: on-screen exam' },
  'AQA-Computer Science-N/A-ASLevel-P2': { maxMarks:75, duration:90, level:'AS-Level', note:'Paper 2: written exam' },
  'AQA-English Language-N/A-ASLevel-P1': { maxMarks:70, duration:90, level:'AS-Level' },
  'AQA-English Language-N/A-ASLevel-P2': { maxMarks:70, duration:90, level:'AS-Level' },
  'AQA-English Literature-N/A-ASLevel-P1': { maxMarks:50, duration:90, level:'AS-Level' },
  'AQA-English Literature-N/A-ASLevel-P2': { maxMarks:50, duration:90, level:'AS-Level' },
  'AQA-History-N/A-ASLevel-P1': { maxMarks:50, duration:90, level:'AS-Level', note:'Component 1: Breadth study' },
  'AQA-History-N/A-ASLevel-P2': { maxMarks:50, duration:90, level:'AS-Level', note:'Component 2: Depth study' },
  'AQA-Geography-N/A-ASLevel-P1': { maxMarks:80, duration:90, level:'AS-Level', note:'Component 1: Physical geography and people and the environment' },
  'AQA-Geography-N/A-ASLevel-P2': { maxMarks:80, duration:90, level:'AS-Level', note:'Component 2: Human geography and geography fieldwork investigation' },
  'AQA-Business-N/A-ASLevel-P1': { maxMarks:80, duration:90, level:'AS-Level', note:'Paper 1: Business 1' },
  'AQA-Business-N/A-ASLevel-P2': { maxMarks:80, duration:90, level:'AS-Level', note:'Paper 2: Business 2' },
  'AQA-Economics-N/A-ASLevel-P1': { maxMarks:70, duration:90, level:'AS-Level', note:'Paper 1: The operation of markets and market failure' },
  'AQA-Economics-N/A-ASLevel-P2': { maxMarks:70, duration:90, level:'AS-Level', note:'Paper 2: The national economy in a global context' },
  'AQA-Psychology-N/A-ASLevel-P1': { maxMarks:72, duration:90, level:'AS-Level', note:'Paper 1: Introductory topics in Psychology' },
  'AQA-Psychology-N/A-ASLevel-P2': { maxMarks:72, duration:90, level:'AS-Level', note:'Paper 2: Psychology in context' },
  'AQA-Sociology-N/A-ASLevel-P1': { maxMarks:60, duration:90, level:'AS-Level', note:'Paper 1: Education with Methods in Context' },
  'AQA-Sociology-N/A-ASLevel-P2': { maxMarks:60, duration:90, level:'AS-Level', note:'Paper 2: Research Methods and Topics in Sociology' },
  'AQA-French-N/A-ASLevel-P1': { maxMarks:90, duration:105, level:'AS-Level', note:'Paper 1: Listening, reading and writing' },
  'AQA-French-N/A-ASLevel-P2': { maxMarks:50, duration:90, level:'AS-Level', note:'Paper 2: Writing' },
  'AQA-German-N/A-ASLevel-P1': { maxMarks:90, duration:105, level:'AS-Level', note:'Paper 1: Listening, reading and writing' },
  'AQA-German-N/A-ASLevel-P2': { maxMarks:50, duration:90, level:'AS-Level', note:'Paper 2: Writing' },
  'AQA-Spanish-N/A-ASLevel-P1': { maxMarks:90, duration:105, level:'AS-Level', note:'Paper 1: Listening, reading and writing' },
  'AQA-Spanish-N/A-ASLevel-P2': { maxMarks:50, duration:90, level:'AS-Level', note:'Paper 2: Writing' },
  'AQA-Religious Studies-N/A-ASLevel-P1': { maxMarks:120, duration:120, level:'AS-Level', note:'Component 1: Philosophy of religion and ethics' },
  'AQA-Religious Studies-N/A-ASLevel-P2': { maxMarks:60, duration:60, level:'AS-Level', note:'Component 2: Study of religion' },
  'AQA-Physical Education-N/A-ASLevel-P1':   { maxMarks:70, duration:90,  level:'AS-Level' },
  'AQA-Physical Education-N/A-ASLevel-P2':   { maxMarks:70, duration:90,  level:'AS-Level' },

  'Edexcel-Mathematics-N/A-ASLevel-P1': { maxMarks:100, duration:120, level:'AS-Level', note:'Paper 1: Pure Mathematics' },
  'Edexcel-Mathematics-N/A-ASLevel-P2': { maxMarks:60, duration:75, level:'AS-Level', note:'Paper 2: Statistics and Mechanics' },
  'Edexcel-Biology-N/A-ASLevel-P1': { maxMarks:80, duration:90, level:'AS-Level' },
  'Edexcel-Biology-N/A-ASLevel-P2': { maxMarks:80, duration:90, level:'AS-Level' },
  'Edexcel-Chemistry-N/A-ASLevel-P1': { maxMarks:80, duration:90, level:'AS-Level' },
  'Edexcel-Chemistry-N/A-ASLevel-P2': { maxMarks:80, duration:90, level:'AS-Level' },
  'Edexcel-Physics-N/A-ASLevel-P1': { maxMarks:80, duration:90, level:'AS-Level' },
  'Edexcel-Physics-N/A-ASLevel-P2': { maxMarks:80, duration:90, level:'AS-Level' },
  'Edexcel-Computer Science-N/A-ASLevel-P1': { maxMarks:80, duration:90,  level:'AS-Level' },
  'Edexcel-Computer Science-N/A-ASLevel-P2': { maxMarks:80, duration:90,  level:'AS-Level' },
  'Edexcel-History-N/A-ASLevel-P1': { maxMarks:60, duration:135, level:'AS-Level', note:'Breadth study with interpretations (8HI0/1A-1H)' },
  'Edexcel-History-N/A-ASLevel-P2': { maxMarks:40, duration:90, level:'AS-Level', note:'Depth study (8HI0/2A-2H)' },
  'Edexcel-Geography-N/A-ASLevel-P1': { maxMarks:90, duration:105, level:'AS-Level' },
  'Edexcel-Geography-N/A-ASLevel-P2': { maxMarks:90, duration:105, level:'AS-Level' },
  'Edexcel-Business-N/A-ASLevel-P1':         { maxMarks:80, duration:90,  level:'AS-Level' },
  'Edexcel-Business-N/A-ASLevel-P2':         { maxMarks:80, duration:90,  level:'AS-Level' },
  'Edexcel-Economics-N/A-ASLevel-P1':        { maxMarks:80, duration:90,  level:'AS-Level' },
  'Edexcel-Economics-N/A-ASLevel-P2':        { maxMarks:80, duration:90,  level:'AS-Level' },
  'Edexcel-Psychology-N/A-ASLevel-P1': { maxMarks:70, duration:90, level:'AS-Level' },
  'Edexcel-Psychology-N/A-ASLevel-P2': { maxMarks:70, duration:90, level:'AS-Level' },

  'OCR-Biology-N/A-ASLevel-P1':              { maxMarks:70, duration:90,  level:'AS-Level' },
  'OCR-Biology-N/A-ASLevel-P2':              { maxMarks:70, duration:90,  level:'AS-Level' },
  'OCR-Chemistry-N/A-ASLevel-P1':            { maxMarks:70, duration:90,  level:'AS-Level' },
  'OCR-Chemistry-N/A-ASLevel-P2':            { maxMarks:70, duration:90,  level:'AS-Level' },
  'OCR-Physics-N/A-ASLevel-P1':              { maxMarks:70, duration:90,  level:'AS-Level' },
  'OCR-Physics-N/A-ASLevel-P2':              { maxMarks:70, duration:90,  level:'AS-Level' },
  'OCR-Computer Science-N/A-ASLevel-P1': { maxMarks:70, duration:75, level:'AS-Level' },
  'OCR-Computer Science-N/A-ASLevel-P2': { maxMarks:70, duration:75, level:'AS-Level' },
  'OCR-History-N/A-ASLevel-P1': { maxMarks:50, duration:90, level:'AS-Level', note:'British period study and enquiry (unit group 1)' },
  'OCR-History-N/A-ASLevel-P2': { maxMarks:50, duration:90, level:'AS-Level', note:'Non-British period study (unit group 2)' },
  'OCR-Geography-N/A-ASLevel-P1': { maxMarks:82, duration:105, level:'AS-Level', note:'01 Landscape and place' },
  'OCR-Geography-N/A-ASLevel-P2': { maxMarks:68, duration:90, level:'AS-Level', note:'02 Geographical debates' },

  'WJEC-Biology-N/A-ASLevel-P1': { maxMarks:75, duration:90, level:'AS-Level', note:'Component 1: Basic Biochemistry and Cell Organisation' },
  'WJEC-Biology-N/A-ASLevel-P2': { maxMarks:75, duration:90, level:'AS-Level', note:'Component 2: Biodiversity and Physiology of Body Systems' },
  'WJEC-Chemistry-N/A-ASLevel-P1': { maxMarks:80, duration:90, level:'AS-Level', note:'Component 1: The Language of Chemistry, Structure of Matter and Simple Reactions' },
  'WJEC-Chemistry-N/A-ASLevel-P2': { maxMarks:80, duration:90, level:'AS-Level', note:'Component 2: Energy, Rate and Chemistry of Carbon Compounds' },
  'WJEC-Physics-N/A-ASLevel-P1': { maxMarks:75, duration:90, level:'AS-Level', note:'Component 1: Motion, Energy and Matter' },
  'WJEC-Physics-N/A-ASLevel-P2': { maxMarks:75, duration:90, level:'AS-Level', note:'Component 2: Electricity and Light' },
  'WJEC-Mathematics-N/A-ASLevel-P1': { maxMarks:120, duration:150, level:'AS-Level', note:'Unit 1: Pure Mathematics A (WJEC Wales; Eduqas does not offer AS Mathematics)' },
  'WJEC-Mathematics-N/A-ASLevel-P2': { maxMarks:75, duration:105, level:'AS-Level', note:'Unit 2: Applied Mathematics A (Statistics and Mechanics)' },
  'WJEC-Geography-N/A-ASLevel-P1': { maxMarks:120, duration:135, level:'AS-Level', note:'Component 1: Changing Landscapes' },
  'WJEC-Geography-N/A-ASLevel-P2': { maxMarks:80, duration:75, level:'AS-Level', note:'Component 2: Changing Places' },
  'WJEC-English Literature-N/A-ASLevel-P1': { maxMarks:100, duration:120, level:'AS-Level', note:'Component 1: Prose' },
  'WJEC-English Literature-N/A-ASLevel-P2': { maxMarks:100, duration:120, level:'AS-Level', note:'Component 2: Poetry and Drama' },
  'WJEC-History-N/A-ASLevel-P1': { maxMarks:60, duration:90, level:'AS-Level', note:'Unit 1: Period Study (WJEC Wales; Eduqas does not offer AS History)' },
  'WJEC-History-N/A-ASLevel-P2': { maxMarks:60, duration:105, level:'AS-Level', note:'Unit 2: Depth Study: Part 1' },

  // ── Added in the 2027 data pass: figures read from each exam board's own published documents (specification
  // assessment overview / specification at a glance; grade-boundary documents for maximum marks; exam timetables for durations).
  // The comment above each group names the documents it was checked against. Paper numbers follow the board's own numbering.
  // AQA GCSE Combined Science: Trilogy (8464), Specification at a glance
  'AQA-Combined Science: Trilogy-Higher-P1': { maxMarks:70, duration:75 },
  'AQA-Combined Science: Trilogy-Foundation-P1': { maxMarks:70, duration:75 },
  'AQA-Combined Science: Trilogy-Higher-P2': { maxMarks:70, duration:75 },
  'AQA-Combined Science: Trilogy-Foundation-P2': { maxMarks:70, duration:75 },
  'AQA-Combined Science: Trilogy-Higher-P3': { maxMarks:70, duration:75 },
  'AQA-Combined Science: Trilogy-Foundation-P3': { maxMarks:70, duration:75 },
  'AQA-Combined Science: Trilogy-Higher-P4': { maxMarks:70, duration:75 },
  'AQA-Combined Science: Trilogy-Foundation-P4': { maxMarks:70, duration:75 },
  'AQA-Combined Science: Trilogy-Higher-P5': { maxMarks:70, duration:75 },
  'AQA-Combined Science: Trilogy-Foundation-P5': { maxMarks:70, duration:75 },
  'AQA-Combined Science: Trilogy-Higher-P6': { maxMarks:70, duration:75 },
  'AQA-Combined Science: Trilogy-Foundation-P6': { maxMarks:70, duration:75 },
  // AQA GCSE Combined Science: Synergy (8465), Specification at a glance
  'AQA-Combined Science: Synergy-Higher-P1': { maxMarks:100, duration:105 },
  'AQA-Combined Science: Synergy-Foundation-P1': { maxMarks:100, duration:105 },
  'AQA-Combined Science: Synergy-Higher-P2': { maxMarks:100, duration:105 },
  'AQA-Combined Science: Synergy-Foundation-P2': { maxMarks:100, duration:105 },
  'AQA-Combined Science: Synergy-Higher-P3': { maxMarks:100, duration:105 },
  'AQA-Combined Science: Synergy-Foundation-P3': { maxMarks:100, duration:105 },
  'AQA-Combined Science: Synergy-Higher-P4': { maxMarks:100, duration:105 },
  'AQA-Combined Science: Synergy-Foundation-P4': { maxMarks:100, duration:105 },
  // AQA GCSE Computer Science (8525), Specification at a glance
  'AQA-Computer Science-N/A-P1': { maxMarks:90, duration:120 },
  'AQA-Computer Science-N/A-P2': { maxMarks:90, duration:105 },
  // AQA GCSE Economics (8136), Specification at a glance
  'AQA-Economics-N/A-P1': { maxMarks:80, duration:105 },
  'AQA-Economics-N/A-P2': { maxMarks:80, duration:105 },
  // AQA GCSE Engineering (8852), Specification at a glance
  'AQA-Engineering-N/A-P1': { maxMarks:120, duration:120 },
  // AQA GCSE French (8652), Specification at a glance
  'AQA-French-Foundation-P1': { maxMarks:40, duration:35 },
  'AQA-French-Foundation-P2': { maxMarks:50, duration:9, note:'Non-exam speaking test: 7-9 min (Foundation) or 10-12 min (Higher) plus 15 min supervised preparation; duration is the upper limit' },
  'AQA-French-Foundation-P3': { maxMarks:50, duration:45 },
  'AQA-French-Foundation-P4': { maxMarks:50, duration:70 },
  // AQA GCSE German (8662), Specification at a glance
  'AQA-German-Foundation-P1': { maxMarks:40, duration:35 },
  'AQA-German-Foundation-P2': { maxMarks:50, duration:9, note:'Non-exam speaking test: 7-9 min (Foundation) or 10-12 min (Higher) plus 15 min supervised preparation; duration is the upper limit' },
  'AQA-German-Foundation-P3': { maxMarks:50, duration:45 },
  'AQA-German-Foundation-P4': { maxMarks:50, duration:70 },
  // AQA GCSE Spanish (8692), Specification at a glance
  'AQA-Spanish-Foundation-P1': { maxMarks:40, duration:35 },
  'AQA-Spanish-Foundation-P2': { maxMarks:50, duration:9, note:'Non-exam speaking test: 7-9 min (Foundation) or 10-12 min (Higher) plus 15 min supervised preparation; duration is the upper limit' },
  'AQA-Spanish-Foundation-P3': { maxMarks:50, duration:45 },
  'AQA-Spanish-Foundation-P4': { maxMarks:50, duration:70 },
  // AQA GCSE Chinese (Spoken Mandarin) (8673), Specification at a glance
  'AQA-Mandarin Chinese-Foundation-P1': { maxMarks:40, duration:35 },
  'AQA-Mandarin Chinese-Higher-P1': { maxMarks:50, duration:45 },
  'AQA-Mandarin Chinese-Foundation-P2': { maxMarks:60, duration:9, note:'Non-exam speaking test: 7-9 min (Foundation) or 10-12 min (Higher) plus 15 min supervised preparation; duration is the upper limit' },
  'AQA-Mandarin Chinese-Higher-P2': { maxMarks:60, duration:12, note:'Non-exam speaking test: 7-9 min (Foundation) or 10-12 min (Higher) plus 15 min supervised preparation; duration is the upper limit' },
  'AQA-Mandarin Chinese-Foundation-P3': { maxMarks:60, duration:45 },
  'AQA-Mandarin Chinese-Higher-P3': { maxMarks:60, duration:60 },
  'AQA-Mandarin Chinese-Foundation-P4': { maxMarks:50, duration:60 },
  'AQA-Mandarin Chinese-Higher-P4': { maxMarks:60, duration:75 },
  // AQA GCSE Polish (8688), Specification at a glance
  'AQA-Polish-Foundation-P1': { maxMarks:40, duration:35 },
  'AQA-Polish-Higher-P1': { maxMarks:50, duration:45 },
  'AQA-Polish-Foundation-P2': { maxMarks:60, duration:9, note:'Non-exam speaking test: 7-9 min (Foundation) or 10-12 min (Higher) plus 15 min supervised preparation; duration is the upper limit' },
  'AQA-Polish-Higher-P2': { maxMarks:60, duration:12, note:'Non-exam speaking test: 7-9 min (Foundation) or 10-12 min (Higher) plus 15 min supervised preparation; duration is the upper limit' },
  'AQA-Polish-Foundation-P3': { maxMarks:60, duration:45 },
  'AQA-Polish-Higher-P3': { maxMarks:60, duration:60 },
  'AQA-Polish-Foundation-P4': { maxMarks:50, duration:60 },
  'AQA-Polish-Higher-P4': { maxMarks:60, duration:75 },
  // AQA GCSE Urdu (8648), Specification at a glance
  'AQA-Urdu-Foundation-P1': { maxMarks:40, duration:35 },
  'AQA-Urdu-Higher-P1': { maxMarks:50, duration:45 },
  'AQA-Urdu-Foundation-P2': { maxMarks:60, duration:9, note:'Non-exam speaking test: 7-9 min (Foundation) or 10-12 min (Higher) plus 15 min supervised preparation; duration is the upper limit' },
  'AQA-Urdu-Higher-P2': { maxMarks:60, duration:12, note:'Non-exam speaking test: 7-9 min (Foundation) or 10-12 min (Higher) plus 15 min supervised preparation; duration is the upper limit' },
  'AQA-Urdu-Foundation-P3': { maxMarks:60, duration:45 },
  'AQA-Urdu-Higher-P3': { maxMarks:60, duration:60 },
  'AQA-Urdu-Foundation-P4': { maxMarks:50, duration:60 },
  'AQA-Urdu-Higher-P4': { maxMarks:60, duration:75 },
  // AQA AS and A-level English Language (7701/7702) specification, Version 1.2 14 October 2021 (filestore.aqa.org.uk AQA-7701-7702-SP-2015.PDF)
  'AQA-English Language-N/A-Alevel-P1': { maxMarks:100, duration:150, level:'A-Level' },
  'AQA-English Language-N/A-Alevel-P2': { maxMarks:100, duration:150, level:'A-Level' },
  // AQA A-level English Literature A (7712), Specification at a glance
  'AQA-English Literature-N/A-Alevel-P1': { maxMarks:75, duration:180, level:'A-Level' },
  'AQA-English Literature-N/A-Alevel-P2': { maxMarks:75, duration:150, level:'A-Level' },
  // AQA A-level Music (7272), Scheme of assessment
  'AQA-Music-N/A-Alevel-P1': { maxMarks:120, duration:150, level:'A-Level' },
  // AQA A-level Philosophy (7172), Specification at a glance
  'AQA-Philosophy-N/A-Alevel-P1': { maxMarks:100, duration:180, level:'A-Level' },
  'AQA-Philosophy-N/A-Alevel-P2': { maxMarks:100, duration:180, level:'A-Level' },
  // AQA A-level Politics (7152), Specification at a glance
  'AQA-Politics-N/A-Alevel-P1': { maxMarks:77, duration:120, level:'A-Level' },
  'AQA-Politics-N/A-Alevel-P2': { maxMarks:77, duration:120, level:'A-Level' },
  'AQA-Politics-N/A-Alevel-P3': { maxMarks:77, duration:120, level:'A-Level' },
  // AQA A-level Religious Studies (7062), Specification at a glance
  'AQA-Religious Studies-N/A-Alevel-P1': { maxMarks:100, duration:180, level:'A-Level' },
  'AQA-Religious Studies-N/A-Alevel-P2': { maxMarks:100, duration:180, level:'A-Level' },
  // AQA A-level Media Studies (7572), Specification at a glance
  'AQA-Media Studies-N/A-Alevel-P1': { maxMarks:84, duration:120, level:'A-Level' },
  'AQA-Media Studies-N/A-Alevel-P2': { maxMarks:84, duration:120, level:'A-Level' },
  // AQA A-level Accounting (7127), Specification at a glance
  'AQA-Accounting-N/A-Alevel-P1': { maxMarks:120, duration:180, level:'A-Level' },
  'AQA-Accounting-N/A-Alevel-P2': { maxMarks:120, duration:180, level:'A-Level' },
  // AQA A-level Drama and Theatre (7262), Specification at a glance
  'AQA-Drama and Theatre-N/A-Alevel-P1': { maxMarks:80, duration:180, level:'A-Level' },
  // AQA A-level Physical Education (7582), Specification at a glance
  'AQA-Physical Education-N/A-Alevel-P1': { maxMarks:105, duration:120, level:'A-Level' },
  'AQA-Physical Education-N/A-Alevel-P2': { maxMarks:105, duration:120, level:'A-Level' },
  // AQA A-level English Language and Literature (7707), Specification at a glance
  'AQA-English Language & Literature-N/A-Alevel-P1': { maxMarks:100, duration:180, level:'A-Level' },
  'AQA-English Language & Literature-N/A-Alevel-P2': { maxMarks:100, duration:150, level:'A-Level' },
  // AQA A-level Environmental Science (7447), Specification at a glance
  'AQA-Environmental Science-N/A-Alevel-P1': { maxMarks:120, duration:180, level:'A-Level' },
  'AQA-Environmental Science-N/A-Alevel-P2': { maxMarks:120, duration:180, level:'A-Level' },
  // AQA A-level Design and Technology: Product Design (7552), Specification at a glance
  'AQA-Design and Technology: Product Design-N/A-Alevel-P1': { maxMarks:120, duration:150, level:'A-Level' },
  'AQA-Design and Technology: Product Design-N/A-Alevel-P2': { maxMarks:80, duration:90, level:'A-Level' },
  // AQA A-level Further Mathematics (7367) specification, scheme of assessment
  'AQA-Further Mathematics-N/A-Alevel-P3': { maxMarks:100, duration:120, level:'A-Level' },
  // AQA A-level Law (7162), Specification at a glance (aqa.org.uk, read 1 Nov 2026)
  'AQA-Law-N/A-Alevel-P3': { maxMarks:100, duration:120, level:'A-Level', note:'Paper 3: nature of law and the English legal system (25 marks) plus Law of contract OR Human rights (75 marks)' },
  // AQA A-level French (7652), Specification at a glance (aqa.org.uk, read 1 Nov 2026)
  'AQA-French-N/A-Alevel-P3': { maxMarks:60, duration:23, level:'A-Level', note:'Paper 3: Speaking (oral exam), 21-23 minutes including 5 minutes preparation time; duration is the upper limit' },
  // AQA A-level German (7662), Specification at a glance (aqa.org.uk, read 1 Nov 2026)
  'AQA-German-N/A-Alevel-P3': { maxMarks:60, duration:23, level:'A-Level', note:'Paper 3: Speaking (oral exam), 21-23 minutes including 5 minutes preparation time; duration is the upper limit' },
  // AQA A-level Spanish (7692), Specification at a glance (aqa.org.uk, read 1 Nov 2026)
  'AQA-Spanish-N/A-Alevel-P3': { maxMarks:60, duration:23, level:'A-Level', note:'Paper 3: Speaking (oral exam), 21-23 minutes including 5 minutes preparation time; duration is the upper limit' },
  // AQA AS French (7651), Specification at a glance (aqa.org.uk, read 1 Nov 2026)
  'AQA-French-N/A-ASLevel-P3': { maxMarks:60, duration:14, level:'AS-Level', note:'Paper 3: Speaking (oral exam), 12-14 minutes; students also study the stimulus cards for 15 minutes beforehand (not included); duration is the upper limit' },
  // AQA AS German (7661), Specification at a glance (aqa.org.uk, read 1 Nov 2026)
  'AQA-German-N/A-ASLevel-P3': { maxMarks:60, duration:14, level:'AS-Level', note:'Paper 3: Speaking (oral exam), 12-14 minutes; students also study the stimulus cards for 15 minutes beforehand (not included); duration is the upper limit' },
  // AQA AS Spanish (7691), Specification at a glance (aqa.org.uk, read 1 Nov 2026)
  'AQA-Spanish-N/A-ASLevel-P3': { maxMarks:60, duration:14, level:'AS-Level', note:'Paper 3: Speaking (oral exam), 12-14 minutes; students also study the stimulus cards for 15 minutes beforehand (not included); duration is the upper limit' },
  // CCEA GCE Geography (2018) Raw to Uniform Mark Boundaries (ASA2) Summer 2026 (maximum raw marks AS 1 75, AS 2 75, AS 3 60, A2 1 70, A2 2 70, A2 3 60) and the CCEA Summer 2027 GCE examination timetable (durations) (AS 1 1 h 15, AS 2 1 h 15, A2 1 1 h 30, A2 2 1 h 30)
  'CCEA-Geography-N/A-ASLevel-P1': { maxMarks:75, duration:75, level:'AS-Level', note:'AS 1 (SGG11)' },
  'CCEA-Geography-N/A-ASLevel-P2': { maxMarks:75, duration:75, level:'AS-Level', note:'AS 2 (SGG21)' },
  'CCEA-Geography-N/A-Alevel-P1': { maxMarks:75, duration:75, level:'A-Level', note:'AS 1 (SGG11)' },
  'CCEA-Geography-N/A-Alevel-P2': { maxMarks:75, duration:75, level:'A-Level', note:'AS 2 (SGG21)' },
  'CCEA-Geography-N/A-Alevel-P3': { maxMarks:70, duration:90, level:'A-Level', note:'A2 1 (AGG11)' },
  'CCEA-Geography-N/A-Alevel-P4': { maxMarks:70, duration:90, level:'A-Level', note:'A2 2 (AGG21)' },
  // CCEA GCE Mathematics (2018) Raw to Uniform Mark Boundaries (ASA2) Summer 2025 (maximum raw marks 100, 70, 150 and 100 for AS 1, AS 2, A2 1 and A2 2) and the CCEA Summer 2027 GCE examination timetable (durations) (SMT11 1 h 45, SMT21 1 h 15, AMT11 2 h 30, AMT21 1 h 30)
  'CCEA-Mathematics-N/A-ASLevel-P1': { maxMarks:100, duration:105, level:'AS-Level', note:'AS 1 (SMT11)' },
  'CCEA-Mathematics-N/A-ASLevel-P2': { maxMarks:70, duration:75, level:'AS-Level', note:'AS 2 (SMT21)' },
  'CCEA-Mathematics-N/A-Alevel-P1': { maxMarks:100, duration:105, level:'A-Level', note:'AS 1 (SMT11)' },
  'CCEA-Mathematics-N/A-Alevel-P2': { maxMarks:70, duration:75, level:'A-Level', note:'AS 2 (SMT21)' },
  'CCEA-Mathematics-N/A-Alevel-P3': { maxMarks:150, duration:150, level:'A-Level', note:'A2 1 (AMT11)' },
  'CCEA-Mathematics-N/A-Alevel-P4': { maxMarks:100, duration:90, level:'A-Level', note:'A2 2 (AMT21)' },
  // CCEA GCE Chemistry (2016) Raw to Uniform Mark Boundaries (ASA2) Summer 2026 (maximum raw marks AS 1 90, AS 2 90, AS 3 80, A2 1 110; the A2 2 and A2 3 maxima could not be read) and the CCEA Summer 2027 GCE examination timetable (durations) (SCH14 1 h 30, SCH24 1 h 30, ACH14 2 h)
  'CCEA-Chemistry-N/A-ASLevel-P1': { maxMarks:90, duration:90, level:'AS-Level', note:'AS 1 (SCH14)' },
  'CCEA-Chemistry-N/A-ASLevel-P2': { maxMarks:90, duration:90, level:'AS-Level', note:'AS 2 (SCH24)' },
  'CCEA-Chemistry-N/A-Alevel-P1': { maxMarks:90, duration:90, level:'A-Level', note:'AS 1 (SCH14)' },
  'CCEA-Chemistry-N/A-Alevel-P2': { maxMarks:90, duration:90, level:'A-Level', note:'AS 2 (SCH24)' },
  'CCEA-Chemistry-N/A-Alevel-P3': { maxMarks:110, duration:120, level:'A-Level', note:'A2 1 (ACH14)' },
  // CCEA GCE Physics (2016) Raw to Uniform Mark Boundaries Summer 2025 (maximum raw marks AS 1 100, AS 2 100, AS 3 90, A2 1 100; the A2 2 and A2 3 maxima could not be read) and the CCEA Summer 2027 GCE examination timetable (durations) (SPH11 1 h 45, SPH21 1 h 45, APH11 2 h)
  'CCEA-Physics-N/A-ASLevel-P1': { maxMarks:100, duration:105, level:'AS-Level', note:'AS 1 (SPH11)' },
  'CCEA-Physics-N/A-ASLevel-P2': { maxMarks:100, duration:105, level:'AS-Level', note:'AS 2 (SPH21)' },
  'CCEA-Physics-N/A-Alevel-P1': { maxMarks:100, duration:105, level:'A-Level', note:'AS 1 (SPH11)' },
  'CCEA-Physics-N/A-Alevel-P2': { maxMarks:100, duration:105, level:'A-Level', note:'AS 2 (SPH21)' },
  'CCEA-Physics-N/A-Alevel-P3': { maxMarks:100, duration:120, level:'A-Level', note:'A2 1 (APH11)' },
  // CCEA GCSE English Language (2017) Raw to Uniform Mark Boundaries Summer 2025 (Max row: Unit 1 150 raw/120 UMS, Unit 2 60/80, Unit 3 60/80, Unit 4 150/120; the UMS maxima match GEN1 to GEN4 in the CCEA GCSE unit-level boundaries Summer 2026) and the CCEA Summer 2027 GCSE examination timetable (durations) (GEN11 and GEN41 are 1 h 45; Units 2 and 3 are internally assessed)
  'CCEA-English Language-N/A-P4': { maxMarks:150, duration:105, note:'Unit 4 Personal or Creative Writing (GEN41); Units 2 and 3 are internally assessed' },
  // CCEA GCSE Technology and Design (2017) Raw to Uniform Mark Boundaries Summer 2019 (Max row: Unit 1 100 raw/75 UMS; Unit 2 Options A, B and C 100/75 each; Unit 3 100/150; the UMS maxima match GTY1 to GTY3 in the CCEA GCSE unit-level boundaries Summer 2026) and the CCEA Summer 2027 GCSE examination timetable (durations) (GTY11 and GTY21 to GTY23 are 1 h 30)
  'CCEA-Technology and Design-N/A-P1': { maxMarks:100, duration:90, note:'Unit 1 Core Content (GTY11)' },
  'CCEA-Technology and Design-N/A-P2': { maxMarks:100, duration:90, note:'Unit 2 Option A, B or C (GTY21 to GTY23): one option is taken' },
  // GCSE Statistics 1ST0: Pearson Edexcel GCSE (9-1) Notional Component Grade Boundaries June 2024 (maximum marks) and Summer 2027 Examination Timetable FINAL (durations)
  'Edexcel-Statistics-Higher-P1': { maxMarks:80, duration:90 },
  'Edexcel-Statistics-Foundation-P1': { maxMarks:80, duration:90 },
  'Edexcel-Statistics-Higher-P2': { maxMarks:80, duration:90 },
  'Edexcel-Statistics-Foundation-P2': { maxMarks:80, duration:90 },
  // A level Economics A 9EC0 (Economics B 9EB0 has identical marks and times): Pearson Edexcel GCE AS/A Level Notional Component Grade Boundaries June 2024 (maximum marks) and Summer 2027 Examination Timetable FINAL (durations)
  'Edexcel-Economics-N/A-Alevel-P1': { maxMarks:100, duration:120, level:'A-Level' },
  'Edexcel-Economics-N/A-Alevel-P2': { maxMarks:100, duration:120, level:'A-Level' },
  'Edexcel-Economics-N/A-Alevel-P3': { maxMarks:100, duration:120, level:'A-Level' },
  // Pearson Edexcel A level Further Mathematics 9FM0 specification (Qualification at a glance: Papers 1-2 core 75 marks 1 h 30 each; students take two of the option papers 3A-3D / 4A-4D, each 75 marks 1 h 30); Pearson Edexcel GCE AS/A Level Notional Component Grade Boundaries June 2024 (maximum marks) and Summer 2027 Examination Timetable FINAL (durations)
  'Edexcel-Further Mathematics-N/A-Alevel-P3': { maxMarks:75, duration:90, level:'A-Level', note:'Option paper (3A-3D or 4A-4D); students take two option papers, each 75 marks, 1 h 30' },
  'Edexcel-Further Mathematics-N/A-Alevel-P4': { maxMarks:75, duration:90, level:'A-Level', note:'Second option paper (3A-3D or 4A-4D), 75 marks, 1 h 30' },
  // A level Statistics 9ST0: Pearson Edexcel GCE AS/A Level Notional Component Grade Boundaries June 2024 (maximum marks) and Summer 2027 Examination Timetable FINAL (durations)
  'Edexcel-Statistics-N/A-Alevel-P1': { maxMarks:80, duration:120, level:'A-Level', note:'Data and probability' },
  'Edexcel-Statistics-N/A-Alevel-P2': { maxMarks:80, duration:120, level:'A-Level', note:'Statistical inference' },
  'Edexcel-Statistics-N/A-Alevel-P3': { maxMarks:80, duration:120, level:'A-Level', note:'Statistics in practice' },
  // Pearson Edexcel AS Further Mathematics 8FM0 specification (Paper 1 Core Pure and Paper 2 options: 80 marks, 1 h 40 min each); Pearson Edexcel GCE AS/A Level Notional Component Grade Boundaries June 2024 (maximum marks) and Summer 2027 Examination Timetable FINAL (durations)
  'Edexcel-Further Mathematics-N/A-ASLevel-P1': { maxMarks:80, duration:100, level:'AS-Level', note:'Core Pure Mathematics' },
  'Edexcel-Further Mathematics-N/A-ASLevel-P2': { maxMarks:80, duration:100, level:'AS-Level', note:'Further Mathematics options (2A-2K)' },
  // Pearson Edexcel GCSE (9-1) Geography A (1GA0) specification Issue 5, September 2025, Qualification at a glance (Paper 1 94 marks 1 h 45; Paper 2 94 marks 1 h 30; Paper 3 64 marks 1 h 30)
  'Edexcel-Geography-N/A-P1': { maxMarks:94, duration:105, note:'Geography A (1GA0) figures; Geography B (1GB0) has the same marks but Paper 1 is 1 h 30 and Paper 2 is 1 h 45' },
  'Edexcel-Geography-N/A-P2': { maxMarks:94, duration:90, note:'Geography A (1GA0) figures; Geography B (1GB0) has the same marks but Paper 1 is 1 h 30 and Paper 2 is 1 h 45' },
  'Edexcel-Geography-N/A-P3': { maxMarks:64, duration:90 },
  // Pearson Edexcel GCSE (9-1) Geography B (1GB0): Notional Component Grade Boundaries June 2024 (94/94/64 marks) and Summer 2027 FINAL timetable (1 h 30 / 1 h 45 / 1 h 30)
  'Edexcel-Geography B-N/A-P1': { maxMarks:94, duration:90 },
  'Edexcel-Geography B-N/A-P2': { maxMarks:94, duration:105 },
  'Edexcel-Geography B-N/A-P3': { maxMarks:64, duration:90 },
  // Pearson Edexcel GCSE (9-1) Religious Studies A (1RA0) specification Issue 2, January 2024, Qualification at a glance (Paper 1 102 marks 1 h 45; Papers 2, 3 and 4 each 51 marks 50 min); grade boundaries June 2024 and Summer 2027 timetable agree
  'Edexcel-Religious Studies-N/A-P1': { maxMarks:102, duration:105, note:'Area of Study 1: Study of Religion (1RA0/1A-1C)' },
  'Edexcel-Religious Studies-N/A-P2': { maxMarks:51, duration:50, note:'Area of Study 2: Study of Second Religion (1RA0/2A-2G)' },
  'Edexcel-Religious Studies-N/A-P3': { maxMarks:51, duration:50, note:'Area of Study 3: Philosophy and Ethics (1RA0/3A-3C); students sit Paper 3 or Paper 4, not both' },
  'Edexcel-Religious Studies-N/A-P4': { maxMarks:51, duration:50, note:'Area of Study 4: Textual Studies (1RA0/4A-4B); students sit Paper 3 or Paper 4, not both' },
  'Edexcel-Religious Studies A-N/A-P3': { maxMarks:51, duration:50, note:'Area of Study 3: Philosophy and Ethics (1RA0/3A-3C); students sit Paper 3 or Paper 4, not both' },
  'Edexcel-Religious Studies A-N/A-P4': { maxMarks:51, duration:50, note:'Area of Study 4: Textual Studies (1RA0/4A-4B); students sit Paper 3 or Paper 4, not both' },
  // Pearson Edexcel GCSE (9-1) Religious Studies B (1RB0) specification Issue 2, January 2024, Qualification at a glance (three papers, each 102 marks, 1 h 45; students sit two)
  'Edexcel-Religious Studies B-N/A-P1': { maxMarks:102, duration:105, note:'Area of Study 1: Religion and Ethics' },
  'Edexcel-Religious Studies B-N/A-P2': { maxMarks:102, duration:105, note:'Area of Study 2: Religion, Peace and Conflict' },
  'Edexcel-Religious Studies B-N/A-P3': { maxMarks:102, duration:105, note:'Area of Study 3: Religion, Philosophy and Social Justice' },
  // Pearson Edexcel Advanced GCE in Arabic (9AA0) specification Issue 1, April 2018, Qualification at a glance (80/110/60 marks; 2 h 30 / 2 h 40 / 2 h 15); grade boundaries June 2024 and Summer 2027 timetable agree
  'Edexcel-Arabic-N/A-Alevel-P1': { maxMarks:80, duration:150, level:'A-Level', note:'Translation into English, reading comprehension and writing (research question) in Arabic' },
  'Edexcel-Arabic-N/A-Alevel-P2': { maxMarks:110, duration:160, level:'A-Level', note:'Translation into Arabic and written response to works' },
  'Edexcel-Arabic-N/A-Alevel-P3': { maxMarks:60, duration:135, level:'A-Level', note:'Listening, reading and writing in Arabic' },
  // Pearson Edexcel Advanced GCE in Chinese (9CN0) specification Issue 5, Qualification at a glance (80/120/72 marks); Paper 1 and 2 durations agree with the Summer 2027 timetable
  'Edexcel-Mandarin Chinese-N/A-Alevel-P1': { maxMarks:80, duration:120, level:'A-Level', note:'Listening, reading and translation' },
  'Edexcel-Mandarin Chinese-N/A-Alevel-P2': { maxMarks:120, duration:160, level:'A-Level', note:'Written response to works and translation' },
  'Edexcel-Mandarin Chinese-N/A-Alevel-P3': { maxMarks:72, duration:23, level:'A-Level', note:'Non-exam speaking test (9CN0/03M or 03C): total assessment time 21-23 minutes including 5 minutes formal preparation; duration is the upper limit' },
  // OCR GCSE Gateway Science Biology A (J247) Specification at a glance; OCR GCSE grade boundaries June 2024 (J247-J249 Gateway A and J257-J259 Twenty First Century B, 90 marks per paper); OCR June 2027 exam timetable (1 h 45 min)
  'OCR-Biology-Higher-P1': { maxMarks:90, duration:105 },
  'OCR-Biology-Foundation-P1': { maxMarks:90, duration:105 },
  'OCR-Biology-Higher-P2': { maxMarks:90, duration:105 },
  'OCR-Biology-Foundation-P2': { maxMarks:90, duration:105 },
  // OCR GCSE Gateway Science Chemistry A (J248) Specification at a glance; OCR GCSE grade boundaries June 2024 (J247-J249 Gateway A and J257-J259 Twenty First Century B, 90 marks per paper); OCR June 2027 exam timetable (1 h 45 min)
  'OCR-Chemistry-Higher-P1': { maxMarks:90, duration:105 },
  'OCR-Chemistry-Foundation-P1': { maxMarks:90, duration:105 },
  'OCR-Chemistry-Higher-P2': { maxMarks:90, duration:105 },
  'OCR-Chemistry-Foundation-P2': { maxMarks:90, duration:105 },
  // OCR GCSE Gateway Science Physics A (J249) Specification at a glance; OCR GCSE grade boundaries June 2024 (J247-J249 Gateway A and J257-J259 Twenty First Century B, 90 marks per paper); OCR June 2027 exam timetable (1 h 45 min)
  'OCR-Physics-Higher-P1': { maxMarks:90, duration:105 },
  'OCR-Physics-Foundation-P1': { maxMarks:90, duration:105 },
  'OCR-Physics-Higher-P2': { maxMarks:90, duration:105 },
  'OCR-Physics-Foundation-P2': { maxMarks:90, duration:105 },
  // OCR GCSE Latin (J282) specification, Version 2.0 (June 2026), assessment overview; OCR June 2027 timetable
  'OCR-Latin-N/A-P1': { maxMarks:100, duration:90 },
  'OCR-Latin-N/A-P2': { maxMarks:50, duration:60, note:'Candidates sit two of the five literature components J282/02-06; each is 50 marks, 1 h' },
  'OCR-Latin-N/A-P3': { maxMarks:50, duration:60, note:'Second literature component (J282/02-06); each is 50 marks, 1 h' },
  // OCR GCSE History B, Schools History Project (J411): grade boundaries June 2024 (80/50/80 marks); June 2027 timetable (1 h 45 min / 1 h / 1 h 45 min)
  'OCR-History-N/A-P1': { maxMarks:80, duration:105, note:'J411/11-19 British history: thematic study and British depth study' },
  'OCR-History-N/A-P2': { maxMarks:50, duration:60, note:'J411/21 History around us' },
  'OCR-History-N/A-P3': { maxMarks:80, duration:105, note:'J411/31-39 World history: period study and world depth study' },
  // OCR A Level Biology A (H420) Specification at a glance; OCR AS and A Level grade boundaries June 2024 (maximum mark per component); OCR June 2027 exam timetable (duration)
  'OCR-Biology-N/A-Alevel-P1': { maxMarks:100, duration:135, level:'A-Level' },
  'OCR-Biology-N/A-Alevel-P2': { maxMarks:100, duration:135, level:'A-Level' },
  'OCR-Biology-N/A-Alevel-P3': { maxMarks:70, duration:90, level:'A-Level' },
  // OCR A Level Chemistry A (H432) Specification at a glance; OCR AS and A Level grade boundaries June 2024 (maximum mark per component); OCR June 2027 exam timetable (duration)
  'OCR-Chemistry-N/A-Alevel-P1': { maxMarks:100, duration:135, level:'A-Level' },
  'OCR-Chemistry-N/A-Alevel-P2': { maxMarks:100, duration:135, level:'A-Level' },
  'OCR-Chemistry-N/A-Alevel-P3': { maxMarks:70, duration:90, level:'A-Level' },
  // OCR A Level Physics A (H556) Specification at a glance; OCR AS and A Level grade boundaries June 2024 (maximum mark per component); OCR June 2027 exam timetable (duration)
  'OCR-Physics-N/A-Alevel-P1': { maxMarks:100, duration:135, level:'A-Level' },
  'OCR-Physics-N/A-Alevel-P2': { maxMarks:100, duration:135, level:'A-Level' },
  'OCR-Physics-N/A-Alevel-P3': { maxMarks:70, duration:90, level:'A-Level' },
  // OCR A Level Mathematics A (H240) Specification at a glance (3 x 100 marks, 2 h); OCR AS and A Level grade boundaries June 2024 (maximum mark per component); OCR June 2027 exam timetable (duration)
  'OCR-Mathematics-N/A-Alevel-P1': { maxMarks:100, duration:120, level:'A-Level' },
  'OCR-Mathematics-N/A-Alevel-P2': { maxMarks:100, duration:120, level:'A-Level' },
  'OCR-Mathematics-N/A-Alevel-P3': { maxMarks:100, duration:120, level:'A-Level' },
  // OCR A Level Further Mathematics A (H245) Specification at a glance (all six papers 75 marks, 1 h 30); OCR AS and A Level grade boundaries June 2024 (maximum mark per component); OCR June 2027 exam timetable (duration)
  'OCR-Further Mathematics-N/A-Alevel-P1': { maxMarks:75, duration:90, level:'A-Level', note:'Y540 Pure core 1' },
  'OCR-Further Mathematics-N/A-Alevel-P2': { maxMarks:75, duration:90, level:'A-Level', note:'Y541 Pure core 2' },
  'OCR-Further Mathematics-N/A-Alevel-P3': { maxMarks:75, duration:90, level:'A-Level', note:'Option paper (Y542-Y545); candidates take two option papers, each 75 marks, 1 h 30' },
  'OCR-Further Mathematics-N/A-Alevel-P4': { maxMarks:75, duration:90, level:'A-Level', note:'Second option paper (Y542-Y545), 75 marks, 1 h 30' },
  // OCR A Level History A (H505) Specification at a glance (50/30/80 marks); OCR AS and A Level grade boundaries June 2024 (maximum mark per component); OCR June 2027 exam timetable (duration)
  'OCR-History-N/A-Alevel-P1': { maxMarks:50, duration:90, level:'A-Level', note:'Unit group 1: British period study and enquiry' },
  'OCR-History-N/A-Alevel-P2': { maxMarks:30, duration:60, level:'A-Level', note:'Unit group 2: Non-British period study' },
  'OCR-History-N/A-Alevel-P3': { maxMarks:80, duration:150, level:'A-Level', note:'Unit group 3: Thematic study and historical interpretations' },
  // OCR A Level Latin (H443) assessment overview (specification, Version 2.0 June 2026 for Classical Greek); OCR AS and A Level grade boundaries June 2024 (maximum mark per component); OCR June 2027 exam timetable (duration)
  'OCR-Latin-N/A-Alevel-P1': { maxMarks:100, duration:105, level:'A-Level', note:'01 Unseen translation' },
  'OCR-Latin-N/A-Alevel-P2': { maxMarks:50, duration:75, level:'A-Level', note:'02 Prose composition or comprehension' },
  'OCR-Latin-N/A-Alevel-P3': { maxMarks:75, duration:120, level:'A-Level', note:'03 Prose literature' },
  'OCR-Latin-N/A-Alevel-P4': { maxMarks:75, duration:120, level:'A-Level', note:'04 Verse literature' },
  // OCR A Level Classical Greek (H444) assessment overview (specification, Version 2.0 June 2026 for Classical Greek); OCR AS and A Level grade boundaries June 2024 (maximum mark per component); OCR June 2027 exam timetable (duration)
  'OCR-Classical Greek-N/A-Alevel-P1': { maxMarks:100, duration:105, level:'A-Level', note:'01 Unseen translation' },
  'OCR-Classical Greek-N/A-Alevel-P2': { maxMarks:50, duration:75, level:'A-Level', note:'02 Prose composition or comprehension' },
  'OCR-Classical Greek-N/A-Alevel-P3': { maxMarks:75, duration:120, level:'A-Level', note:'03 Prose literature' },
  'OCR-Classical Greek-N/A-Alevel-P4': { maxMarks:75, duration:120, level:'A-Level', note:'04 Verse literature' },
  // OCR AS Level Mathematics A (H230) specification Version 2.5 (February 2024), assessment overview (2 x 75 marks, 1 h 30)
  'OCR-Mathematics-N/A-ASLevel-P1': { maxMarks:75, duration:90, level:'AS-Level' },
  'OCR-Mathematics-N/A-ASLevel-P2': { maxMarks:75, duration:90, level:'AS-Level' },
  // OCR AS Level Further Mathematics A (H235) Specification at a glance (all papers 60 marks, 1 h 15); OCR AS and A Level grade boundaries June 2024 (maximum mark per component); OCR June 2027 exam timetable (duration)
  'OCR-Further Mathematics-N/A-ASLevel-P1': { maxMarks:60, duration:75, level:'AS-Level', note:'Y531 Pure core 1' },
  'OCR-Further Mathematics-N/A-ASLevel-P2': { maxMarks:60, duration:75, level:'AS-Level', note:'Option paper (Y532-Y535); candidates take two option papers, each 60 marks, 1 h 15' },
  'OCR-Further Mathematics-N/A-ASLevel-P3': { maxMarks:60, duration:75, level:'AS-Level', note:'Second option paper (Y532-Y535), 60 marks, 1 h 15' },
  // OCR AS Level Latin (H043) Specification at a glance; OCR AS and A Level grade boundaries June 2024 (maximum mark per component); OCR June 2027 exam timetable (duration)
  'OCR-Latin-N/A-ASLevel-P1': { maxMarks:80, duration:90, level:'AS-Level', note:'01 Language' },
  'OCR-Latin-N/A-ASLevel-P2': { maxMarks:80, duration:120, level:'AS-Level', note:'02 Literature' },
  // OCR AS Level Classical Greek (H044) specification Version 2.1 (July 2026), assessment overview; OCR AS and A Level grade boundaries June 2024 (maximum mark per component); OCR June 2027 exam timetable (duration)
  'OCR-Classical Greek-N/A-ASLevel-P1': { maxMarks:80, duration:90, level:'AS-Level', note:'01 Language' },
  'OCR-Classical Greek-N/A-ASLevel-P2': { maxMarks:80, duration:120, level:'AS-Level', note:'02 Literature' },
  // OCR GCSE History B, Schools History Project (J411): grade boundaries June 2024 (80/50/80 marks); June 2027 timetable (1 h 45 min / 1 h / 1 h 45 min)
  'OCR-History B-N/A-P1': { maxMarks:80, duration:105, note:'J411/11-19 British history: thematic study and British depth study' },
  'OCR-History B-N/A-P2': { maxMarks:50, duration:60, note:'J411/21 History around us' },
  'OCR-History B-N/A-P3': { maxMarks:80, duration:105, note:'J411/31-39 World history: period study and world depth study' },
  // WJEC GCSE Biology (Wales, 3400) specification Version 2 January 2019, Summary of assessment (Unit 1 and Unit 2 each 80 marks, written, 1 h 45, tiered; Unit 3 practical 30 marks); Summer 2027 Wales and Eduqas GCSE FINAL timetable (version 2) lists both units at 1 h 45 for Foundation and Higher
  'WJEC-Biology-Foundation-P1': { maxMarks:80, duration:105, note:'WJEC (Wales) Unit 1: Cells, Organ Systems and Ecosystems' },
  'WJEC-Biology-Foundation-P2': { maxMarks:80, duration:105, note:'WJEC (Wales) Unit 2: Variation, Homeostasis and Micro-organisms' },
  // WJEC GCSE Chemistry (Wales, 3410) specification Version 2 March 2019, Summary of assessment (Unit 1 and Unit 2 each 80 marks, written, 1 h 45, tiered; Unit 3 practical 30 marks); Summer 2027 Wales and Eduqas GCSE FINAL timetable (version 2) lists both units at 1 h 45 for Foundation and Higher
  'WJEC-Chemistry-Foundation-P1': { maxMarks:80, duration:105, note:'WJEC (Wales) Unit 1: Chemical Substances, Reactions and Essential Resources' },
  'WJEC-Chemistry-Foundation-P2': { maxMarks:80, duration:105, note:'WJEC (Wales) Unit 2: Chemical Bonding, Application of Chemical Reactions and Organic Chemistry' },
  // WJEC GCSE Physics (Wales, 3420) specification Version 2 March 2019, Summary of assessment (Unit 1 and Unit 2 each 80 marks, written, 1 h 45, tiered; Unit 3 practical 30 marks); Summer 2027 Wales and Eduqas GCSE FINAL timetable (version 2) lists both units at 1 h 45 for Foundation and Higher
  'WJEC-Physics-Foundation-P1': { maxMarks:80, duration:105, note:'WJEC (Wales) Unit 1: Electricity, Energy and Waves' },
  'WJEC-Physics-Foundation-P2': { maxMarks:80, duration:105, note:'WJEC (Wales) Unit 2: Forces, Space and Radioactivity' },
  // Eduqas GCSE Grade Points June 2025 (C500U10 100 marks, C500U20 80 marks) and Summer 2027 Wales and Eduqas GCSE FINAL timetable (version 2) (1 h 45; 2 h on screen)
  'WJEC-Computer Science-N/A-P1': { maxMarks:100, duration:105, note:'Component 1: Understanding Computer Science' },
  'WJEC-Computer Science-N/A-P2': { maxMarks:80, duration:120, note:'Component 2: Computational Thinking and Programming (on screen)' },
  // Eduqas GCSE Grade Points June 2025 (C112U10 100 marks, C112U20 76, C112U30 76) and Summer 2027 Wales and Eduqas GCSE FINAL timetable (version 2) (1 h 45, 1 h 30, 1 h 30); specification Version 2 January 2019 (96/72/72 marks plus 4 SPaG marks each)
  'WJEC-Geography-N/A-P3': { maxMarks:76, duration:90, note:'Component 3: Applied Fieldwork Enquiry' },
  'WJEC-Geography B-N/A-P1': { maxMarks:100, duration:105, note:'Component 1: Investigating Geographical Issues' },
  'WJEC-Geography B-N/A-P2': { maxMarks:76, duration:90, note:'Component 2: Problem Solving Geography' },
  'WJEC-Geography B-N/A-P3': { maxMarks:76, duration:90, note:'Component 3: Applied Fieldwork Enquiry' },
  // Eduqas GCSE Grade Points June 2025 (C111U10 88 marks, C111U20 88, C111U30 76) and Summer 2027 Wales and Eduqas GCSE FINAL timetable (version 2) (1 h 30 each)
  'WJEC-Geography A-N/A-P1': { maxMarks:88, duration:90, note:'Component 1: Changing Physical and Human Landscapes' },
  'WJEC-Geography A-N/A-P2': { maxMarks:88, duration:90, note:'Component 2: Environmental and Development Issues' },
  'WJEC-Geography A-N/A-P3': { maxMarks:76, duration:90, note:'Component 3: Applied Fieldwork Enquiry' },
  // Eduqas GCE A Level Grade Points June 2025 (A400U10, A400U20, A400U30 each 100 marks) and Summer 2027 Wales and Eduqas AS and A level FINAL timetable (2 h each)
  'WJEC-Biology-N/A-Alevel-P1': { maxMarks:100, duration:120, level:'A-Level', note:'Component 1: Energy for Life' },
  'WJEC-Biology-N/A-Alevel-P2': { maxMarks:100, duration:120, level:'A-Level', note:'Component 2: Continuity of Life' },
  'WJEC-Biology-N/A-Alevel-P3': { maxMarks:100, duration:120, level:'A-Level', note:'Component 3: Requirements for Life' },
  // Eduqas GCE A Level Grade Points June 2025 (A410U10 120 marks, A410U20 120, A410U30 60) and Summer 2027 Wales and Eduqas AS and A level FINAL timetable (2 h 30, 2 h 30, 1 h 15)
  'WJEC-Chemistry-N/A-Alevel-P1': { maxMarks:120, duration:150, level:'A-Level', note:'Component 1: Physical and Inorganic Chemistry' },
  'WJEC-Chemistry-N/A-Alevel-P2': { maxMarks:120, duration:150, level:'A-Level', note:'Component 2: Organic Chemistry and Analysis' },
  'WJEC-Chemistry-N/A-Alevel-P3': { maxMarks:60, duration:75, level:'A-Level', note:'Component 3: Chemistry in Practice' },
  // Eduqas GCE A Level Grade Points June 2025 (A420U10 100 marks, A420U20 100, A420U30 120) and Summer 2027 Wales and Eduqas AS and A level FINAL timetable (2 h 15, 2 h, 2 h 15)
  'WJEC-Physics-N/A-Alevel-P1': { maxMarks:100, duration:135, level:'A-Level', note:'Component 1: Newtonian Physics' },
  'WJEC-Physics-N/A-Alevel-P2': { maxMarks:100, duration:120, level:'A-Level', note:'Component 2: Electricity and the Universe' },
  'WJEC-Physics-N/A-Alevel-P3': { maxMarks:120, duration:135, level:'A-Level', note:'Component 3: Light, Nuclei and Options' },
  // Eduqas GCE A Level Grade Points June 2025 (A720U10 120 marks, A720U20 120, A720U30 80) and Summer 2027 Wales and Eduqas AS and A level FINAL timetable (2 h each)
  'WJEC-English Literature-N/A-Alevel-P1': { maxMarks:120, duration:120, level:'A-Level', note:'Component 1: Poetry' },
  'WJEC-English Literature-N/A-Alevel-P2': { maxMarks:120, duration:120, level:'A-Level', note:'Component 2: Drama' },
  'WJEC-English Literature-N/A-Alevel-P3': { maxMarks:80, duration:120, level:'A-Level', note:'Component 3: Unseen Texts' },
  // Eduqas GCE A Level Grade Points June 2025 (A670U10 120 marks, A670U20 100) and Summer 2027 Wales and Eduqas AS and A level FINAL timetable (2 h 30 each)
  'WJEC-Film Studies-N/A-Alevel-P1': { maxMarks:120, duration:150, level:'A-Level', note:'Component 1: Varieties of Film and Filmmaking' },
  'WJEC-Film Studies-N/A-Alevel-P2': { maxMarks:100, duration:150, level:'A-Level', note:'Component 2: Global Filmmaking Perspectives' },
  // Eduqas GCE A Level Grade Points June 2025 (A110U10 82 marks, A110U20 110, A110U30 128) and Summer 2027 Wales and Eduqas AS and A level FINAL timetable (1 h 45, 2 h, 2 h 15)
  'WJEC-Geography-N/A-Alevel-P1': { maxMarks:82, duration:105, level:'A-Level', note:'Component 1: Changing Landscapes and Changing Places' },
  'WJEC-Geography-N/A-Alevel-P2': { maxMarks:110, duration:120, level:'A-Level', note:'Component 2: Global Systems and Global Governance' },
  'WJEC-Geography-N/A-Alevel-P3': { maxMarks:128, duration:135, level:'A-Level', note:'Component 3: Contemporary Themes in Geography' },
  // WJEC GCE AS/A Level Mathematics specification (Qualifications Wales approved, from 2017), Summary of assessment (Unit 1 120 marks 2 h 30; Unit 2 75 marks 1 h 45; Unit 3 120 marks 2 h 30; Unit 4 80 marks 1 h 45); Summer 2027 Wales and Eduqas AS and A level FINAL timetable agrees
  'WJEC-Mathematics-N/A-Alevel-P1': { maxMarks:120, duration:150, level:'A-Level', note:'AS Unit 1: Pure Mathematics A (WJEC Wales; Eduqas does not offer A level Mathematics)' },
  'WJEC-Mathematics-N/A-Alevel-P2': { maxMarks:75, duration:105, level:'A-Level', note:'AS Unit 2: Applied Mathematics A' },
  'WJEC-Mathematics-N/A-Alevel-P3': { maxMarks:120, duration:150, level:'A-Level', note:'A2 Unit 3: Pure Mathematics B' },
  'WJEC-Mathematics-N/A-Alevel-P4': { maxMarks:80, duration:105, level:'A-Level', note:'A2 Unit 4: Applied Mathematics B' },
  // WJEC GCE AS/A Level History specification Version 2 March 2019, Summary of assessment (Unit 1 Period Study 1 h 30; Unit 2 Depth Study: Part 1 1 h 45; Unit 3 Breadth Study 1 h 45; Unit 4 Depth Study: Part 2 1 h 45; each 60 marks); Summer 2027 Wales and Eduqas AS and A level FINAL timetable agrees
  'WJEC-History-N/A-Alevel-P1': { maxMarks:60, duration:90, level:'A-Level', note:'AS Unit 1: Period Study (WJEC Wales; Eduqas does not offer A level History)' },
  'WJEC-History-N/A-Alevel-P2': { maxMarks:60, duration:105, level:'A-Level', note:'AS Unit 2: Depth Study: Part 1' },
  'WJEC-History-N/A-Alevel-P3': { maxMarks:60, duration:105, level:'A-Level', note:'A2 Unit 3: Breadth Study' },
  'WJEC-History-N/A-Alevel-P4': { maxMarks:60, duration:105, level:'A-Level', note:'A2 Unit 4: Depth Study: Part 2' },
}

// ── GRADE BOUNDARIES ─────────────────────────────────────────────────────────
// GCSE:    [G9, G8, G7, G6, G5, G4, G3, G2, G1]  — whole-qualification marks, null where the tier awards no such grade
// A-Level: [A*, A,  B,  C,  D,  E ]               — whole-qualification marks
// A note containing '~' or 'estimat' marks an estimate (not a board figure); the app labels it as one
// Higher tier entries cover G9-G3; Foundation covers G5-G1
// For tiered subjects, separate Higher/Foundation entries are used
export const GRADE_BOUNDARIES = {
  // The boards published their 2026 boundaries in August 2026. Where a 2026 entry is missing, getBoundaries() falls back to
  // 2025 and says so in its provenance field (the app shows that as an estimate).
  2026: {
    // Whole-qualification boundaries below marked with a '// <board document>' tag were taken from the exam boards' own published documents (checked 2026-11),
    // replacing the earlier '~estimated' or per-paper placeholder values. Documents used:
    //   AQA GCSE grade boundaries June 2026 — aqa.org.uk/files/QHo9jKqPL0pZ5xdB09S2Ww/a8c1634eeced8e0ef79b2d179398dfd2414ee291.pdf
    //   Pearson Edexcel GCSE (9-1) grade boundaries June 2026 — qualifications.pearson.com/content/dam/pdf/Support/Grade-boundaries/GCSE/grade-boundaries-june-2026-gcse.pdf
    // Entries that still say '~estimated' have not been checked against a board document.
    // GCSE results day 2026 was 20 August. Real boundaries now exist and are being added board by
    // board as each is verified against the official published document, not all at once.
  
    // AQA GCSE, real June 2026 boundaries, published today (20 August 2026, results day)
    'AQA-Business': { maxMarks:180, boundaries:[133,124,115,102,89,77,55,34,13] },
    'AQA-Citizenship Studies': { maxMarks:160, boundaries:[141,132,124,111,98,85,64,44,24] },
    'AQA-Computer Science': { maxMarks:180, boundaries:[160,148,136,114,93,72,54,37,20] },
    'AQA-Dance': { maxMarks:400, boundaries:[333,309,286,254,222,190,146,103,60] },
    'AQA-Design & Technology': { maxMarks:200, boundaries:[179,165,151,134,117,100,74,48,23] },
    'AQA-Drama': { maxMarks:200, boundaries:[167,156,145,130,115,100,74,49,24] },
    'AQA-Economics': { maxMarks:160, boundaries:[136,128,120,107,94,82,61,40,19] },
    'AQA-Engineering': { maxMarks:200, boundaries:[177,166,156,140,124,108,80,53,26] },
    'AQA-English Language': { maxMarks:160, boundaries:[122,112,103,93,84,75,55,35,16] },
    'AQA-English Literature': { maxMarks:160, boundaries:[142,127,113,97,81,66,49,33,17] },
    'AQA-Food Preparation & Nutrition': { maxMarks:200, boundaries:[172,158,145,128,112,96,71,47,23] },
    'AQA-Geography': { maxMarks:252, boundaries:[204,185,166,148,130,112,82,53,24] },
    'AQA-Media Studies': { maxMarks:240, boundaries:[184,170,156,137,118,99,73,47,21] },
    'AQA-Music': { maxMarks:240, boundaries:[198,185,173,158,144,130,102,74,46] },
    'AQA-Physical Education': { maxMarks:260, boundaries:[216,202,188,170,153,136,103,70,38] },
    'AQA-Psychology': { maxMarks:200, boundaries:[168,154,141,122,104,86,62,38,14] },
    'AQA-Sociology': { maxMarks:200, boundaries:[164,153,143,128,113,98,71,44,18] },
    'AQA-History': { maxMarks:168, boundaries:[119,107,96,84,73,62,44,26,9] },
    'AQA-Religious Studies': { maxMarks:204, boundaries:[170,157,144,125,107,89,66,43,20] },
    'AQA-Bengali-Higher': { maxMarks:240, boundaries:[202,177,152,127,102,78,66,null,null] },
    'AQA-Bengali-Foundation': { maxMarks:240, boundaries:[null,null,null,null,126,101,78,55,33] },
    'AQA-Biology-Higher': { maxMarks:200, boundaries:[133,120,107,88,70,52,43,null,null] },
    'AQA-Biology-Foundation': { maxMarks:200, boundaries:[null,null,null,null,144,127,91,55,19] },
    'AQA-Chemistry-Higher': { maxMarks:200, boundaries:[155,137,120,94,68,43,30,null,null] },
    'AQA-Chemistry-Foundation': { maxMarks:200, boundaries:[null,null,null,null,132,110,81,52,24] },
    'AQA-Mandarin Chinese-Higher': { maxMarks:240, boundaries:[212,178,144,123,102,81,70,null,null] },
    'AQA-Mandarin Chinese-Foundation': { maxMarks:240, boundaries:[null,null,null,null,143,121,88,56,24] },
    'AQA-French-Higher': { maxMarks:200, boundaries:[179,164,149,135,121,108,101,null,null] },
    'AQA-French-Foundation': { maxMarks:200, boundaries:[null,null,null,null,146,134,98,62,27] },
    'AQA-German-Higher': { maxMarks:200, boundaries:[176,160,144,128,113,98,90,null,null] },
    'AQA-German-Foundation': { maxMarks:200, boundaries:[null,null,null,null,149,136,99,63,27] },
    'AQA-Italian-Higher': { maxMarks:240, boundaries:[181,157,133,116,100,84,76,null,null] },
    'AQA-Italian-Foundation': { maxMarks:240, boundaries:[null,null,null,null,136,120,91,62,33] },
    'AQA-Mathematics-Higher': { maxMarks:240, boundaries:[219,192,166,131,97,63,46,null,null] },
    'AQA-Mathematics-Foundation': { maxMarks:240, boundaries:[null,null,null,null,187,154,115,76,38] },
    'AQA-Modern Hebrew-Higher': { maxMarks:240, boundaries:[203,173,143,122,101,81,71,null,null] },
    'AQA-Modern Hebrew-Foundation': { maxMarks:240, boundaries:[null,null,null,null,157,132,107,82,57] },
    'AQA-Panjabi-Higher': { maxMarks:240, boundaries:[222,199,177,156,136,116,106,null,null] },
    'AQA-Panjabi-Foundation': { maxMarks:240, boundaries:[null,null,null,null,175,156,112,68,24] },
    'AQA-Physics-Higher': { maxMarks:200, boundaries:[157,142,128,107,87,67,57,null,null] },
    'AQA-Physics-Foundation': { maxMarks:200, boundaries:[null,null,null,null,141,126,92,58,24] },
    'AQA-Polish-Higher': { maxMarks:240, boundaries:[193,171,150,139,128,118,113,null,null] },
    'AQA-Polish-Foundation': { maxMarks:240, boundaries:[null,null,null,null,147,134,97,60,24] },
    'AQA-Spanish-Higher': { maxMarks:200, boundaries:[175,155,135,120,105,90,82,null,null] },
    'AQA-Spanish-Foundation': { maxMarks:200, boundaries:[null,null,null,null,144,130,94,59,24] },
    'AQA-Statistics-Higher': { maxMarks:160, boundaries:[114,98,83,67,51,35,27,null,null] },
    'AQA-Statistics-Foundation': { maxMarks:160, boundaries:[null,null,null,null,92,76,57,38,20] },
    'AQA-Urdu-Higher': { maxMarks:240, boundaries:[219,196,173,149,125,101,89,null,null] },
    'AQA-Urdu-Foundation': { maxMarks:240, boundaries:[null,null,null,null,138,122,89,56,24] },
    'AQA-Combined Science-Higher': { maxMarks:420, boundaries:[298,280,262,245,228,208,188,168,149,130,111,101], grades:['9-9','9-8','8-8','8-7','7-7','7-6','6-6','6-5','5-5','5-4','4-4','4-3'], note:'Combined Science: Trilogy (8464)' }, // AQA GCSE grade boundaries June 2026 8464 Combined Science: Trilogy
    'AQA-Combined Science-Foundation': { maxMarks:420, boundaries:[276,257,238,208,178,149,120,91,62], grades:['5-5','5-4','4-4','4-3','3-3','3-2','2-2','2-1','1-1'], note:'Combined Science: Trilogy (8464)' }, // AQA GCSE grade boundaries June 2026 8464 Combined Science: Trilogy
  
    // Edexcel GCSE, real June 2026 boundaries
    'Edexcel-Art, Craft & Design': { maxMarks:180, boundaries:[148,136,124,108,92,76,54,32,11] },
    'Edexcel-Art & Design: Fine Art': { maxMarks:180, boundaries:[148,136,124,108,92,76,54,32,11] },
    'Edexcel-Art & Design: Graphic Communication': { maxMarks:180, boundaries:[148,136,124,108,92,76,54,32,11] },
    'Edexcel-Art & Design: Photography': { maxMarks:180, boundaries:[148,136,124,108,92,76,54,32,11] },
    'Edexcel-Art & Design: 3D Design': { maxMarks:180, boundaries:[148,136,124,108,92,76,54,32,11] },
    'Edexcel-Art & Design: Textile Design': { maxMarks:180, boundaries:[148,136,124,108,92,76,54,32,11] },
    'Edexcel-Astronomy': { maxMarks:200, boundaries:[161,146,131,116,101,86,66,47,28] },
    'Edexcel-Biblical Hebrew': { maxMarks:200, boundaries:[152,141,130,116,103,90,72,54,36] },
    'Edexcel-Business': { maxMarks:180, boundaries:[147,136,125,110,95,81,58,35,12] },
    'Edexcel-Computer Science': { maxMarks:150, boundaries:[118,103,88,74,60,46,33,20,8] },
    'Edexcel-Citizenship Studies': { maxMarks:160, boundaries:[135,125,115,101,88,75,55,36,17] },
    'Edexcel-Design and Technology': { maxMarks:200, boundaries:[148,134,120,104,89,74,54,34,14] },
    'Edexcel-Drama': { maxMarks:240, boundaries:[200,188,177,162,147,132,100,68,36] },
    'Edexcel-English Language': { maxMarks:160, boundaries:[132,123,115,105,96,87,67,47,27] },
    'Edexcel-English Language 2.0': { maxMarks:160, boundaries:[137,127,117,106,95,85,64,44,24] },
    'Edexcel-English Literature': { maxMarks:160, boundaries:[136,126,116,102,88,75,56,37,18] },
    'Edexcel-Geography A': { maxMarks:256, boundaries:[207,191,176,158,140,123,89,55,22] },
    'Edexcel-Geography B': { maxMarks:256, boundaries:[215,198,182,161,140,120,85,51,17] },
    'Edexcel-Music': { maxMarks:200, boundaries:[174,164,154,141,128,116,92,69,46] },
    'Edexcel-Physical Education': { maxMarks:350, boundaries:[295,278,261,237,214,191,146,101,57] },
    'Edexcel-Psychology': { maxMarks:180, boundaries:[124,111,99,86,73,60,44,29,14] },
    'Edexcel-Religious Studies A': { maxMarks:204, boundaries:[146,133,120,104,88,72,51,30,10] },
    'Edexcel-Religious Studies B': { maxMarks:204, boundaries:[147,137,127,112,97,83,59,35,12] },
    'Edexcel-Arabic-Higher': { maxMarks:280, boundaries:[225,197,169,149,129,110,100,null,null] },
    'Edexcel-Arabic-Foundation': { maxMarks:280, boundaries:[null,null,null,null,165,145,111,77,44] },
    'Edexcel-Biology-Higher': { maxMarks:200, boundaries:[170,158,147,126,105,84,73,null,null] },
    'Edexcel-Biology-Foundation': { maxMarks:200, boundaries:[null,null,null,null,132,115,84,53,22] },
    'Edexcel-Chemistry-Higher': { maxMarks:200, boundaries:[165,146,127,103,79,55,43,null,null] },
    'Edexcel-Chemistry-Foundation': { maxMarks:200, boundaries:[null,null,null,null,137,118,88,59,30] },
    'Edexcel-Mandarin Chinese-Higher': { maxMarks:280, boundaries:[229,201,173,149,126,103,91,null,null] },
    'Edexcel-Mandarin Chinese-Foundation': { maxMarks:280, boundaries:[null,null,null,null,215,169,123,77,31] },
    'Edexcel-French-Higher': { maxMarks:200, boundaries:[175,161,147,133,120,107,100,null,null] },
    'Edexcel-French-Foundation': { maxMarks:200, boundaries:[null,null,null,null,152,141,100,60,20] },
    'Edexcel-German-Higher': { maxMarks:200, boundaries:[175,160,146,130,115,100,92,null,null] },
    'Edexcel-German-Foundation': { maxMarks:200, boundaries:[null,null,null,null,152,140,100,60,20] },
    'Edexcel-Greek-Higher': { maxMarks:280, boundaries:[261,242,223,203,183,163,153,null,null] },
    'Edexcel-Greek-Foundation': { maxMarks:280, boundaries:[null,null,null,null,249,199,149,99,50] },
    'Edexcel-Gujarati-Higher': { maxMarks:280, boundaries:[249,220,191,162,133,105,91,null,null] },
    'Edexcel-Gujarati-Foundation': { maxMarks:280, boundaries:[null,null,null,null,163,133,103,73,43] },
    'Edexcel-Italian-Higher': { maxMarks:280, boundaries:[256,233,210,181,153,125,111,null,null] },
    'Edexcel-Italian-Foundation': { maxMarks:280, boundaries:[null,null,null,null,210,168,126,84,43] },
    'Edexcel-Japanese-Higher': { maxMarks:280, boundaries:[221,198,175,152,129,106,94,null,null] },
    'Edexcel-Japanese-Foundation': { maxMarks:280, boundaries:[null,null,null,null,210,168,126,85,44] },
    'Edexcel-Mathematics-Higher': { maxMarks:240, boundaries:[208,177,146,114,82,50,34,null,null] },
    'Edexcel-Mathematics-Foundation': { maxMarks:240, boundaries:[null,null,null,null,181,151,110,69,29] },
    'Edexcel-Persian-Higher': { maxMarks:280, boundaries:[232,216,200,184,168,152,144,null,null] },
    'Edexcel-Persian-Foundation': { maxMarks:280, boundaries:[null,null,null,null,207,165,123,81,39] },
    'Edexcel-Portuguese-Higher': { maxMarks:280, boundaries:[250,233,216,186,156,126,111,null,null] },
    'Edexcel-Portuguese-Foundation': { maxMarks:280, boundaries:[null,null,null,null,206,164,122,80,38] },
    'Edexcel-Russian-Higher': { maxMarks:280, boundaries:[239,210,182,155,128,101,87,null,null] },
    'Edexcel-Russian-Foundation': { maxMarks:280, boundaries:[null,null,null,null,174,138,102,66,31] },
    'Edexcel-Spanish-Higher': { maxMarks:200, boundaries:[179,165,152,137,122,108,101,null,null] },
    'Edexcel-Spanish-Foundation': { maxMarks:200, boundaries:[null,null,null,null,152,141,100,60,20] },
    'Edexcel-Statistics-Higher': { maxMarks:160, boundaries:[129,105,82,63,45,27,18,null,null] },
    'Edexcel-Statistics-Foundation': { maxMarks:160, boundaries:[null,null,null,null,83,66,48,30,12] },
    'Edexcel-Turkish-Higher': { maxMarks:280, boundaries:[242,220,199,165,132,99,82,null,null] },
    'Edexcel-Turkish-Foundation': { maxMarks:280, boundaries:[null,null,null,null,174,139,104,69,34] },
    'Edexcel-Urdu-Higher': { maxMarks:280, boundaries:[269,255,242,209,176,143,126,null,null] },
    'Edexcel-Urdu-Foundation': { maxMarks:280, boundaries:[null,null,null,null,197,169,123,77,31] },
    'Edexcel-Combined Science-Higher': { maxMarks:360, boundaries:[282,266,251,236,221,202,183,164,145,126,108,99], grades:['9-9','9-8','8-8','8-7','7-7','7-6','6-6','6-5','5-5','5-4','4-4','4-3'] }, // Pearson Edexcel GCSE grade boundaries June 2026, overall rows 1SC0
    'Edexcel-Combined Science-Foundation': { maxMarks:360, boundaries:[231,212,194,168,142,116,91,66,41], grades:['5-5','5-4','4-4','4-3','3-3','3-2','2-2','2-1','1-1'] }, // Pearson Edexcel GCSE grade boundaries June 2026, overall rows 1SC0
  
    // Edexcel AS-Level and A-Level, real June 2026 boundaries
    'Edexcel-Biology A (Salters Nuffield)-N/A-ASLevel': { maxMarks:160, level:'AS-Level', boundaries:[117,103,89,75,62], grades:['A','B','C','D','E'] },
    'Edexcel-Biology B-N/A-ASLevel': { maxMarks:160, level:'AS-Level', boundaries:[89,78,68,58,48], grades:['A','B','C','D','E'] },
    'Edexcel-Business-N/A-ASLevel': { maxMarks:160, level:'AS-Level', boundaries:[106,95,84,73,63], grades:['A','B','C','D','E'] },
    'Edexcel-Chemistry-N/A-ASLevel': { maxMarks:160, level:'AS-Level', boundaries:[121,104,88,72,56], grades:['A','B','C','D','E'] },
    'Edexcel-Economics A-N/A-ASLevel': { maxMarks:160, level:'AS-Level', boundaries:[108,97,87,77,67], grades:['A','B','C','D','E'] },
    'Edexcel-English Language-N/A-ASLevel': { maxMarks:100, level:'AS-Level', boundaries:[58,49,40,31,23], grades:['A','B','C','D','E'] },
    'Edexcel-English Lang & Literature-N/A-ASLevel': { maxMarks:100, level:'AS-Level', boundaries:[61,51,41,31,22], grades:['A','B','C','D','E'] },
    'Edexcel-English Literature-N/A-ASLevel': { maxMarks:120, level:'AS-Level', boundaries:[78,67,56,45,35], grades:['A','B','C','D','E'] },
    'Edexcel-Further Mathematics-N/A-ASLevel': { maxMarks:160, level:'AS-Level', boundaries:[111,96,82,68,54], grades:['A','B','C','D','E'] },
    'Edexcel-Geography-N/A-ASLevel': { maxMarks:180, level:'AS-Level', boundaries:[120,108,96,85,74], grades:['A','B','C','D','E'] },
    'Edexcel-History-N/A-ASLevel': { maxMarks:100, level:'AS-Level', boundaries:[83,74,65,57,49], grades:['A','B','C','D','E'] },
    'Edexcel-Mathematics-N/A-ASLevel': { maxMarks:160, level:'AS-Level', boundaries:[113,99,85,71,58], grades:['A','B','C','D','E'] },
    'Edexcel-Music Technology-N/A-ASLevel': { maxMarks:300, level:'AS-Level', boundaries:[198,174,150,126,102], grades:['A','B','C','D','E'] },
    'Edexcel-Physics-N/A-ASLevel': { maxMarks:160, level:'AS-Level', boundaries:[103,88,73,58,43], grades:['A','B','C','D','E'] },
    'Edexcel-Politics-N/A-ASLevel': { maxMarks:120, level:'AS-Level', boundaries:[88,80,72,64,57], grades:['A','B','C','D','E'] },
    'Edexcel-Psychology-N/A-ASLevel': { maxMarks:140, level:'AS-Level', boundaries:[82,72,63,54,45], grades:['A','B','C','D','E'] },
    'Edexcel-Religious Studies-N/A-ASLevel': { maxMarks:162, level:'AS-Level', boundaries:[120,104,88,72,57], grades:['A','B','C','D','E'] },
    'Edexcel-Arabic-N/A-Alevel': { maxMarks:370, level:'A-Level', boundaries:[284,250,216,182,148,115], grades:['A*','A','B','C','D','E'] },
    'Edexcel-Art & Design (Art, Craft and Design)-N/A-Alevel': { maxMarks:180, level:'A-Level', boundaries:[141,129,104,79,54,30], grades:['A*','A','B','C','D','E'] },
    'Edexcel-Art & Design (Fine Art)-N/A-Alevel': { maxMarks:180, level:'A-Level', boundaries:[141,129,104,79,54,30], grades:['A*','A','B','C','D','E'] },
    'Edexcel-Art & Design (Graphic Communication)-N/A-Alevel': { maxMarks:180, level:'A-Level', boundaries:[141,129,104,79,54,30], grades:['A*','A','B','C','D','E'] },
    'Edexcel-Art & Design (Photography)-N/A-Alevel': { maxMarks:180, level:'A-Level', boundaries:[144,132,107,82,58,34], grades:['A*','A','B','C','D','E'] },
    'Edexcel-Art & Design (3D Design)-N/A-Alevel': { maxMarks:180, level:'A-Level', boundaries:[141,129,104,79,54,30], grades:['A*','A','B','C','D','E'] },
    'Edexcel-Art & Design (Textile Design)-N/A-Alevel': { maxMarks:180, level:'A-Level', boundaries:[141,129,104,79,54,30], grades:['A*','A','B','C','D','E'] },
    'Edexcel-Biology A (Salters Nuffield)-N/A-Alevel': { maxMarks:300, level:'A-Level', boundaries:[220,196,170,144,119,94], grades:['A*','A','B','C','D','E'] },
    'Edexcel-Biology B-N/A-Alevel': { maxMarks:300, level:'A-Level', boundaries:[218,189,160,131,102,73], grades:['A*','A','B','C','D','E'] },
    'Edexcel-Business-N/A-Alevel': { maxMarks:335, level:'A-Level', boundaries:[251,233,203,173,143,113], grades:['A*','A','B','C','D','E'] },
    'Edexcel-Chemistry-N/A-Alevel': { maxMarks:300, level:'A-Level', boundaries:[246,212,176,140,104,68], grades:['A*','A','B','C','D','E'] },
    'Edexcel-Mandarin Chinese-N/A-Alevel': { maxMarks:400, level:'A-Level', boundaries:[329,300,256,212,169,126], grades:['A*','A','B','C','D','E'] },
    'Edexcel-Design & Technology-N/A-Alevel': { maxMarks:240, level:'A-Level', boundaries:[188,170,145,121,97,73], grades:['A*','A','B','C','D','E'] },
    'Edexcel-Drama and Theatre-N/A-Alevel': { maxMarks:300, level:'A-Level', boundaries:[264,242,206,170,135,100], grades:['A*','A','B','C','D','E'] },
    'Edexcel-Economics A-N/A-Alevel': { maxMarks:335, level:'A-Level', boundaries:[288,265,230,195,160,126], grades:['A*','A','B','C','D','E'] },
    'Edexcel-Economics B-N/A-Alevel': { maxMarks:335, level:'A-Level', boundaries:[225,197,172,147,122,97], grades:['A*','A','B','C','D','E'] },
    'Edexcel-English Language-N/A-Alevel': { maxMarks:250, level:'A-Level', boundaries:[182,160,136,113,90,67], grades:['A*','A','B','C','D','E'] },
    'Edexcel-English Lang & Literature-N/A-Alevel': { maxMarks:300, level:'A-Level', boundaries:[231,208,178,148,118,88], grades:['A*','A','B','C','D','E'] },
    'Edexcel-English Literature-N/A-Alevel': { maxMarks:300, level:'A-Level', boundaries:[231,210,182,154,126,98], grades:['A*','A','B','C','D','E'] },
    'Edexcel-French-N/A-Alevel': { maxMarks:400, level:'A-Level', boundaries:[348,301,253,205,157,109], grades:['A*','A','B','C','D','E'] },
    'Edexcel-Further Mathematics-N/A-Alevel': { maxMarks:300, level:'A-Level', boundaries:[263,237,200,163,127,91], grades:['A*','A','B','C','D','E'] },
    'Edexcel-Geography-N/A-Alevel': { maxMarks:350, level:'A-Level', boundaries:[268,242,213,184,155,126], grades:['A*','A','B','C','D','E'] },
    'Edexcel-German-N/A-Alevel': { maxMarks:400, level:'A-Level', boundaries:[340,300,247,194,142,90], grades:['A*','A','B','C','D','E'] },
    'Edexcel-Greek-N/A-Alevel': { maxMarks:370, level:'A-Level', boundaries:[324,284,244,205,166,127], grades:['A*','A','B','C','D','E'] },
    'Edexcel-Gujarati-N/A-Alevel': { maxMarks:370, level:'A-Level', boundaries:[258,226,194,162,130,98], grades:['A*','A','B','C','D','E'] },
    'Edexcel-History-N/A-Alevel': { maxMarks:200, level:'A-Level', boundaries:[174,160,137,114,92,70], grades:['A*','A','B','C','D','E'] },
    'Edexcel-History of Art-N/A-Alevel': { maxMarks:220, level:'A-Level', boundaries:[163,136,109,83,57,31], grades:['A*','A','B','C','D','E'] },
    'Edexcel-Italian-N/A-Alevel': { maxMarks:400, level:'A-Level', boundaries:[335,290,245,200,156,112], grades:['A*','A','B','C','D','E'] },
    'Edexcel-Japanese-N/A-Alevel': { maxMarks:370, level:'A-Level', boundaries:[297,258,219,180,142,104], grades:['A*','A','B','C','D','E'] },
    'Edexcel-Mathematics-N/A-Alevel': { maxMarks:300, level:'A-Level', boundaries:[254,210,173,136,100,64], grades:['A*','A','B','C','D','E'] },
    'Edexcel-Music-N/A-Alevel': { maxMarks:250, level:'A-Level', boundaries:[209,188,164,140,116,93], grades:['A*','A','B','C','D','E'] },
    'Edexcel-Music Technology-N/A-Alevel': { maxMarks:300, level:'A-Level', boundaries:[247,220,192,164,136,108], grades:['A*','A','B','C','D','E'] },
    'Edexcel-Persian-N/A-Alevel': { maxMarks:370, level:'A-Level', boundaries:[326,283,240,197,154,111], grades:['A*','A','B','C','D','E'] },
    'Edexcel-Physical Education-N/A-Alevel': { maxMarks:360, level:'A-Level', boundaries:[266,237,205,173,141,110], grades:['A*','A','B','C','D','E'] },
    'Edexcel-Physics-N/A-Alevel': { maxMarks:300, level:'A-Level', boundaries:[239,215,182,149,117,85], grades:['A*','A','B','C','D','E'] },
    'Edexcel-Politics-N/A-Alevel': { maxMarks:252, level:'A-Level', boundaries:[177,158,134,111,88,65], grades:['A*','A','B','C','D','E'] },
    'Edexcel-Portuguese-N/A-Alevel': { maxMarks:370, level:'A-Level', boundaries:[325,286,247,209,171,133], grades:['A*','A','B','C','D','E'] },
    'Edexcel-Psychology-N/A-Alevel': { maxMarks:270, level:'A-Level', boundaries:[162,140,116,93,70,47], grades:['A*','A','B','C','D','E'] },
    'Edexcel-Religious Studies-N/A-Alevel': { maxMarks:240, level:'A-Level', boundaries:[212,188,159,130,102,74], grades:['A*','A','B','C','D','E'] },
    'Edexcel-Russian-N/A-Alevel': { maxMarks:400, level:'A-Level', boundaries:[299,260,221,182,144,106], grades:['A*','A','B','C','D','E'] },
    'Edexcel-Spanish-N/A-Alevel': { maxMarks:400, level:'A-Level', boundaries:[335,297,251,205,159,113], grades:['A*','A','B','C','D','E'] },
    'Edexcel-Statistics-N/A-Alevel': { maxMarks:240, level:'A-Level', boundaries:[206,183,154,126,98,70], grades:['A*','A','B','C','D','E'] },
    'Edexcel-Turkish-N/A-Alevel': { maxMarks:370, level:'A-Level', boundaries:[340,311,260,209,159,109], grades:['A*','A','B','C','D','E'] },
    'Edexcel-Urdu-N/A-Alevel': { maxMarks:370, level:'A-Level', boundaries:[331,292,240,189,138,87], grades:['A*','A','B','C','D','E'] },
  
    // OCR GCSE, real June 2026 boundaries
    'OCR-Business': { maxMarks:160, boundaries:[128,118,108,95,82,70,51,32,14] },
    'OCR-Citizenship Studies': { maxMarks:200, boundaries:[152,143,134,120,106,93,72,51,30] },
    'OCR-Computer Science': { maxMarks:160, boundaries:[141,132,124,108,92,77,56,35,14] },
    'OCR-Design and Technology': { maxMarks:200, boundaries:[163,148,133,116,99,83,61,39,18] },
    'OCR-Drama': { maxMarks:200, boundaries:[177,168,160,146,133,120,89,58,28] },
    'OCR-Economics': { maxMarks:160, boundaries:[126,115,104,91,78,66,51,37,23] },
    'OCR-English Language': { maxMarks:160, boundaries:[132,121,110,98,86,75,58,42,26] },
    'OCR-English Literature': { maxMarks:160, boundaries:[135,119,104,85,66,47,35,24,13] },
    'OCR-Food Preparation and Nutrition': { maxMarks:300, boundaries:[236,216,197,176,155,135,103,71,40] },
    'OCR-Geography A': { maxMarks:200, boundaries:[165,149,133,117,101,85,60,36,12] },
    'OCR-Geography B': { maxMarks:200, boundaries:[157,145,133,119,106,93,68,43,19] },
    'OCR-Latin': { maxMarks:200, boundaries:[172,157,142,125,108,92,69,47,25] },
    'OCR-Media Studies': { maxMarks:200, boundaries:[167,156,145,129,114,99,73,48,23] },
    'OCR-Music': { maxMarks:200, boundaries:[170,160,151,138,125,113,92,72,52] },
    'OCR-Physical Education': { maxMarks:200, boundaries:[162,152,143,129,116,103,80,57,34] },
    'OCR-Psychology': { maxMarks:180, boundaries:[146,135,124,109,94,80,61,42,23] },
    'OCR-Art & Design': { maxMarks:200, boundaries:[187,176,165,148,131,115,85,55,26] },
    'OCR-History A': { maxMarks:210, boundaries:[166,152,139,124,109,95,67,39,12] },
    'OCR-History B': { maxMarks:210, boundaries:[147,132,117,103,89,75,55,36,17] },
    'OCR-Religious Studies': { maxMarks:252, boundaries:[197,180,163,143,123,103,76,50,24] },
    'OCR-Biology A-Higher': { maxMarks:180, boundaries:[141,131,121,103,86,69,60,null,null] },
    'OCR-Biology A-Foundation': { maxMarks:180, boundaries:[null,null,null,null,112,93,68,43,18] },
    'OCR-Biology B-Higher': { maxMarks:180, boundaries:[138,124,110,91,72,53,43,null,null] },
    'OCR-Biology B-Foundation': { maxMarks:180, boundaries:[null,null,null,null,112,91,71,52,33] },
    'OCR-Chemistry A-Higher': { maxMarks:180, boundaries:[163,151,139,118,97,76,65,null,null] },
    'OCR-Chemistry A-Foundation': { maxMarks:180, boundaries:[null,null,null,null,120,100,76,52,29] },
    'OCR-Chemistry B-Higher': { maxMarks:180, boundaries:[138,124,111,93,75,57,48,null,null] },
    'OCR-Chemistry B-Foundation': { maxMarks:180, boundaries:[null,null,null,null,107,87,66,45,24] },
    'OCR-Mathematics-Higher': { maxMarks:300, boundaries:[264,217,170,132,94,57,38,null,null] },
    'OCR-Mathematics-Foundation': { maxMarks:300, boundaries:[null,null,null,null,183,133,96,59,23] },
    'OCR-Physics A-Higher': { maxMarks:180, boundaries:[152,141,131,114,97,80,71,null,null] },
    'OCR-Physics A-Foundation': { maxMarks:180, boundaries:[null,null,null,null,123,108,80,53,26] },
    'OCR-Physics B-Higher': { maxMarks:180, boundaries:[141,130,119,103,87,71,63,null,null] },
    'OCR-Physics B-Foundation': { maxMarks:180, boundaries:[null,null,null,null,121,106,84,62,40] },
    'OCR-Combined Science A-Higher': { maxMarks:360, boundaries:[275,261,248,235,222,205,188,171,154,137,121,113], grades:['9-9','9-8','8-8','8-7','7-7','7-6','6-6','6-5','5-5','5-4','4-4','4-3'] },
    'OCR-Combined Science A-Foundation': { maxMarks:360, boundaries:[209,191,174,153,132,111,90,69,48], grades:['5-5','5-4','4-4','4-3','3-3','3-2','2-2','2-1','1-1'] },
    'OCR-Combined Science B-Higher': { maxMarks:360, boundaries:[257,244,231,218,206,189,172,155,139,123,107,99], grades:['9-9','9-8','8-8','8-7','7-7','7-6','6-6','6-5','5-5','5-4','4-4','4-3'] },
    'OCR-Combined Science B-Foundation': { maxMarks:360, boundaries:[218,203,189,166,143,120,97,74,51], grades:['5-5','5-4','4-4','4-3','3-3','3-2','2-2','2-1','1-1'] },
  
    // OCR AS-Level and A-Level, real June 2026 boundaries
    'OCR-Biology-N/A-ASLevel': { maxMarks:140, level:'AS-Level', boundaries:[103,92,82,72,62], grades:['A','B','C','D','E'] },
    'OCR-Business-N/A-ASLevel': { maxMarks:120, level:'AS-Level', boundaries:[75,65,56,47,38], grades:['A','B','C','D','E'] },
    'OCR-Chemistry-N/A-ASLevel': { maxMarks:140, level:'AS-Level', boundaries:[110,96,82,68,55], grades:['A','B','C','D','E'] },
    'OCR-Computer Science-N/A-ASLevel': { maxMarks:140, level:'AS-Level', boundaries:[107,94,81,68,55], grades:['A','B','C','D','E'] },
    'OCR-English Language-N/A-ASLevel': { maxMarks:120, level:'AS-Level', boundaries:[91,79,67,56,45], grades:['A','B','C','D','E'] },
    'OCR-English Literature-N/A-ASLevel': { maxMarks:120, level:'AS-Level', boundaries:[105,92,80,68,56], grades:['A','B','C','D','E'] },
    'OCR-Film Studies-N/A-ASLevel': { maxMarks:150, level:'AS-Level', boundaries:[120,104,89,74,59], grades:['A','B','C','D','E'] },
    'OCR-Geography-N/A-ASLevel': { maxMarks:150, level:'AS-Level', boundaries:[91,80,70,60,50], grades:['A','B','C','D','E'] },
    'OCR-History-N/A-ASLevel': { maxMarks:100, level:'AS-Level', boundaries:[67,57,48,39,30], grades:['A','B','C','D','E'] },
    'OCR-Law-N/A-ASLevel': { maxMarks:128, level:'AS-Level', boundaries:[89,76,63,50,37], grades:['A','B','C','D','E'] },
    'OCR-Mathematics-N/A-ASLevel': { maxMarks:150, level:'AS-Level', boundaries:[109,96,83,71,59], grades:['A','B','C','D','E'] },
    'OCR-Media Studies-N/A-ASLevel': { maxMarks:100, level:'AS-Level', boundaries:[63,54,45,36,28], grades:['A','B','C','D','E'] },
    'OCR-Physical Education-N/A-ASLevel': { maxMarks:200, level:'AS-Level', boundaries:[124,109,94,79,64], grades:['A','B','C','D','E'] },
    'OCR-Physics-N/A-ASLevel': { maxMarks:140, level:'AS-Level', boundaries:[106,93,80,68,56], grades:['A','B','C','D','E'] },
    'OCR-Psychology-N/A-ASLevel': { maxMarks:150, level:'AS-Level', boundaries:[95,84,73,62,51], grades:['A','B','C','D','E'] },
    'OCR-Religious Studies-N/A-ASLevel': { maxMarks:180, level:'AS-Level', boundaries:[137,119,102,85,68], grades:['A','B','C','D','E'] },
    'OCR-Sociology-N/A-ASLevel': { maxMarks:150, level:'AS-Level', boundaries:[109,97,85,73,61], grades:['A','B','C','D','E'] },
    'OCR-Biology A-N/A-Alevel': { maxMarks:270, level:'A-Level', boundaries:[204,176,150,124,98,72], grades:['A*','A','B','C','D','E'] },
    'OCR-Biology B-N/A-Alevel': { maxMarks:270, level:'A-Level', boundaries:[193,173,153,134,115,96], grades:['A*','A','B','C','D','E'] },
    'OCR-Business-N/A-Alevel': { maxMarks:240, level:'A-Level', boundaries:[185,167,142,117,93,69], grades:['A*','A','B','C','D','E'] },
    'OCR-Chemistry A-N/A-Alevel': { maxMarks:270, level:'A-Level', boundaries:[234,200,164,128,92,56], grades:['A*','A','B','C','D','E'] },
    'OCR-Chemistry B-N/A-Alevel': { maxMarks:270, level:'A-Level', boundaries:[226,198,167,136,105,74], grades:['A*','A','B','C','D','E'] },
    'OCR-Computer Science-N/A-Alevel': { maxMarks:350, level:'A-Level', boundaries:[289,254,216,178,141,104], grades:['A*','A','B','C','D','E'] },
    'OCR-Design and Technology-N/A-Alevel': { maxMarks:300, level:'A-Level', boundaries:[249,229,197,165,134,103], grades:['A*','A','B','C','D','E'] },
    'OCR-Drama and Theatre-N/A-Alevel': { maxMarks:300, level:'A-Level', boundaries:[270,256,223,191,159,127], grades:['A*','A','B','C','D','E'] },
    'OCR-Economics-N/A-Alevel': { maxMarks:240, level:'A-Level', boundaries:[195,168,139,111,83,55], grades:['A*','A','B','C','D','E'] },
    'OCR-English Language-N/A-Alevel': { maxMarks:200, level:'A-Level', boundaries:[168,149,126,103,80,58], grades:['A*','A','B','C','D','E'] },
    'OCR-English Lang & Literature-N/A-Alevel': { maxMarks:200, level:'A-Level', boundaries:[169,155,136,117,98,79], grades:['A*','A','B','C','D','E'] },
    'OCR-English Literature-N/A-Alevel': { maxMarks:200, level:'A-Level', boundaries:[188,178,154,130,106,83], grades:['A*','A','B','C','D','E'] },
    'OCR-Film Studies-N/A-Alevel': { maxMarks:300, level:'A-Level', boundaries:[256,234,200,166,132,98], grades:['A*','A','B','C','D','E'] },
    'OCR-Geography-N/A-Alevel': { maxMarks:300, level:'A-Level', boundaries:[240,213,183,154,125,96], grades:['A*','A','B','C','D','E'] },
    'OCR-Law-N/A-Alevel': { maxMarks:240, level:'A-Level', boundaries:[180,152,122,92,63,34], grades:['A*','A','B','C','D','E'] },
    'OCR-Mathematics-N/A-Alevel': { maxMarks:300, level:'A-Level', boundaries:[250,208,172,136,100,65], grades:['A*','A','B','C','D','E'] },
    'OCR-Media Studies-N/A-Alevel': { maxMarks:200, level:'A-Level', boundaries:[156,134,110,87,64,41], grades:['A*','A','B','C','D','E'] },
    'OCR-Music-N/A-Alevel': { maxMarks:300, level:'A-Level', boundaries:[245,218,191,164,137,110], grades:['A*','A','B','C','D','E'] },
    'OCR-Physical Education-N/A-Alevel': { maxMarks:300, level:'A-Level', boundaries:[220,200,175,151,127,103], grades:['A*','A','B','C','D','E'] },
    'OCR-Physics A-N/A-Alevel': { maxMarks:270, level:'A-Level', boundaries:[207,178,151,124,97,70], grades:['A*','A','B','C','D','E'] },
    'OCR-Physics B-N/A-Alevel': { maxMarks:270, level:'A-Level', boundaries:[215,185,155,125,95,66], grades:['A*','A','B','C','D','E'] },
    'OCR-Psychology-N/A-Alevel': { maxMarks:300, level:'A-Level', boundaries:[220,200,170,140,111,82], grades:['A*','A','B','C','D','E'] },
    'OCR-Religious Studies-N/A-Alevel': { maxMarks:360, level:'A-Level', boundaries:[295,254,212,170,129,88], grades:['A*','A','B','C','D','E'] },
    'OCR-Sociology-N/A-Alevel': { maxMarks:300, level:'A-Level', boundaries:[256,234,194,155,116,77], grades:['A*','A','B','C','D','E'] },
  
    // WJEC/Eduqas GCSE, real June 2026 boundaries
    'WJEC-Art & Design': { maxMarks:200, boundaries:[189,177,166,149,132,115,83,52,21] },
    'WJEC-Business': { maxMarks:160, boundaries:[121,111,102,89,76,63,45,27,9] },
    'WJEC-Computer Science': { maxMarks:200, boundaries:[170,152,134,116,98,80,57,34,12] },
    'WJEC-Design & Technology': { maxMarks:200, boundaries:[171,155,140,124,109,94,69,44,20] },
    'WJEC-Drama': { maxMarks:300, boundaries:[275,263,251,231,211,191,145,100,55] },
    'WJEC-English Language': { maxMarks:200, boundaries:[153,141,129,115,102,89,68,47,27] },
    'WJEC-English Literature': { maxMarks:200, boundaries:[151,139,128,114,101,88,66,45,24] },
    'WJEC-Film Studies': { maxMarks:200, boundaries:[176,167,158,143,129,115,86,57,29] },
    'WJEC-Food Preparation & Nutrition': { maxMarks:200, boundaries:[166,154,142,127,112,98,72,47,22] },
    'WJEC-Geography A': { maxMarks:252, boundaries:[186,170,154,137,121,105,76,47,18] },
    'WJEC-Geography B': { maxMarks:252, boundaries:[193,178,163,147,132,117,86,56,26] },
    'WJEC-History': { maxMarks:210, boundaries:[147,132,118,105,92,79,59,39,19] },
    'WJEC-Latin': { maxMarks:200, boundaries:[171,157,143,127,111,95,74,54,34] },
    'WJEC-Media Studies': { maxMarks:200, boundaries:[162,150,138,122,106,90,66,43,20] },
    'WJEC-Music': { maxMarks:240, boundaries:[210,196,183,166,150,134,106,79,52] },
    'WJEC-Physical Education': { maxMarks:200, boundaries:[180,168,156,139,122,106,78,51,24] },
    'WJEC-Religious Studies': { maxMarks:252, boundaries:[211,194,177,154,131,108,76,44,12] },
    'WJEC-Sociology': { maxMarks:200, boundaries:[159,148,137,122,108,94,69,44,20] },
    'WJEC-Mathematics-Higher': { maxMarks:240, boundaries:[185,150,116,86,57,28,13,null,null] },
    'WJEC-Mathematics-Foundation': { maxMarks:240, boundaries:[null,null,null,null,154,121,88,55,22] },
  
    // WJEC/Eduqas AS-Level, real June 2026 boundaries
    'WJEC-Drama and Theatre-N/A-ASLevel': { maxMarks:200, level:'AS-Level', boundaries:[168,146,125,104,83], grades:['A','B','C','D','E'] },
    'WJEC-English Language-N/A-ASLevel': { maxMarks:200, level:'AS-Level', boundaries:[131,111,91,72,53], grades:['A','B','C','D','E'] },
    'WJEC-Psychology-N/A-ASLevel': { maxMarks:160, level:'AS-Level', boundaries:[100,86,72,58,45], grades:['A','B','C','D','E'] },
    'WJEC-Chemistry-N/A-ASLevel': { maxMarks:160, level:'AS-Level', boundaries:[96,82,68,55,42], grades:['A','B','C','D','E'] },
    'WJEC-Computer Science-N/A-ASLevel': { maxMarks:200, level:'AS-Level', boundaries:[141,120,99,78,58], grades:['A','B','C','D','E'] },
    'WJEC-Economics-N/A-ASLevel': { maxMarks:180, level:'AS-Level', boundaries:[108,94,80,67,54], grades:['A','B','C','D','E'] },
    'WJEC-Physical Education-N/A-ASLevel': { maxMarks:200, level:'AS-Level', boundaries:[159,142,125,108,91], grades:['A','B','C','D','E'] },
    'WJEC-Media Studies-N/A-ASLevel': { maxMarks:200, level:'AS-Level', boundaries:[130,115,100,85,70], grades:['A','B','C','D','E'] },
    'WJEC-Sociology-N/A-ASLevel': { maxMarks:300, level:'AS-Level', boundaries:[214,189,165,141,117], grades:['A','B','C','D','E'] },
    'WJEC-Physics-N/A-ASLevel': { maxMarks:150, level:'AS-Level', boundaries:[106,95,84,73,62], grades:['A','B','C','D','E'] },
    'WJEC-Biology-N/A-ASLevel': { maxMarks:150, level:'AS-Level', boundaries:[90,80,70,60,51], grades:['A','B','C','D','E'] },
    'WJEC-English Lang & Literature-N/A-ASLevel': { maxMarks:200, level:'AS-Level', boundaries:[159,133,107,81,55], grades:['A','B','C','D','E'] },
    'WJEC-English Literature-N/A-ASLevel': { maxMarks:200, level:'AS-Level', boundaries:[143,128,113,98,83], grades:['A','B','C','D','E'] },
    'WJEC-Business-N/A-ASLevel': { maxMarks:200, level:'AS-Level', boundaries:[146,129,112,96,80], grades:['A','B','C','D','E'] },
    'WJEC-French-N/A-ASLevel': { maxMarks:200, level:'AS-Level', boundaries:[160,140,121,102,83], grades:['A','B','C','D','E'] },
    'WJEC-German-N/A-ASLevel': { maxMarks:200, level:'AS-Level', boundaries:[161,142,123,104,86], grades:['A','B','C','D','E'] },
    'WJEC-Law-N/A-ASLevel': { maxMarks:120, level:'AS-Level', boundaries:[89,76,64,52,40], grades:['A','B','C','D','E'] },
    'WJEC-Religious Studies-N/A-ASLevel': { maxMarks:300, level:'AS-Level', boundaries:[205,175,145,115,86], grades:['A','B','C','D','E'] },
    'WJEC-Spanish-N/A-ASLevel': { maxMarks:200, level:'AS-Level', boundaries:[168,147,126,106,86], grades:['A','B','C','D','E'] },
    'WJEC-Geography-N/A-ASLevel': { maxMarks:200, level:'AS-Level', boundaries:[124,111,98,85,72], grades:['A','B','C','D','E'] },
  
    // WJEC/Eduqas A-Level, real June 2026 boundaries
    'WJEC-Biology-N/A-Alevel': { maxMarks:300, level:'A-Level', boundaries:[229,204,175,147,119,91], grades:['A*','A','B','C','D','E'] },
    'WJEC-Business-N/A-Alevel': { maxMarks:240, level:'A-Level', boundaries:[186,172,148,125,102,79], grades:['A*','A','B','C','D','E'] },
    'WJEC-Chemistry-N/A-Alevel': { maxMarks:300, level:'A-Level', boundaries:[222,193,164,135,106,78], grades:['A*','A','B','C','D','E'] },
    'WJEC-Computer Science-N/A-Alevel': { maxMarks:500, level:'A-Level', boundaries:[395,349,291,233,175,117], grades:['A*','A','B','C','D','E'] },
    'WJEC-Design & Technology (Fashion and Textiles)-N/A-Alevel': { maxMarks:200, level:'A-Level', boundaries:[166,149,129,109,90,71], grades:['A*','A','B','C','D','E'] },
    'WJEC-Design & Technology (Product Design)-N/A-Alevel': { maxMarks:200, level:'A-Level', boundaries:[166,149,129,109,90,71], grades:['A*','A','B','C','D','E'] },
    'WJEC-Drama and Theatre-N/A-Alevel': { maxMarks:300, level:'A-Level', boundaries:[283,266,234,202,170,138], grades:['A*','A','B','C','D','E'] },
    'WJEC-Economics-N/A-Alevel': { maxMarks:360, level:'A-Level', boundaries:[280,240,200,160,120,81], grades:['A*','A','B','C','D','E'] },
    'WJEC-English Language-N/A-Alevel': { maxMarks:400, level:'A-Level', boundaries:[330,294,249,205,161,117], grades:['A*','A','B','C','D','E'] },
    'WJEC-English Lang & Literature-N/A-Alevel': { maxMarks:400, level:'A-Level', boundaries:[297,260,218,176,134,92], grades:['A*','A','B','C','D','E'] },
    'WJEC-English Literature-N/A-Alevel': { maxMarks:400, level:'A-Level', boundaries:[314,286,239,192,145,98], grades:['A*','A','B','C','D','E'] },
    'WJEC-Film Studies-N/A-Alevel': { maxMarks:400, level:'A-Level', boundaries:[344,316,267,218,169,121], grades:['A*','A','B','C','D','E'] },
    'WJEC-French-N/A-Alevel': { maxMarks:200, level:'A-Level', boundaries:[174,157,136,116,96,76], grades:['A*','A','B','C','D','E'] },
    'WJEC-Geography-N/A-Alevel': { maxMarks:400, level:'A-Level', boundaries:[330,296,254,212,170,128], grades:['A*','A','B','C','D','E'] },
    'WJEC-German-N/A-Alevel': { maxMarks:200, level:'A-Level', boundaries:[182,163,141,119,97,76], grades:['A*','A','B','C','D','E'] },
    'WJEC-Law-N/A-Alevel': { maxMarks:200, level:'A-Level', boundaries:[155,138,116,94,72,51], grades:['A*','A','B','C','D','E'] },
    'WJEC-Media Studies-N/A-Alevel': { maxMarks:300, level:'A-Level', boundaries:[228,201,168,136,104,72], grades:['A*','A','B','C','D','E'] },
    'WJEC-Physical Education-N/A-Alevel': { maxMarks:300, level:'A-Level', boundaries:[252,234,207,180,154,128], grades:['A*','A','B','C','D','E'] },
    'WJEC-Physics-N/A-Alevel': { maxMarks:320, level:'A-Level', boundaries:[265,237,199,161,123,85], grades:['A*','A','B','C','D','E'] },
    'WJEC-Psychology-N/A-Alevel': { maxMarks:300, level:'A-Level', boundaries:[205,178,146,114,83,52], grades:['A*','A','B','C','D','E'] },
    'WJEC-Religious Studies-N/A-Alevel': { maxMarks:300, level:'A-Level', boundaries:[249,214,176,138,100,63], grades:['A*','A','B','C','D','E'] },
    'WJEC-Sociology-N/A-Alevel': { maxMarks:300, level:'A-Level', boundaries:[243,223,187,151,115,80], grades:['A*','A','B','C','D','E'] },
    'WJEC-Spanish-N/A-Alevel': { maxMarks:200, level:'A-Level', boundaries:[184,170,145,120,95,70], grades:['A*','A','B','C','D','E'] },
  
    // CCEA AS-Level and A-Level, same UMS boundaries as 2019-2025 (stable for the specification lifetime)
    'CCEA-Biology-N/A-ASLevel': { maxMarks:160, level:'AS-Level', boundaries:[128,112,96,80,64], grades:['A','B','C','D','E'] },
    'CCEA-Business Studies-N/A-ASLevel': { maxMarks:160, level:'AS-Level', boundaries:[128,112,96,80,64], grades:['A','B','C','D','E'] },
    'CCEA-Chemistry-N/A-ASLevel': { maxMarks:160, level:'AS-Level', boundaries:[128,112,96,80,64], grades:['A','B','C','D','E'] },
    'CCEA-Geography-N/A-ASLevel': { maxMarks:160, level:'AS-Level', boundaries:[128,112,96,80,64], grades:['A','B','C','D','E'] },
    'CCEA-History-N/A-ASLevel': { maxMarks:200, level:'AS-Level', boundaries:[160,140,120,100,80], grades:['A','B','C','D','E'] },
    'CCEA-Mathematics-N/A-ASLevel': { maxMarks:160, level:'AS-Level', boundaries:[128,112,96,80,64], grades:['A','B','C','D','E'] },
    'CCEA-Physics-N/A-ASLevel': { maxMarks:240, level:'AS-Level', boundaries:[192,168,144,120,96], grades:['A','B','C','D','E'] },
    'CCEA-Technology and Design-N/A-ASLevel': { maxMarks:240, level:'AS-Level', boundaries:[192,168,144,120,96], grades:['A','B','C','D','E'] },
    'CCEA-Biology-N/A-Alevel': { maxMarks:400, level:'A-Level', boundaries:[320,280,240,200,160], grades:['A','B','C','D','E'], note:'A* deliberately not included - CCEA awards A* only for grade A overall AND 90% UMS aggregation specifically across A2 units, a compound rule this single total-UMS threshold cannot represent' },
    'CCEA-Business Studies-N/A-Alevel': { maxMarks:300, level:'A-Level', boundaries:[240,210,180,150,120], grades:['A','B','C','D','E'], note:'A* deliberately not included - CCEA awards A* only for grade A overall AND 90% UMS aggregation specifically across A2 units, a compound rule this single total-UMS threshold cannot represent' },
    'CCEA-Chemistry-N/A-Alevel': { maxMarks:400, level:'A-Level', boundaries:[320,280,240,200,160], grades:['A','B','C','D','E'], note:'A* deliberately not included - CCEA awards A* only for grade A overall AND 90% UMS aggregation specifically across A2 units, a compound rule this single total-UMS threshold cannot represent' },
    'CCEA-Geography-N/A-Alevel': { maxMarks:500, level:'A-Level', boundaries:[400,350,300,250,200], grades:['A','B','C','D','E'], note:'A* deliberately not included - CCEA awards A* only for grade A overall (400+/500) AND 90% UMS aggregation specifically across A2 units, a compound rule this single total-UMS threshold cannot represent. maxMarks corrected from 400 to the confirmed real 500 per CCEA-own Geography grade-boundaries page' },
    'CCEA-History-N/A-Alevel': { maxMarks:300, level:'A-Level', boundaries:[240,210,180,150,120], grades:['A','B','C','D','E'], note:'A* deliberately not included - CCEA awards A* only for grade A overall AND 90% UMS aggregation specifically across A2 units, a compound rule this single total-UMS threshold cannot represent' },
    'CCEA-Mathematics-N/A-Alevel': { maxMarks:400, level:'A-Level', boundaries:[320,280,240,200,160], grades:['A','B','C','D','E'], note:'A* deliberately not included - CCEA awards A* only for grade A overall AND 90% UMS aggregation specifically across A2 units, a compound rule this single total-UMS threshold cannot represent' },
    'CCEA-Physics-N/A-Alevel': { maxMarks:300, level:'A-Level', boundaries:[240,210,180,150,120], grades:['A','B','C','D','E'], note:'A* deliberately not included - CCEA awards A* only for grade A overall AND 90% UMS aggregation specifically across A2 units, a compound rule this single total-UMS threshold cannot represent' },
    'CCEA-Technology and Design-N/A-Alevel': { maxMarks:300, level:'A-Level', boundaries:[240,210,180,150,120], grades:['A','B','C','D','E'], note:'A* deliberately not included - CCEA awards A* only for grade A overall AND 90% UMS aggregation specifically across A2 units, a compound rule this single total-UMS threshold cannot represent' },
  },

  // ─── 2025 ──────────────────────────────────────────────────────────────────
  2025: {
    // Whole-qualification boundaries below marked with a '// <board document>' tag were taken from the exam boards' own published documents (checked 2026-11),
    // replacing the earlier '~estimated' or per-paper placeholder values. Documents used:
    //   AQA GCSE grade boundaries June 2025 — aqa.org.uk/files/276a73e7-66d8-46aa-8497-59bdb6d8d5a4/ae1e25e87bcd136c90d5db0577ff92ffce552c7b.pdf
    //   Pearson Edexcel GCSE (9-1) grade boundaries June 2025 — qualifications.pearson.com/content/dam/pdf/Support/Grade-boundaries/GCSE/grade-boundaries-june-2025-gcse.pdf
    //   OCR GCSE (9-1) grade boundaries June 2025 — ocr.org.uk/Images/739514-gcse-grade-boundaries-june-2025.pdf
    // Entries that still say '~estimated' have not been checked against a board document.
    // ── AQA GCSE ─────────────────────────────────────────────────────────────
    'AQA-Mathematics-Higher':           { maxMarks:240, boundaries:[219,191,164,130,96,63,46,null,null] },
    'AQA-Mathematics-Foundation':       { maxMarks:240, boundaries:[null,null,null,null,188,160,119,79,39] },
    'AQA-Further Mathematics':          { maxMarks:80,  boundaries:[72,64,57,49,41,33,25,17,8], note:'~estimated 2025' },
    'AQA-English Language':             { maxMarks:160, boundaries:[119,109,100,91,82,73,54,35,16] },
    'AQA-English Literature':           { maxMarks:160, boundaries:[136,122,108,92,77,62,46,30,15] },
    'AQA-Biology-Higher':               { maxMarks:200, boundaries:[141,127,113,94,75,56,46,null,null] },
    'AQA-Biology-Foundation':           { maxMarks:200, boundaries:[null,null,null,null,140,121,87,53,19] },
    'AQA-Chemistry-Higher':             { maxMarks:200, boundaries:[150,132,115,90,66,42,30,null,null] },
    'AQA-Chemistry-Foundation':         { maxMarks:200, boundaries:[null,null,null,null,132,109,80,52,24] },
    'AQA-Physics-Higher':               { maxMarks:200, boundaries:[152,139,126,107,88,70,61,null,null] },
    'AQA-Physics-Foundation':           { maxMarks:200, boundaries:[null,null,null,null,144,131,95,59,24] },
    'AQA-Combined Science-Higher': { maxMarks:420, boundaries:[299,281,263,245,228,206,184,162,140,118,96,85], grades:['9-9','9-8','8-8','8-7','7-7','7-6','6-6','6-5','5-5','5-4','4-4','4-3'], note:'Combined Science: Trilogy (8464)' }, // AQA GCSE grade boundaries June 2025 8464 Combined Science: Trilogy
    'AQA-Combined Science-Foundation': { maxMarks:420, boundaries:[271,251,231,202,173,145,117,89,61], grades:['5-5','5-4','4-4','4-3','3-3','3-2','2-2','2-1','1-1'], note:'Combined Science: Trilogy (8464)' }, // AQA GCSE grade boundaries June 2025 8464 Combined Science: Trilogy
    'AQA-Geography':                    { maxMarks:252, boundaries:[199,180,161,142,124,106,77,48,20] },
    'AQA-History': { maxMarks:168, boundaries:[119,107,96,84,72,61,44,27,10], note:'Option GK shown; the published option combinations differ by up to about 18 marks at grade 9 (108 to 126)' }, // AQA GCSE grade boundaries June 2025 8145 option GK
    'AQA-Religious Studies': { maxMarks:204, boundaries:[170,157,145,128,112,96,71,46,22], note:'Religious Studies A (8062), option TA shown; the published option combinations differ by up to 10 marks at grade 9 (165 to 175)' }, // AQA GCSE grade boundaries June 2025 8062 Religious Studies A option TA
    'AQA-Computer Science':             { maxMarks:180, boundaries:[155,142,130,111,92,74,55,36,18] },
    'AQA-Psychology':                   { maxMarks:200, boundaries:[170,156,142,122,103,84,61,38,15] },
    'AQA-Sociology':                    { maxMarks:200, boundaries:[163,151,140,124,108,93,67,41,15] },
    'AQA-Physical Education':           { maxMarks:260, boundaries:[215,202,190,174,158,142,107,73,39] },
    'AQA-Drama':                        { maxMarks:200, boundaries:[167,156,145,129,113,97,72,47,23] },
    'AQA-Media Studies':                { maxMarks:240, boundaries:[186,171,156,136,117,98,72,46,21] },
    'AQA-German-Higher':                { maxMarks:240, boundaries:[205,184,163,144,126,108,99,null,null] },
    'AQA-French-Higher':                { maxMarks:240, boundaries:[205,182,159,144,129,114,106,null,null] },
    'AQA-Spanish-Higher':               { maxMarks:240, boundaries:[203,179,155,139,124,109,101,null,null] },
    // ── AQA GCSE additions: real subjects with no prior 2025 entry at all, added from the same official source ──
    'AQA-Business': { maxMarks:180, boundaries:[131,122,114,102,90,78,57,36,15] },
    'AQA-Citizenship Studies': { maxMarks:160, boundaries:[137,127,117,103,89,75,56,37,19] },
    'AQA-Dance': { maxMarks:400, boundaries:[334,309,284,252,221,190,146,102,58] },
    'AQA-Design and Technology': { maxMarks:200, boundaries:[179,165,152,134,117,100,73,46,20] },
    'AQA-Economics': { maxMarks:160, boundaries:[133,125,118,106,94,82,60,38,16] },
    'AQA-Engineering': { maxMarks:200, boundaries:[176,164,152,137,123,109,81,53,25] },
    'AQA-Food Preparation & Nutrition': { maxMarks:200, boundaries:[169,155,142,126,110,95,71,47,23] },
    'AQA-Bengali-Higher': { maxMarks:240, boundaries:[202,177,152,127,102,78,66,null,null] },
    'AQA-Bengali-Foundation': { maxMarks:240, boundaries:[null,null,null,null,129,104,80,56,33] },
    'AQA-French-Foundation': { maxMarks:240, boundaries:[null,null,null,null,163,151,108,66,24] },
    'AQA-German-Foundation': { maxMarks:240, boundaries:[null,null,null,null,178,159,114,69,24] },
    'AQA-Italian-Higher': { maxMarks:240, boundaries:[186,160,135,116,97,79,70,null,null] },
    'AQA-Italian-Foundation': { maxMarks:240, boundaries:[null,null,null,null,133,117,88,60,32] },
    'AQA-Modern Hebrew-Higher': { maxMarks:240, boundaries:[208,178,148,126,104,82,71,null,null] },
    'AQA-Modern Hebrew-Foundation': { maxMarks:240, boundaries:[null,null,null,null,157,132,107,82,57] },
    'AQA-Panjabi-Higher': { maxMarks:240, boundaries:[218,198,179,158,137,116,105,null,null] },
    'AQA-Panjabi-Foundation': { maxMarks:240, boundaries:[null,null,null,null,174,155,111,67,24] },
    'AQA-Polish-Higher': { maxMarks:240, boundaries:[193,169,145,134,123,113,108,null,null] },
    'AQA-Polish-Foundation': { maxMarks:240, boundaries:[null,null,null,null,154,141,102,63,24] },
    'AQA-Spanish-Foundation': { maxMarks:240, boundaries:[null,null,null,null,163,146,105,64,24] },
    'AQA-Statistics-Higher': { maxMarks:160, boundaries:[129,112,95,76,57,38,28,null,null] },
    'AQA-Statistics-Foundation': { maxMarks:160, boundaries:[null,null,null,null,106,82,61,40,20] },
    'AQA-Urdu-Higher': { maxMarks:240, boundaries:[219,196,174,149,124,100,88,null,null] },
    'AQA-Urdu-Foundation': { maxMarks:240, boundaries:[null,null,null,null,143,127,92,58,24] },
    'AQA-Mandarin Chinese-Higher': { maxMarks:240, boundaries:[207,174,141,123,106,89,80,null,null] },
    'AQA-Mandarin Chinese-Foundation': { maxMarks:240, boundaries:[null,null,null,null,139,118,89,61,33] },
    // ── AQA A-Level 2025 ─────────────────────────────────────────────────────
    'AQA-Mathematics-N/A-Alevel':        { maxMarks:300, level:'A-Level', boundaries:[260,221,183,145,108,71], grades:['A*','A','B','C','D','E'] },
    'AQA-Further Mathematics-N/A-Alevel':{ maxMarks:300, level:'A-Level', boundaries:[241,199,165,132,99,66], grades:['A*','A','B','C','D','E'], note:'Option SM (Statistics/Mechanics) shown — 3 valid options (DS/MD/SM) exist with slightly different boundaries, this is the most commonly taught' },
    'AQA-Biology-N/A-Alevel':            { maxMarks:260, level:'A-Level', boundaries:[192,165,139,113,88,63], grades:['A*','A','B','C','D','E'] },
    'AQA-Chemistry-N/A-Alevel':          { maxMarks:300, level:'A-Level', boundaries:[239,197,162,127,93,59], grades:['A*','A','B','C','D','E'] },
    'AQA-Computer Science-N/A-Alevel':   { maxMarks:375, level:'A-Level', boundaries:[300,245,201,157,113,69], grades:['A*','A','B','C','D','E'], note:'C# option shown — Java/Python/VB.NET options have identical boundaries' },
    'AQA-Psychology-N/A-Alevel':         { maxMarks:288, level:'A-Level', boundaries:[222,198,163,128,94,60], grades:['A*','A','B','C','D','E'] },
    'AQA-Sociology-N/A-Alevel':          { maxMarks:240, level:'A-Level', boundaries:[190,171,147,123,99,76], grades:['A*','A','B','C','D','E'] },
    'AQA-Economics-N/A-Alevel':          { maxMarks:240, level:'A-Level', boundaries:[177,153,130,107,84,61], grades:['A*','A','B','C','D','E'] },
    'AQA-Business-N/A-Alevel':           { maxMarks:300, level:'A-Level', boundaries:[219,197,168,139,110,82], grades:['A*','A','B','C','D','E'] },
    'AQA-Geography-N/A-Alevel':          { maxMarks:300, level:'A-Level', boundaries:[241,213,183,153,123,94], grades:['A*','A','B','C','D','E'] },
    'AQA-History-N/A-Alevel':            { maxMarks:200, level:'A-Level', boundaries:[157,135,111,88,65,42], grades:['A*','A','B','C','D','E'], note:'Option AA shown — History A-level has dozens of valid topic-option combinations with slightly different boundaries, this is one of them' },
    'AQA-Law-N/A-Alevel':                { maxMarks:300, level:'A-Level', boundaries:[209,185,153,122,91,60], grades:['A*','A','B','C','D','E'], note:'Option A shown — Option B has slightly different boundaries' },
    'AQA-French-N/A-Alevel':             { maxMarks:400, level:'A-Level', boundaries:[360,322,283,244,205,167], grades:['A*','A','B','C','D','E'] },
    'AQA-German-N/A-Alevel':             { maxMarks:400, level:'A-Level', boundaries:[351,306,259,212,165,119], grades:['A*','A','B','C','D','E'] },
    'AQA-Spanish-N/A-Alevel':            { maxMarks:400, level:'A-Level', boundaries:[349,313,266,219,173,127], grades:['A*','A','B','C','D','E'] },
    'AQA-Media Studies-N/A-Alevel':      { maxMarks:240, level:'A-Level', boundaries:[203,184,156,129,102,75], grades:['A*','A','B','C','D','E'] },
    'AQA-Music-N/A-Alevel':              { maxMarks:300, level:'A-Level', boundaries:[249,222,194,167,140,113], grades:['A*','A','B','C','D','E'] },
    'AQA-Philosophy-N/A-Alevel':         { maxMarks:200, level:'A-Level', boundaries:[158,136,110,84,58,33], grades:['A*','A','B','C','D','E'] },
    'AQA-Physical Education-N/A-Alevel': { maxMarks:300, level:'A-Level', boundaries:[223,205,178,151,125,99], grades:['A*','A','B','C','D','E'] },
    'AQA-Physics-N/A-Alevel':            { maxMarks:250, level:'A-Level', boundaries:[182,152,126,100,75,50], grades:['A*','A','B','C','D','E'], note:'Astrophysics option shown — Electronics/Engineering/Medical/Turning Points options have slightly different boundaries' },
    'AQA-Politics-N/A-Alevel':           { maxMarks:231, level:'A-Level', boundaries:[175,149,122,96,70,44], grades:['A*','A','B','C','D','E'] },
    'AQA-Religious Studies-N/A-Alevel':  { maxMarks:200, level:'A-Level', boundaries:[173,148,122,96,71,46], grades:['A*','A','B','C','D','E'] },

    // ── AQA AS-Level 2025 — verified against AQA's official "Subject grade boundaries – June
    // 2025 exams" PDF (published 14 August 2025). AS has no A* grade (A is the top grade), which
    // is why these boundaries arrays have 5 entries, not 6 — matching subjects.js's GRADE_OPTIONS
    // convention for 'AS-Level'. Not marked '~estimated' because these are the confirmed figures,
    // not estimates. Subjects not listed here (e.g. Physical Education) weren't in AQA's published
    // AS boundaries document at the time of checking — left out rather than guessed.
    'AQA-Biology-N/A-ASLevel':           { maxMarks:150, level:'AS-Level', boundaries:[93,81,69,57,45], grades:['A','B','C','D','E'] },
    'AQA-Business-N/A-ASLevel':          { maxMarks:160, level:'AS-Level', boundaries:[120,107,94,81,68], grades:['A','B','C','D','E'] },
    'AQA-Chemistry-N/A-ASLevel':         { maxMarks:160, level:'AS-Level', boundaries:[117,100,84,68,52], grades:['A','B','C','D','E'] },
    'AQA-Computer Science-N/A-ASLevel':  { maxMarks:150, level:'AS-Level', boundaries:[112,95,78,62,46], grades:['A','B','C','D','E'] },
    'AQA-Economics-N/A-ASLevel':         { maxMarks:140, level:'AS-Level', boundaries:[102,91,80,69,59], grades:['A','B','C','D','E'] },
    'AQA-English Language-N/A-ASLevel':  { maxMarks:140, level:'AS-Level', boundaries:[100,89,78,67,56], grades:['A','B','C','D','E'] },
    'AQA-English Literature-N/A-ASLevel':{ maxMarks:100, level:'AS-Level', boundaries:[72,62,52,42,32], grades:['A','B','C','D','E'] },
    'AQA-French-N/A-ASLevel':            { maxMarks:200, level:'AS-Level', boundaries:[159,141,123,106,89], grades:['A','B','C','D','E'] },
    'AQA-Further Mathematics-N/A-ASLevel':{maxMarks:160, level:'AS-Level', boundaries:[109,96,83,70,58], grades:['A','B','C','D','E'], note:'Figure shown is the Statistics+Mechanics (SM) option; Discrete+Statistics (DS) and Mechanics+Discrete (MD) options differ slightly per AQA\'s boundaries doc' },
    'AQA-Geography-N/A-ASLevel':         { maxMarks:160, level:'AS-Level', boundaries:[108,97,86,75,64], grades:['A','B','C','D','E'] },
    'AQA-German-N/A-ASLevel':            { maxMarks:200, level:'AS-Level', boundaries:[150,127,104,81,58], grades:['A','B','C','D','E'] },
    'AQA-Mathematics-N/A-ASLevel':       { maxMarks:160, level:'AS-Level', boundaries:[127,112,98,84,70], grades:['A','B','C','D','E'] },
    'AQA-Physics-N/A-ASLevel':           { maxMarks:140, level:'AS-Level', boundaries:[81,70,59,48,38], grades:['A','B','C','D','E'] },
    'AQA-Psychology-N/A-ASLevel':        { maxMarks:144, level:'AS-Level', boundaries:[104,91,79,67,55], grades:['A','B','C','D','E'] },
    'AQA-Religious Studies-N/A-ASLevel': { maxMarks:180, level:'AS-Level', boundaries:[126,108,91,74,57], grades:['A','B','C','D','E'], note:'Figure shown is Option A; Option B carries the same boundaries per AQA\'s June 2025 document' },
    'AQA-Sociology-N/A-ASLevel':         { maxMarks:120, level:'AS-Level', boundaries:[83,75,67,59,51], grades:['A','B','C','D','E'] },
    'AQA-Spanish-N/A-ASLevel':           { maxMarks:200, level:'AS-Level', boundaries:[154,135,116,97,78], grades:['A','B','C','D','E'] },
  
    // ── Edexcel GCSE additions, real June 2025 boundaries (Pearson) — board had zero 2025 coverage before ──
    'Edexcel-Art, Craft & Design': { maxMarks:180, boundaries:[148,135,123,106,90,74,53,32,11] },
    'Edexcel-Art & Design: Fine Art': { maxMarks:180, boundaries:[148,135,123,106,90,74,53,32,11] },
    'Edexcel-Art & Design: Graphic Communication': { maxMarks:180, boundaries:[148,135,123,106,90,74,53,32,11] },
    'Edexcel-Art & Design: Photography': { maxMarks:180, boundaries:[148,135,123,106,90,74,53,32,11] },
    'Edexcel-Art & Design: 3D Design': { maxMarks:180, boundaries:[148,135,123,106,90,74,53,32,11] },
    'Edexcel-Art & Design: Textile Design': { maxMarks:180, boundaries:[148,135,123,106,90,74,53,32,11] },
    'Edexcel-Astronomy': { maxMarks:200, boundaries:[162,147,133,118,103,88,68,49,30] },
    'Edexcel-Biblical Hebrew': { maxMarks:200, boundaries:[149,137,125,113,102,91,75,60,45] },
    'Edexcel-Business': { maxMarks:180, boundaries:[143,133,124,110,96,83,61,40,19] },
    'Edexcel-Computer Science': { maxMarks:150, boundaries:[124,109,94,79,64,49,36,23,10] },
    'Edexcel-Citizenship Studies': { maxMarks:160, boundaries:[136,127,118,104,90,77,57,37,17] },
    'Edexcel-Design and Technology': { maxMarks:200, boundaries:[150,136,123,108,93,78,57,36,16] },
    'Edexcel-Drama': { maxMarks:240, boundaries:[200,188,176,160,144,128,96,64,32] },
    'Edexcel-English Language': { maxMarks:160, boundaries:[131,123,115,105,95,86,66,46,26] },
    'Edexcel-English Language 2.0': { maxMarks:160, boundaries:[140,130,121,109,97,86,65,44,24] },
    'Edexcel-English Literature': { maxMarks:160, boundaries:[135,125,115,101,87,73,54,35,17] },
    'Edexcel-Geography A': { maxMarks:256, boundaries:[206,188,171,150,129,108,77,46,15] },
    'Edexcel-Geography B': { maxMarks:256, boundaries:[217,201,185,164,143,122,87,53,19] },
    'Edexcel-Music': { maxMarks:200, boundaries:[174,165,156,142,129,116,92,69,46] },
    'Edexcel-Physical Education': { maxMarks:350, boundaries:[296,279,262,237,213,189,144,99,55] },
    'Edexcel-Psychology': { maxMarks:180, boundaries:[124,111,99,85,72,59,44,29,14] },
    'Edexcel-Arabic-Higher': { maxMarks:280, boundaries:[237,208,179,156,134,112,101,null,null] },
    'Edexcel-Arabic-Foundation': { maxMarks:280, boundaries:[null,null,null,null,164,144,110,77,44] },
    'Edexcel-Biology-Higher': { maxMarks:200, boundaries:[167,155,144,124,104,84,74,null,null] },
    'Edexcel-Biology-Foundation': { maxMarks:200, boundaries:[null,null,null,null,130,111,81,51,22] },
    'Edexcel-Chemistry-Higher': { maxMarks:200, boundaries:[161,144,128,106,84,62,51,null,null] },
    'Edexcel-Chemistry-Foundation': { maxMarks:200, boundaries:[null,null,null,null,124,104,78,52,27] },
    'Edexcel-Mandarin Chinese-Higher': { maxMarks:280, boundaries:[219,193,168,142,116,90,77,null,null] },
    'Edexcel-Mandarin Chinese-Foundation': { maxMarks:280, boundaries:[null,null,null,null,199,157,115,73,31] },
    'Edexcel-French-Higher': { maxMarks:280, boundaries:[226,200,175,153,131,110,99,null,null] },
    'Edexcel-French-Foundation': { maxMarks:280, boundaries:[null,null,null,null,190,171,130,90,50] },
    'Edexcel-German-Higher': { maxMarks:280, boundaries:[226,199,173,150,127,105,94,null,null] },
    'Edexcel-German-Foundation': { maxMarks:280, boundaries:[null,null,null,null,190,163,122,81,41] },
    'Edexcel-Greek-Higher': { maxMarks:280, boundaries:[260,240,221,201,181,162,152,null,null] },
    'Edexcel-Greek-Foundation': { maxMarks:280, boundaries:[null,null,null,null,249,199,149,99,50] },
    'Edexcel-Gujarati-Higher': { maxMarks:280, boundaries:[249,220,191,162,133,105,91,null,null] },
    'Edexcel-Gujarati-Foundation': { maxMarks:280, boundaries:[null,null,null,null,163,133,103,73,43] },
    'Edexcel-Italian-Higher': { maxMarks:280, boundaries:[256,233,210,181,153,125,111,null,null] },
    'Edexcel-Italian-Foundation': { maxMarks:280, boundaries:[null,null,null,null,210,168,126,84,43] },
    'Edexcel-Japanese-Higher': { maxMarks:280, boundaries:[235,208,181,154,128,102,89,null,null] },
    'Edexcel-Japanese-Foundation': { maxMarks:280, boundaries:[null,null,null,null,204,164,124,84,44] },
    'Edexcel-Mathematics-Higher': { maxMarks:240, boundaries:[217,186,156,121,87,53,36,null,null] },
    'Edexcel-Mathematics-Foundation': { maxMarks:240, boundaries:[null,null,null,null,175,144,105,67,29] },
    'Edexcel-Persian-Higher': { maxMarks:280, boundaries:[249,229,209,189,169,149,139,null,null] },
    'Edexcel-Persian-Foundation': { maxMarks:280, boundaries:[null,null,null,null,214,170,126,82,39] },
    'Edexcel-Portuguese-Higher': { maxMarks:280, boundaries:[258,242,226,194,163,132,116,null,null] },
    'Edexcel-Portuguese-Foundation': { maxMarks:280, boundaries:[null,null,null,null,205,163,121,79,38] },
    'Edexcel-Russian-Higher': { maxMarks:280, boundaries:[234,203,173,146,120,94,81,null,null] },
    'Edexcel-Russian-Foundation': { maxMarks:280, boundaries:[null,null,null,null,155,124,93,62,31] },
    'Edexcel-Spanish-Higher': { maxMarks:280, boundaries:[240,212,185,159,134,109,96,null,null] },
    'Edexcel-Spanish-Foundation': { maxMarks:280, boundaries:[null,null,null,null,189,166,127,88,50] },
    'Edexcel-Statistics-Higher': { maxMarks:160, boundaries:[121,100,80,61,42,24,15,null,null] },
    'Edexcel-Statistics-Foundation': { maxMarks:160, boundaries:[null,null,null,null,87,68,49,30,12] },
    'Edexcel-Turkish-Higher': { maxMarks:280, boundaries:[243,219,195,163,131,99,83,null,null] },
    'Edexcel-Turkish-Foundation': { maxMarks:280, boundaries:[null,null,null,null,169,136,103,71,39] },
    'Edexcel-Urdu-Higher': { maxMarks:280, boundaries:[267,252,237,207,178,149,134,null,null] },
    'Edexcel-Urdu-Foundation': { maxMarks:280, boundaries:[null,null,null,null,196,168,122,76,31] },
    'Edexcel-Combined Science-Higher': { maxMarks:360, boundaries:[284,269,255,241,227,207,187,167,147,127,107,97], grades:['9-9','9-8','8-8','8-7','7-7','7-6','6-6','6-5','5-5','5-4','4-4','4-3'] }, // Pearson Edexcel GCSE grade boundaries June 2025, overall rows 1SC0
    'Edexcel-Combined Science-Foundation': { maxMarks:360, boundaries:[215,194,174,151,128,105,82,59,37], grades:['5-5','5-4','4-4','4-3','3-3','3-2','2-2','2-1','1-1'] }, // Pearson Edexcel GCSE grade boundaries June 2025, overall rows 1SC0

    // ── OCR GCSE additions, real June 2025 boundaries (Cambridge OCR) — board had zero 2025 coverage before ──
    'OCR-Business': { maxMarks:160, boundaries:[120,109,99,87,75,63,47,32,17] },
    'OCR-Citizenship Studies': { maxMarks:200, boundaries:[151,139,127,113,100,87,65,44,23] },
    'OCR-Computer Science': { maxMarks:160, boundaries:[141,132,123,108,93,78,58,39,20] },
    'OCR-Design and Technology': { maxMarks:200, boundaries:[156,142,128,111,94,77,56,36,16] },
    'OCR-Drama': { maxMarks:200, boundaries:[179,169,160,146,132,119,89,59,29] },
    'OCR-Economics': { maxMarks:160, boundaries:[121,110,99,86,74,62,48,34,21] },
    'OCR-English Language': { maxMarks:160, boundaries:[129,117,106,94,82,71,55,40,25] },
    'OCR-English Literature': { maxMarks:160, boundaries:[133,117,101,83,66,49,37,25,13] },
    'OCR-Food Preparation and Nutrition': { maxMarks:300, boundaries:[230,210,190,168,146,125,94,63,33] },
    'OCR-Geography A': { maxMarks:200, boundaries:[162,146,131,115,99,83,60,37,14] },
    'OCR-Geography B': { maxMarks:200, boundaries:[154,141,129,115,102,89,65,41,18] },
    'OCR-Latin': { maxMarks:200, boundaries:[176,159,142,123,105,87,66,46,26] },
    'OCR-Media Studies': { maxMarks:200, boundaries:[168,157,147,131,115,100,74,48,23] },
    'OCR-Music': { maxMarks:200, boundaries:[170,160,150,137,124,112,91,70,49] },
    'OCR-Physical Education': { maxMarks:200, boundaries:[163,153,143,130,118,106,80,54,29] },
    'OCR-Psychology': { maxMarks:180, boundaries:[155,143,132,116,101,86,65,44,23] },
    'OCR-Art & Design': { maxMarks:200, boundaries:[188,176,164,147,130,114,84,55,26] },
    'OCR-History A': { maxMarks:210, boundaries:[167,152,138,122,106,91,65,40,15] },
    'OCR-History B': { maxMarks:210, boundaries:[158,141,124,110,96,82,60,38,17] },
    'OCR-Religious Studies': { maxMarks:252, boundaries:[188,170,153,133,113,93,70,47,24] },
    'OCR-Biology A-Higher': { maxMarks:180, boundaries:[139,128,117,100,83,66,57,null,null] },
    'OCR-Biology A-Foundation': { maxMarks:180, boundaries:[null,null,null,null,109,90,66,42,18] },
    'OCR-Biology B-Higher': { maxMarks:180, boundaries:[141,129,118,98,79,60,50,null,null] },
    'OCR-Biology B-Foundation': { maxMarks:180, boundaries:[null,null,null,null,116,101,80,59,39] },
    'OCR-Chemistry A-Higher': { maxMarks:180, boundaries:[158,145,132,112,92,73,63,null,null] },
    'OCR-Chemistry A-Foundation': { maxMarks:180, boundaries:[null,null,null,null,113,97,74,51,28] },
    'OCR-Chemistry B-Higher': { maxMarks:180, boundaries:[141,127,114,94,75,56,46,null,null] },
    'OCR-Chemistry B-Foundation': { maxMarks:180, boundaries:[null,null,null,null,115,95,73,51,29] },
    'OCR-Mathematics-Higher': { maxMarks:300, boundaries:[258,212,166,126,86,47,27,null,null] },
    'OCR-Mathematics-Foundation': { maxMarks:300, boundaries:[null,null,null,null,182,134,95,56,17] },
    'OCR-Physics A-Higher': { maxMarks:180, boundaries:[150,138,127,109,92,75,66,null,null] },
    'OCR-Physics A-Foundation': { maxMarks:180, boundaries:[null,null,null,null,114,101,77,54,31] },
    'OCR-Physics B-Higher': { maxMarks:180, boundaries:[147,135,123,106,90,74,66,null,null] },
    'OCR-Physics B-Foundation': { maxMarks:180, boundaries:[null,null,null,null,121,108,85,62,40] },
    'OCR-Combined Science A-Higher': { maxMarks:360, boundaries:[280,266,252,239,226,209,192,175,158,142,126,118], grades:['9-9','9-8','8-8','8-7','7-7','7-6','6-6','6-5','5-5','5-4','4-4','4-3'] }, // OCR GCSE grade boundaries June 2025, overall rows J250 Gateway Science Combined Science A
    'OCR-Combined Science A-Foundation': { maxMarks:360, boundaries:[212,194,176,155,134,113,92,71,50], grades:['5-5','5-4','4-4','4-3','3-3','3-2','2-2','2-1','1-1'] }, // OCR GCSE grade boundaries June 2025, overall rows J250 Gateway Science Combined Science A
    'OCR-Combined Science B-Higher': { maxMarks:360, boundaries:[259,244,230,216,202,186,170,154,138,122,106,98], grades:['9-9','9-8','8-8','8-7','7-7','7-6','6-6','6-5','5-5','5-4','4-4','4-3'] }, // OCR GCSE grade boundaries June 2025, overall rows J260 Twenty First Century Science Combined Science B
    'OCR-Combined Science B-Foundation': { maxMarks:360, boundaries:[210,195,181,158,135,113,91,69,47], grades:['5-5','5-4','4-4','4-3','3-3','3-2','2-2','2-1','1-1'] }, // OCR GCSE grade boundaries June 2025, overall rows J260 Twenty First Century Science Combined Science B

    // ── WJEC/Eduqas GCSE additions, real June 2025 boundaries (Eduqas) — board had zero 2025 coverage before ──
    'WJEC-Art & Design': { maxMarks:200, boundaries:[188,176,165,147,129,111,80,50,20] },
    'WJEC-Business': { maxMarks:160, boundaries:[121,113,105,93,81,69,51,34,17] },
    'WJEC-Computer Science': { maxMarks:200, boundaries:[161,148,135,115,95,76,54,32,10] },
    'WJEC-Design & Technology': { maxMarks:200, boundaries:[165,150,135,119,103,87,64,42,20] },
    'WJEC-Drama': { maxMarks:300, boundaries:[275,262,250,229,208,188,143,99,55] },
    'WJEC-English Language': { maxMarks:200, boundaries:[152,139,127,113,99,86,65,44,24] },
    'WJEC-English Literature': { maxMarks:200, boundaries:[150,138,126,112,98,85,63,41,20] },
    'WJEC-Film Studies': { maxMarks:200, boundaries:[179,170,161,146,131,116,87,58,29] },
    'WJEC-Food Preparation & Nutrition': { maxMarks:200, boundaries:[164,151,139,124,109,95,70,45,20] },
    'WJEC-Geography A': { maxMarks:252, boundaries:[184,166,149,132,115,99,71,44,17] },
    'WJEC-Geography B': { maxMarks:252, boundaries:[198,182,167,151,135,119,88,57,26] },
    'WJEC-History': { maxMarks:210, boundaries:[144,130,116,103,90,77,57,38,19] },
    'WJEC-Latin': { maxMarks:200, boundaries:[172,158,144,127,111,95,74,54,34] },
    'WJEC-Media Studies': { maxMarks:200, boundaries:[161,149,138,123,108,94,70,46,22] },
    'WJEC-Music': { maxMarks:240, boundaries:[202,189,176,160,145,130,104,78,52] },
    'WJEC-Physical Education': { maxMarks:200, boundaries:[183,171,160,143,126,110,81,52,24] },
    'WJEC-Religious Studies': { maxMarks:252, boundaries:[212,195,178,156,134,112,80,48,16] },
    'WJEC-Sociology': { maxMarks:200, boundaries:[165,154,143,127,112,97,70,44,18] },
    'WJEC-Mathematics-Higher': { maxMarks:240, boundaries:[196,155,115,85,56,27,12,null,null] },
    'WJEC-Mathematics-Foundation': { maxMarks:240, boundaries:[null,null,null,null,141,111,81,51,21] },
    'WJEC-French-Higher': { maxMarks:240, boundaries:[195,170,146,128,110,92,83,null,null] },
    'WJEC-French-Foundation': { maxMarks:240, boundaries:[null,null,null,null,158,138,103,68,34] },
    'WJEC-German-Higher': { maxMarks:240, boundaries:[184,166,148,131,114,98,90,null,null] },
    'WJEC-German-Foundation': { maxMarks:240, boundaries:[null,null,null,null,170,154,119,84,50] },
    'WJEC-Spanish-Higher': { maxMarks:240, boundaries:[190,168,146,130,115,100,92,null,null] },
    'WJEC-Spanish-Foundation': { maxMarks:240, boundaries:[null,null,null,null,178,157,120,83,46] },

    // ── Edexcel AS-Level additions, real June 2025 boundaries (Pearson) — board had zero AS-Level coverage before ──
    'Edexcel-Mathematics-N/A-ASLevel': { maxMarks:160, level:'AS-Level', boundaries:[108, 95, 82, 69, 57], grades:['A','B','C','D','E'] },
    'Edexcel-Biology-N/A-ASLevel': { maxMarks:160, level:'AS-Level', boundaries:[92, 81, 70, 60, 50], grades:['A','B','C','D','E'] },
    'Edexcel-Chemistry-N/A-ASLevel': { maxMarks:160, level:'AS-Level', boundaries:[106, 92, 78, 64, 51], grades:['A','B','C','D','E'] },
    'Edexcel-Physics-N/A-ASLevel': { maxMarks:160, level:'AS-Level', boundaries:[102, 87, 72, 57, 43], grades:['A','B','C','D','E'] },
    'Edexcel-History-N/A-ASLevel': { maxMarks:100, level:'AS-Level', boundaries:[81, 72, 63, 54, 46], grades:['A','B','C','D','E'] },
    'Edexcel-Geography-N/A-ASLevel': { maxMarks:180, level:'AS-Level', boundaries:[119, 107, 95, 83, 72], grades:['A','B','C','D','E'] },
    'Edexcel-Business-N/A-ASLevel': { maxMarks:160, level:'AS-Level', boundaries:[103, 91, 80, 69, 58], grades:['A','B','C','D','E'] },
    'Edexcel-Economics-N/A-ASLevel': { maxMarks:160, level:'AS-Level', boundaries:[115, 104, 93, 82, 72], grades:['A','B','C','D','E'] },
    'Edexcel-Psychology-N/A-ASLevel': { maxMarks:140, level:'AS-Level', boundaries:[77, 68, 59, 50, 42], grades:['A','B','C','D','E'] },

    // ── OCR AS-Level additions, real June 2025 boundaries (Cambridge OCR) — board had zero AS-Level coverage before ──
    'OCR-Biology-N/A-ASLevel': { maxMarks:140, level:'AS-Level', boundaries:[87, 78, 69, 60, 51], grades:['A','B','C','D','E'] },
    'OCR-Chemistry-N/A-ASLevel': { maxMarks:140, level:'AS-Level', boundaries:[113, 99, 85, 72, 59], grades:['A','B','C','D','E'] },
    'OCR-Physics-N/A-ASLevel': { maxMarks:140, level:'AS-Level', boundaries:[93, 81, 69, 57, 46], grades:['A','B','C','D','E'] },
    'OCR-Computer Science-N/A-ASLevel': { maxMarks:140, level:'AS-Level', boundaries:[102, 88, 74, 61, 48], grades:['A','B','C','D','E'] },
    'OCR-History-N/A-ASLevel': { maxMarks:100, level:'AS-Level', boundaries:[67, 57, 48, 39, 30], grades:['A','B','C','D','E'] },
    'OCR-Geography-N/A-ASLevel': { maxMarks:150, level:'AS-Level', boundaries:[91, 80, 70, 60, 50], grades:['A','B','C','D','E'] },

    // ── WJEC/Eduqas AS-Level additions, real June 2025 boundaries (Eduqas) — board had zero AS-Level coverage before ──
    'WJEC-Biology-N/A-ASLevel': { maxMarks:150, level:'AS-Level', boundaries:[89, 79, 69, 59, 50], grades:['A','B','C','D','E'] },
    'WJEC-Chemistry-N/A-ASLevel': { maxMarks:160, level:'AS-Level', boundaries:[96, 82, 68, 55, 42], grades:['A','B','C','D','E'] },
    'WJEC-Physics-N/A-ASLevel': { maxMarks:150, level:'AS-Level', boundaries:[106, 95, 84, 73, 62], grades:['A','B','C','D','E'] },
    'WJEC-Geography-N/A-ASLevel': { maxMarks:200, level:'AS-Level', boundaries:[124, 111, 98, 85, 72], grades:['A','B','C','D','E'] },
    'WJEC-English Literature-N/A-ASLevel': { maxMarks:200, level:'AS-Level', boundaries:[144, 128, 113, 98, 83], grades:['A','B','C','D','E'] },

    // ── CCEA AS/A-Level additions — real UMS boundaries, stable for the specification's lifetime per CCEA's own documentation, so applied to every year (2025) ──
    'CCEA-Biology-N/A-ASLevel': { maxMarks:160, level:'AS-Level', boundaries:[128, 112, 96, 80, 64], grades:['A','B','C','D','E'] },
    'CCEA-Business Studies-N/A-ASLevel': { maxMarks:160, level:'AS-Level', boundaries:[128, 112, 96, 80, 64], grades:['A','B','C','D','E'] },
    'CCEA-Chemistry-N/A-ASLevel': { maxMarks:160, level:'AS-Level', boundaries:[128, 112, 96, 80, 64], grades:['A','B','C','D','E'] },
    'CCEA-Geography-N/A-ASLevel': { maxMarks:160, level:'AS-Level', boundaries:[128, 112, 96, 80, 64], grades:['A','B','C','D','E'] },
    'CCEA-History-N/A-ASLevel': { maxMarks:200, level:'AS-Level', boundaries:[160, 140, 120, 100, 80], grades:['A','B','C','D','E'] },
    'CCEA-Mathematics-N/A-ASLevel': { maxMarks:160, level:'AS-Level', boundaries:[128, 112, 96, 80, 64], grades:['A','B','C','D','E'] },
    'CCEA-Physics-N/A-ASLevel': { maxMarks:240, level:'AS-Level', boundaries:[192, 168, 144, 120, 96], grades:['A','B','C','D','E'] },
    'CCEA-Technology and Design-N/A-ASLevel': { maxMarks:240, level:'AS-Level', boundaries:[192, 168, 144, 120, 96], grades:['A','B','C','D','E'] },
    'CCEA-Biology-N/A-Alevel': { maxMarks:400, level:'A-Level', boundaries:[320, 280, 240, 200, 160], grades:['A','B','C','D','E'], note:'A* deliberately not included — CCEA awards A* only when a candidate achieves grade A overall AND 90% UMS aggregation specifically across their A2 units, a compound rule this single total-UMS threshold cannot correctly represent' },
    'CCEA-Business Studies-N/A-Alevel': { maxMarks:300, level:'A-Level', boundaries:[240, 210, 180, 150, 120], grades:['A','B','C','D','E'], note:'A* deliberately not included — CCEA awards A* only when a candidate achieves grade A overall AND 90% UMS aggregation specifically across their A2 units, a compound rule this single total-UMS threshold cannot correctly represent' },
    'CCEA-Chemistry-N/A-Alevel': { maxMarks:400, level:'A-Level', boundaries:[320, 280, 240, 200, 160], grades:['A','B','C','D','E'], note:'A* deliberately not included — CCEA awards A* only when a candidate achieves grade A overall AND 90% UMS aggregation specifically across their A2 units, a compound rule this single total-UMS threshold cannot correctly represent' },
    'CCEA-Geography-N/A-Alevel': { maxMarks:500, level:'A-Level', boundaries:[400, 350, 300, 250, 200], grades:['A','B','C','D','E'], note:'A* deliberately not included — CCEA awards A* only when a candidate achieves grade A overall (400+/500) AND 90% UMS aggregation specifically across their A2 units, a compound rule this single total-UMS threshold cannot correctly represent. maxMarks corrected from 400 to the confirmed real 500 per CCEA-own Geography grade-boundaries page' },
    'CCEA-History-N/A-Alevel': { maxMarks:300, level:'A-Level', boundaries:[240, 210, 180, 150, 120], grades:['A','B','C','D','E'], note:'A* deliberately not included — CCEA awards A* only when a candidate achieves grade A overall AND 90% UMS aggregation specifically across their A2 units, a compound rule this single total-UMS threshold cannot correctly represent' },
    'CCEA-Mathematics-N/A-Alevel': { maxMarks:400, level:'A-Level', boundaries:[320, 280, 240, 200, 160], grades:['A','B','C','D','E'], note:'A* deliberately not included — CCEA awards A* only when a candidate achieves grade A overall AND 90% UMS aggregation specifically across their A2 units, a compound rule this single total-UMS threshold cannot correctly represent' },
    'CCEA-Physics-N/A-Alevel': { maxMarks:300, level:'A-Level', boundaries:[240, 210, 180, 150, 120], grades:['A','B','C','D','E'], note:'A* deliberately not included — CCEA awards A* only when a candidate achieves grade A overall AND 90% UMS aggregation specifically across their A2 units, a compound rule this single total-UMS threshold cannot correctly represent' },
    'CCEA-Technology and Design-N/A-Alevel': { maxMarks:300, level:'A-Level', boundaries:[240, 210, 180, 150, 120], grades:['A','B','C','D','E'], note:'A* deliberately not included — CCEA awards A* only when a candidate achieves grade A overall AND 90% UMS aggregation specifically across their A2 units, a compound rule this single total-UMS threshold cannot correctly represent' },

    // ── WJEC/Eduqas A-Level additions, real June 2025 boundaries (Eduqas) — board had zero A-Level paper specs or boundaries before this ──
    'WJEC-Biology-N/A-Alevel': { maxMarks:300, level:'A-Level', boundaries:[230, 203, 172, 142, 112, 82], grades:['A*','A','B','C','D','E'] },
    'WJEC-Business-N/A-Alevel': { maxMarks:240, level:'A-Level', boundaries:[179, 166, 143, 120, 98, 76], grades:['A*','A','B','C','D','E'] },
    'WJEC-Chemistry-N/A-Alevel': { maxMarks:300, level:'A-Level', boundaries:[215, 187, 159, 132, 105, 78], grades:['A*','A','B','C','D','E'] },
    'WJEC-Computer Science-N/A-Alevel': { maxMarks:500, level:'A-Level', boundaries:[393, 347, 289, 231, 174, 117], grades:['A*','A','B','C','D','E'] },
    'WJEC-Design & Technology (Fashion and Textiles)-N/A-Alevel': { maxMarks:200, level:'A-Level', boundaries:[164, 149, 130, 111, 92, 73], grades:['A*','A','B','C','D','E'] },
    'WJEC-Design & Technology (Product Design)-N/A-Alevel': { maxMarks:200, level:'A-Level', boundaries:[164, 149, 130, 111, 92, 73], grades:['A*','A','B','C','D','E'] },
    'WJEC-Drama and Theatre-N/A-Alevel': { maxMarks:300, level:'A-Level', boundaries:[279, 260, 229, 198, 167, 137], grades:['A*','A','B','C','D','E'] },
    'WJEC-Economics-N/A-Alevel': { maxMarks:360, level:'A-Level', boundaries:[272, 230, 193, 156, 120, 84], grades:['A*','A','B','C','D','E'] },
    'WJEC-English Language-N/A-Alevel': { maxMarks:400, level:'A-Level', boundaries:[339, 306, 258, 211, 164, 117], grades:['A*','A','B','C','D','E'] },
    'WJEC-English Lang & Literature-N/A-Alevel': { maxMarks:400, level:'A-Level', boundaries:[304, 267, 222, 178, 134, 90], grades:['A*','A','B','C','D','E'] },
    'WJEC-English Literature-N/A-Alevel': { maxMarks:400, level:'A-Level', boundaries:[315, 286, 239, 192, 145, 98], grades:['A*','A','B','C','D','E'] },
    'WJEC-Film Studies-N/A-Alevel': { maxMarks:400, level:'A-Level', boundaries:[339, 312, 264, 216, 168, 120], grades:['A*','A','B','C','D','E'] },
    'WJEC-French-N/A-Alevel': { maxMarks:200, level:'A-Level', boundaries:[176, 160, 139, 118, 97, 76], grades:['A*','A','B','C','D','E'] },
    'WJEC-Geography-N/A-Alevel': { maxMarks:400, level:'A-Level', boundaries:[329, 295, 253, 211, 170, 129], grades:['A*','A','B','C','D','E'] },
    'WJEC-German-N/A-Alevel': { maxMarks:200, level:'A-Level', boundaries:[180, 160, 138, 116, 95, 74], grades:['A*','A','B','C','D','E'] },
    'WJEC-Law-N/A-Alevel': { maxMarks:200, level:'A-Level', boundaries:[153, 138, 117, 96, 76, 56], grades:['A*','A','B','C','D','E'] },
    'WJEC-Media Studies-N/A-Alevel': { maxMarks:300, level:'A-Level', boundaries:[229, 200, 167, 135, 103, 71], grades:['A*','A','B','C','D','E'] },
    'WJEC-Physical Education-N/A-Alevel': { maxMarks:300, level:'A-Level', boundaries:[254, 236, 209, 182, 155, 129], grades:['A*','A','B','C','D','E'] },
    'WJEC-Physics-N/A-Alevel': { maxMarks:320, level:'A-Level', boundaries:[262, 234, 196, 158, 120, 82], grades:['A*','A','B','C','D','E'] },
    'WJEC-Psychology-N/A-Alevel': { maxMarks:300, level:'A-Level', boundaries:[209, 184, 152, 120, 89, 58], grades:['A*','A','B','C','D','E'] },
    'WJEC-Religious Studies-N/A-Alevel': { maxMarks:300, level:'A-Level', boundaries:[240, 205, 169, 134, 99, 64], grades:['A*','A','B','C','D','E'] },
    'WJEC-Sociology-N/A-Alevel': { maxMarks:300, level:'A-Level', boundaries:[233, 213, 179, 145, 112, 79], grades:['A*','A','B','C','D','E'] },
    'WJEC-Spanish-N/A-Alevel': { maxMarks:200, level:'A-Level', boundaries:[183, 166, 141, 116, 91, 67], grades:['A*','A','B','C','D','E'] },
},

  // ─── 2024 ──────────────────────────────────────────────────────────────────
  2024: {
    // Whole-qualification boundaries below marked with a '// <board document>' tag were taken from the exam boards' own published documents (checked 2026-11),
    // replacing the earlier '~estimated' or per-paper placeholder values. Documents used:
    //   OCR GCSE (9-1) grade boundaries June 2024 — ocr.org.uk/Images/714692-gcse-grade-boundaries-june-2024.pdf
    //   OCR AS and A Level grade boundaries June 2024 — ocr.org.uk/Images/714687-as-and-a-level-grade-boundaries-june-2024.pdf
    //   AQA A-level grade boundaries June 2024 — filestore.aqa.org.uk/over/stat_pdf/AQA-A-LEVEL-GDE-BDY-JUN-2024.PDF
    //   Pearson Edexcel GCSE (9-1) grade boundaries June 2024 — qualifications.pearson.com/content/dam/pdf/Support/Grade-boundaries/GCSE/grade-boundaries-june-2024-gcse.pdf
    //   Pearson Edexcel GCE AS and A level grade boundaries June 2024 — qualifications.pearson.com/content/dam/pdf/Support/Grade-boundaries/A-level/grade-boundaries-june-2024-gce.pdf
    //   AQA GCSE grade boundaries June 2024 — filestore.aqa.org.uk/over/stat_pdf/AQA-GCSE-GDE-BDY-JUN-2024.PDF
    // Entries that still say '~estimated' have not been checked against a board document.
    // ── AQA GCSE ─────────────────────────────────────────────────────────────
    'AQA-Mathematics-Higher':            { maxMarks:240, boundaries:[219,191,163,129,95,61,44,null,null] },
    'AQA-Mathematics-Foundation':        { maxMarks:240, boundaries:[null,null,null,null,186,157,117,77,37] },
    'AQA-Further Mathematics':           { maxMarks:80,  boundaries:[72,64,56,48,40,32,24,16,8], note:'~estimated' },
    'AQA-English Language':              { maxMarks:160, boundaries:[121,111,102,92,82,73,54,35,16] },
    'AQA-English Literature':            { maxMarks:160, boundaries:[137,121,106,90,74,58,42,27,12] },
    'AQA-English Literature-P1': { maxMarks:64, boundaries:[55,49,44,38,32,27,19,12,5] }, // AQA GCSE grade boundaries June 2024 8702/1 English Literature Paper 1
    'AQA-English Literature-P2': { maxMarks:96, boundaries:[82,72,62,51,41,31,23,15,7] }, // AQA GCSE grade boundaries June 2024 8702/2 English Literature Paper 2
    'AQA-Biology-Higher':                { maxMarks:200, boundaries:[141,126,112,90,69,48,37,null,null] },
    'AQA-Biology-Foundation':            { maxMarks:200, boundaries:[null,null,null,null,132,113,82,52,22] },
    'AQA-Chemistry-Higher':              { maxMarks:200, boundaries:[149,130,112,90,68,46,35,null,null] },
    'AQA-Chemistry-Foundation':          { maxMarks:200, boundaries:[null,null,null,null,133,112,82,53,24] },
    'AQA-Physics-Higher':                { maxMarks:200, boundaries:[151,136,122,103,85,67,58,null,null] },
    'AQA-Physics-Foundation':            { maxMarks:200, boundaries:[null,null,null,null,136,122,89,56,24] },
    'AQA-Combined Science-Higher': { maxMarks:420, boundaries:[289,270,251,233,215,194,173,153,133,113,93,83], grades:['9-9','9-8','8-8','8-7','7-7','7-6','6-6','6-5','5-5','5-4','4-4','4-3'], note:'Combined Science: Trilogy (8464)' }, // AQA GCSE grade boundaries June 2024 8464 Combined Science: Trilogy
    'AQA-Combined Science-Foundation': { maxMarks:420, boundaries:[266,245,225,198,171,144,117,90,63], grades:['5-5','5-4','4-4','4-3','3-3','3-2','2-2','2-1','1-1'], note:'Combined Science: Trilogy (8464)' }, // AQA GCSE grade boundaries June 2024 8464 Combined Science: Trilogy
    'AQA-Geography':                     { maxMarks:252, boundaries:[202,182,162,142,123,104,76,48,20] },
    'AQA-Geography-P1': { maxMarks:88, boundaries:[71,64,58,51,44,38,28,18,9] }, // AQA GCSE grade boundaries June 2024 8035/1 Geography Paper 1
    'AQA-Geography-P2': { maxMarks:88, boundaries:[71,63,56,49,42,35,25,15,6] }, // AQA GCSE grade boundaries June 2024 8035/2 Geography Paper 2
    'AQA-Geography-P3': { maxMarks:76, boundaries:[60,54,48,42,36,31,22,13,5] }, // AQA GCSE grade boundaries June 2024 8035/3 Geography Paper 3
    'AQA-History': { maxMarks:168, boundaries:[118,106,94,82,70,58,41,25,9], note:'Option JB shown; the published option combinations differ by a few marks (grade 9: 111 to 123)' }, // AQA GCSE grade boundaries June 2024 8145 option JB
    'AQA-Religious Studies': { maxMarks:204, boundaries:[177,165,153,137,121,105,77,49,22], note:'Religious Studies A (8062), option TA shown; the published option combinations differ by up to 10 marks at grade 9 (170 to 180)' }, // AQA GCSE grade boundaries June 2024 8062 Religious Studies A option TA
    'AQA-Sociology':                     { maxMarks:200, boundaries:[158,147,136,120,105,90,64,38,12] },
    'AQA-Psychology':                    { maxMarks:200, boundaries:[158,144,130,111,92,74,53,32,11] },
    'AQA-Media Studies':                 { maxMarks:240, boundaries:[189,175,162,142,123,104,76,48,21] },
    'AQA-Business':              { maxMarks:180, boundaries:[135,126,117,104,92,80,58,36,14] },
    'AQA-Food Preparation & Nutrition':  { maxMarks:200, boundaries:[174,160,146,129,112,96,71,46,21] },
    'AQA-Physical Education':            { maxMarks:260, boundaries:[206,192,178,160,143,126,95,64,34] },
    'AQA-Drama':                         { maxMarks:200, boundaries:[165,153,142,126,110,94,70,46,23] },
    'AQA-Music':                         { maxMarks:240, boundaries:[197,184,171,155,140,125,98,71,45] },
    'AQA-Design & Technology':           { maxMarks:200, boundaries:[174,159,145,128,111,94,69,45,21] },
    'AQA-Statistics':                    { maxMarks:100, boundaries:[76,68,60,51,43,34,25,16,8], note:'~estimated' },
    'AQA-German-Higher':                 { maxMarks:240, boundaries:[202,180,159,140,122,104,95,null,null] },
    'AQA-French-Higher':                 { maxMarks:240, boundaries:[195,172,150,135,121,107,100,null,null] },
    'AQA-Spanish-Higher':                { maxMarks:240, boundaries:[195,170,145,130,116,102,95,null,null] },
    // ── OCR GCSE ─────────────────────────────────────────────────────────────
    'OCR-Computer Science': { maxMarks:160, boundaries:[136,126,117,102,87,72,52,32,13] }, // OCR GCSE grade boundaries June 2024, overall rows J277
    'OCR-Mathematics-Higher': { maxMarks:300, boundaries:[245,195,145,110,76,42,25,null,null] }, // OCR GCSE grade boundaries June 2024, overall rows J560
    'OCR-Mathematics-Foundation': { maxMarks:300, boundaries:[null,null,null,null,180,131,93,55,18] }, // OCR GCSE grade boundaries June 2024, overall rows J560
    'OCR-Geography': { maxMarks:200, boundaries:[158,145,132,118,105,92,67,43,19], note:'Geography B (J384) shown; Geography A (J383) boundaries are 157/141/126/110/95/80/57/35/13' }, // OCR GCSE grade boundaries June 2024, overall rows J384 Geography B
    'OCR-History': { maxMarks:210, boundaries:[148,130,113,99,86,73,53,33,14], note:'History B (J411), option AB (components 11+21+33) shown; the published option combinations differ by up to 16 marks at grade 9 (144 to 160)' }, // OCR GCSE grade boundaries June 2024, overall rows J411 History B option AB
    'OCR-History A': { maxMarks:210, boundaries:[170,155,140,123,106,90,64,38,13], note:'Option AA (components 01+08+11) shown; the published option combinations differ by up to 13 marks at grade 9 (158 to 171)' }, // OCR GCSE grade boundaries June 2024, overall rows J410 History A option AA
    'OCR-History B': { maxMarks:210, boundaries:[148,130,113,99,86,73,53,33,14], note:'Option AB (components 11+21+33) shown; the published option combinations differ by up to 16 marks at grade 9 (144 to 160)' }, // OCR GCSE grade boundaries June 2024, overall rows J411 History B option AB
    'OCR-English Language': { maxMarks:160, boundaries:[130,119,109,97,85,73,57,41,26] }, // OCR GCSE grade boundaries June 2024, overall rows J351
    'OCR-English Literature': { maxMarks:160, boundaries:[133,118,103,84,66,48,36,24,13] }, // OCR GCSE grade boundaries June 2024, overall rows J352
    'OCR-Biology-Higher': { maxMarks:180, boundaries:[142,131,121,104,87,70,61,null,null] }, // OCR GCSE grade boundaries June 2024, overall rows J247 Gateway Biology A
    'OCR-Biology-Foundation': { maxMarks:180, boundaries:[null,null,null,null,111,94,69,45,21] }, // OCR GCSE grade boundaries June 2024, overall rows J247 Gateway Biology A
    'OCR-Chemistry-Higher': { maxMarks:180, boundaries:[154,140,127,107,87,68,58,null,null] }, // OCR GCSE grade boundaries June 2024, overall rows J248 Gateway Chemistry A
    'OCR-Chemistry-Foundation': { maxMarks:180, boundaries:[null,null,null,null,114,100,75,50,26] }, // OCR GCSE grade boundaries June 2024, overall rows J248 Gateway Chemistry A
    'OCR-Physics-Higher': { maxMarks:180, boundaries:[147,135,123,104,85,66,56,null,null] }, // OCR GCSE grade boundaries June 2024, overall rows J249 Gateway Physics A
    'OCR-Physics-Foundation': { maxMarks:180, boundaries:[null,null,null,null,115,102,77,52,28] }, // OCR GCSE grade boundaries June 2024, overall rows J249 Gateway Physics A
    'OCR-Religious Studies': { maxMarks:252, boundaries:[199,183,167,146,125,105,78,51,25], note:'Option AA (components 01+02+06) shown; the published option combinations differ by up to 7 marks at grade 9 (192 to 199)' }, // OCR GCSE grade boundaries June 2024, overall rows J625 option AA
    'OCR-Sociology':                     { maxMarks:80,  boundaries:[62,57,52,46,40,33,24,15,7], note:'~estimated' },
    'OCR-Psychology': { maxMarks:180, boundaries:[143,132,121,105,89,74,55,37,19] }, // OCR GCSE grade boundaries June 2024, overall rows J203
    'OCR-Business': { maxMarks:160, boundaries:[116,106,96,84,72,60,44,29,14] }, // OCR GCSE grade boundaries June 2024, overall rows J204
    'OCR-Media Studies': { maxMarks:200, boundaries:[163,152,141,125,109,94,69,44,20] }, // OCR GCSE grade boundaries June 2024, overall rows J200
    'OCR-Physical Education': { maxMarks:200, boundaries:[160,150,141,128,115,103,77,51,26] }, // OCR GCSE grade boundaries June 2024, overall rows J587
    'OCR-Economics': { maxMarks:160, boundaries:[118,107,97,84,71,58,44,31,18] }, // OCR GCSE grade boundaries June 2024, overall rows J205
    'OCR-Drama': { maxMarks:200, boundaries:[177,167,158,143,129,115,87,59,32] }, // OCR GCSE grade boundaries June 2024, overall rows J316
    'OCR-Music': { maxMarks:200, boundaries:[170,159,149,136,124,112,90,68,47] }, // OCR GCSE grade boundaries June 2024, overall rows J536
    'OCR-Food Preparation & Nutrition': { maxMarks:300, boundaries:[235,212,190,167,145,123,92,61,31] }, // OCR GCSE grade boundaries June 2024, overall rows J309
    'OCR-Design & Technology': { maxMarks:200, boundaries:[152,137,122,106,90,75,54,34,14] }, // OCR GCSE grade boundaries June 2024, overall rows J310
    // ── Edexcel GCSE ─────────────────────────────────────────────────────────
    'Edexcel-Mathematics-Higher': { maxMarks:240, boundaries:[197,167,137,105,73,42,26,null,null] }, // Pearson Edexcel GCSE grade boundaries June 2024, overall rows 1MA1
    'Edexcel-Mathematics-Foundation': { maxMarks:240, boundaries:[null,null,null,null,175,142,103,65,27] }, // Pearson Edexcel GCSE grade boundaries June 2024, overall rows 1MA1
    'Edexcel-Business': { maxMarks:180, boundaries:[147,137,128,114,100,86,62,39,16] }, // Pearson Edexcel GCSE grade boundaries June 2024, overall rows 1BS0
    'Edexcel-English Language': { maxMarks:160, boundaries:[132,123,114,104,94,84,64,45,26] }, // Pearson Edexcel GCSE grade boundaries June 2024, overall rows 1EN0
    'Edexcel-English Literature': { maxMarks:160, boundaries:[133,122,112,98,84,70,51,33,15] }, // Pearson Edexcel GCSE grade boundaries June 2024, overall rows 1ET0
    'Edexcel-History': { maxMarks:168, boundaries:[146,134,122,108,94,81,60,39,18], note:'Paper combination 11/2T/31 shown; the published combinations differ by a few marks (grade 9: 140 to 154)' }, // Pearson Edexcel GCSE grade boundaries June 2024, overall rows 1HI0 paper combination 11 2T 31
    'Edexcel-Geography': { maxMarks:256, boundaries:[209,193,177,157,138,119,84,50,16], note:'Geography A (1GA0) shown; Geography B (1GB0) boundaries are 210/193/177/158/139/120/86/52/19' }, // Pearson Edexcel GCSE grade boundaries June 2024, overall rows 1GA0 Geography A
    'Edexcel-Geography A': { maxMarks:256, boundaries:[209,193,177,157,138,119,84,50,16] }, // Pearson Edexcel GCSE grade boundaries June 2024, overall rows 1GA0
    'Edexcel-Geography B': { maxMarks:256, boundaries:[210,193,177,158,139,120,86,52,19] }, // Pearson Edexcel GCSE grade boundaries June 2024, overall rows 1GB0
    'Edexcel-Religious Studies': { maxMarks:204, boundaries:[149,136,124,111,98,85,60,35,11], note:'Religious Studies A (1RA0), paper combination 1A/2C/4A shown; the published combinations differ by up to about 25 marks (grade 9: 139 to 165)' }, // Pearson Edexcel GCSE grade boundaries June 2024, overall rows 1RA0 paper combination 1A 2C 4A
    'Edexcel-Religious Studies A': { maxMarks:204, boundaries:[149,136,124,111,98,85,60,35,11], note:'Paper combination 1A/2C/4A shown; the published combinations differ by up to about 25 marks (grade 9: 139 to 165)' }, // Pearson Edexcel GCSE grade boundaries June 2024, overall rows 1RA0 paper combination 1A 2C 4A
    'Edexcel-Religious Studies B': { maxMarks:204, boundaries:[149,138,128,114,101,88,63,38,13], note:'Religious Studies B (1RB0), paper combination 1B/3D shown; the published combinations differ by up to about 30 marks (grade 9: 131 to 160)' }, // Pearson Edexcel GCSE grade boundaries June 2024, overall rows 1RB0 paper combination 1B 3D
    'Edexcel-Economics':                 { maxMarks:80,  boundaries:[63,56,50,43,36,29,21,13,6], note:'~estimated' },
    'Edexcel-Biology-Higher': { maxMarks:200, boundaries:[166,152,139,116,93,71,60,null,null] }, // Pearson Edexcel GCSE grade boundaries June 2024, overall rows 1BI0
    'Edexcel-Biology-Foundation': { maxMarks:200, boundaries:[null,null,null,null,130,111,81,51,22] }, // Pearson Edexcel GCSE grade boundaries June 2024, overall rows 1BI0
    'Edexcel-Chemistry-Higher': { maxMarks:200, boundaries:[148,128,109,87,66,45,34,null,null] }, // Pearson Edexcel GCSE grade boundaries June 2024, overall rows 1CH0
    'Edexcel-Chemistry-Foundation': { maxMarks:200, boundaries:[null,null,null,null,119,99,75,51,28] }, // Pearson Edexcel GCSE grade boundaries June 2024, overall rows 1CH0
    'Edexcel-Physics-Higher': { maxMarks:200, boundaries:[161,146,131,109,87,66,55,null,null] }, // Pearson Edexcel GCSE grade boundaries June 2024, overall rows 1PH0
    'Edexcel-Physics-Foundation': { maxMarks:200, boundaries:[null,null,null,null,135,119,90,62,34] }, // Pearson Edexcel GCSE grade boundaries June 2024, overall rows 1PH0
    'Edexcel-Combined Science-Higher': { maxMarks:360, boundaries:[272,256,240,225,210,190,170,151,132,113,94,84], grades:['9-9','9-8','8-8','8-7','7-7','7-6','6-6','6-5','5-5','5-4','4-4','4-3'] }, // Pearson Edexcel GCSE grade boundaries June 2024, overall rows 1SC0
    'Edexcel-Combined Science-Foundation': { maxMarks:360, boundaries:[217,197,178,155,132,109,86,63,41], grades:['5-5','5-4','4-4','4-3','3-3','3-2','2-2','2-1','1-1'] }, // Pearson Edexcel GCSE grade boundaries June 2024, overall rows 1SC0
    'Edexcel-Computer Science': { maxMarks:150, boundaries:[119,105,91,76,61,47,34,21,8] }, // Pearson Edexcel GCSE grade boundaries June 2024, overall rows 1CP2
    'Edexcel-Psychology': { maxMarks:180, boundaries:[121,109,97,83,70,57,42,27,12] }, // Pearson Edexcel GCSE grade boundaries June 2024, overall rows 1PS0
    'Edexcel-Sociology':                 { maxMarks:90,  boundaries:[71,65,58,51,43,35,25,16,8], note:'~estimated' },
    'Edexcel-Physical Education': { maxMarks:350, boundaries:[278,261,245,223,201,180,138,96,55] }, // Pearson Edexcel GCSE grade boundaries June 2024, overall rows 1PE0
    'Edexcel-Drama': { maxMarks:240, boundaries:[200,188,176,160,144,128,96,64,32] }, // Pearson Edexcel GCSE grade boundaries June 2024, overall rows 1DR0
    'Edexcel-Music': { maxMarks:200, boundaries:[170,160,150,137,124,111,88,65,43] }, // Pearson Edexcel GCSE grade boundaries June 2024, overall rows 1MU0
    'Edexcel-Statistics':                { maxMarks:80,  boundaries:[63,56,50,43,36,29,21,13,6], note:'~estimated' },
    'Edexcel-Statistics-Higher': { maxMarks:160, boundaries:[125,106,87,67,47,28,18,null,null] }, // Pearson Edexcel GCSE grade boundaries June 2024, overall rows 1ST0
    'Edexcel-Statistics-Foundation': { maxMarks:160, boundaries:[null,null,null,null,92,70,50,31,12] }, // Pearson Edexcel GCSE grade boundaries June 2024, overall rows 1ST0
    // ── WJEC GCSE ────────────────────────────────────────────────────────────
    'WJEC-Mathematics-Higher':           { maxMarks:80,  boundaries:[64,56,48,39,31,23,17,11,5], note:'~estimated' },
    'WJEC-Mathematics-Foundation':       { maxMarks:80,  boundaries:[58,51,44,37,30,22,16,11,5], note:'~estimated' },
    'WJEC-English Language':             { maxMarks:80,  boundaries:[58,52,46,39,33,27,20,13,6], note:'~estimated' },
    'WJEC-English Literature':           { maxMarks:80,  boundaries:[64,57,50,43,36,28,20,13,6], note:'~estimated' },
    'WJEC-Biology-Higher':               { maxMarks:100, boundaries:[69,61,53,42,32,21,16,10,5], note:'~estimated' },
    'WJEC-Biology-Foundation':           { maxMarks:100, boundaries:[53,47,41,35,29,23,17,11,6], note:'~estimated' },
    'WJEC-Chemistry-Higher':             { maxMarks:100, boundaries:[71,63,54,43,32,21,16,10,5], note:'~estimated' },
    'WJEC-Chemistry-Foundation':         { maxMarks:100, boundaries:[52,46,40,34,28,22,16,11,5], note:'~estimated' },
    'WJEC-Physics-Higher':               { maxMarks:100, boundaries:[70,62,53,43,32,21,16,10,5], note:'~estimated' },
    'WJEC-Physics-Foundation':           { maxMarks:100, boundaries:[52,46,40,34,28,22,16,11,5], note:'~estimated' },
    'WJEC-Geography':                    { maxMarks:80,  boundaries:[63,56,49,42,35,28,20,13,6], note:'~estimated' },
    'WJEC-History':                      { maxMarks:80,  boundaries:[63,56,49,42,35,28,20,13,6], note:'~estimated' },
    // ── CCEA GCSE ────────────────────────────────────────────────────────────
    'CCEA-Mathematics-Higher':           { maxMarks:100, boundaries:[77,68,59,49,39,29,21,14,7], grades:['A*','A','B','C*','C','D','E','F','G'], note:'~estimated' },
    'CCEA-Mathematics-Foundation':       { maxMarks:100, boundaries:[63,56,49,42,35,28,20,13,6], grades:['A*','A','B','C*','C','D','E','F','G'], note:'~estimated' },
    'CCEA-English Language':             { maxMarks:80,  boundaries:[60,54,48,41,34,28,20,13,6], grades:['A*','A','B','C*','C','D','E','F','G'], note:'~estimated' },
    'CCEA-English Literature':           { maxMarks:60,  boundaries:[47,42,37,32,27,22,16,10,5], grades:['A*','A','B','C*','C','D','E','F','G'], note:'~estimated' },
    'CCEA-Biology-Higher':               { maxMarks:100, boundaries:[70,62,54,43,33,22,16,11,5], grades:['A*','A','B','C*','C','D','E','F','G'], note:'~estimated' },
    'CCEA-Biology-Foundation':           { maxMarks:100, boundaries:[53,47,41,35,29,23,17,11,6], grades:['A*','A','B','C*','C','D','E','F','G'], note:'~estimated' },
    'CCEA-Chemistry-Higher':             { maxMarks:100, boundaries:[73,64,55,44,33,22,17,11,6], grades:['A*','A','B','C*','C','D','E','F','G'], note:'~estimated' },
    'CCEA-Chemistry-Foundation':         { maxMarks:100, boundaries:[52,46,40,34,28,22,16,11,5], grades:['A*','A','B','C*','C','D','E','F','G'], note:'~estimated' },
    'CCEA-Physics-Higher':               { maxMarks:100, boundaries:[71,63,54,43,33,22,16,11,5], grades:['A*','A','B','C*','C','D','E','F','G'], note:'~estimated' },
    'CCEA-Physics-Foundation':           { maxMarks:100, boundaries:[52,46,40,34,28,22,16,11,5], grades:['A*','A','B','C*','C','D','E','F','G'], note:'~estimated' },
    'CCEA-Geography':                    { maxMarks:75,  boundaries:[59,53,47,41,34,28,20,13,6], grades:['A*','A','B','C*','C','D','E','F','G'], note:'~estimated' },
    'CCEA-History':                      { maxMarks:80,  boundaries:[63,56,49,42,35,28,20,13,6], grades:['A*','A','B','C*','C','D','E','F','G'], note:'~estimated' },
    'CCEA-Business Studies':             { maxMarks:80,  boundaries:[63,57,51,44,37,30,22,14,7], grades:['A*','A','B','C*','C','D','E','F','G'], note:'~estimated' },
    'CCEA-Computer Science':             { maxMarks:80,  boundaries:[63,57,51,44,37,30,22,14,7], grades:['A*','A','B','C*','C','D','E','F','G'], note:'~estimated' },
    // ── A-Level 2024 ─────────────────────────────────────────────────────────
    'AQA-Mathematics-N/A-Alevel': { maxMarks:300, level:'A-Level', boundaries:[259,222,184,147,110,73], grades:['A*','A','B','C','D','E'] }, // AQA A-level grade boundaries June 2024 7357
    'AQA-Further Mathematics-N/A-Alevel': { maxMarks:300, level:'A-Level', boundaries:[234,196,162,128,94,60], grades:['A*','A','B','C','D','E'], note:'Option MD shown; option DS is 239/198/164/130/96/62 and option SM is 238/195/160/126/92/58' }, // AQA A-level grade boundaries June 2024 7367 option MD
    'AQA-Biology-N/A-Alevel': { maxMarks:260, level:'A-Level', boundaries:[192,165,140,115,91,67], grades:['A*','A','B','C','D','E'] }, // AQA A-level grade boundaries June 2024 7402
    'AQA-Chemistry-N/A-Alevel': { maxMarks:300, level:'A-Level', boundaries:[239,198,162,126,90,55], grades:['A*','A','B','C','D','E'] }, // AQA A-level grade boundaries June 2024 7405
    'AQA-Physics-N/A-Alevel': { maxMarks:250, level:'A-Level', boundaries:[172,138,114,91,68,45], grades:['A*','A','B','C','D','E'], note:'Option D (Turning points) shown; the other options differ by up to 3 marks at A* (171 to 175)' }, // AQA A-level grade boundaries June 2024 7408 option D
    'AQA-Computer Science-N/A-Alevel': { maxMarks:375, level:'A-Level', boundaries:[298,239,194,149,104,60], grades:['A*','A','B','C','D','E'] }, // AQA A-level grade boundaries June 2024 7517
    'AQA-Psychology-N/A-Alevel': { maxMarks:288, level:'A-Level', boundaries:[220,196,163,130,97,64], grades:['A*','A','B','C','D','E'] }, // AQA A-level grade boundaries June 2024 7182
    'AQA-Sociology-N/A-Alevel': { maxMarks:240, level:'A-Level', boundaries:[186,167,142,117,92,67], grades:['A*','A','B','C','D','E'] }, // AQA A-level grade boundaries June 2024 7192
    'AQA-Economics-N/A-Alevel': { maxMarks:240, level:'A-Level', boundaries:[173,149,127,105,83,61], grades:['A*','A','B','C','D','E'] }, // AQA A-level grade boundaries June 2024 7136
    'AQA-Business-N/A-Alevel': { maxMarks:300, level:'A-Level', boundaries:[210,188,159,131,103,75], grades:['A*','A','B','C','D','E'] }, // AQA A-level grade boundaries June 2024 7132
    'AQA-Geography-N/A-Alevel': { maxMarks:300, level:'A-Level', boundaries:[239,211,179,148,117,86], grades:['A*','A','B','C','D','E'] }, // AQA A-level grade boundaries June 2024 7037
    'AQA-History-N/A-Alevel': { maxMarks:200, level:'A-Level', boundaries:[161,137,114,92,70,48], grades:['A*','A','B','C','D','E'], note:'Option CT shown; the published option combinations differ by up to about 25 marks at A* (146 to 172)' }, // AQA A-level grade boundaries June 2024 7042 option CT
    'AQA-Law-N/A-Alevel': { maxMarks:300, level:'A-Level', boundaries:[218,190,155,120,86,52], grades:['A*','A','B','C','D','E'], note:'Option A shown; option B is 215/188/154/121/88/55' }, // AQA A-level grade boundaries June 2024 7162 option A
    'AQA-French-N/A-Alevel': { maxMarks:400, level:'A-Level', boundaries:[358,325,282,240,198,156], grades:['A*','A','B','C','D','E'] }, // AQA A-level grade boundaries June 2024 7652
    'AQA-German-N/A-Alevel': { maxMarks:400, level:'A-Level', boundaries:[351,304,257,210,163,116], grades:['A*','A','B','C','D','E'] }, // AQA A-level grade boundaries June 2024 7662
    'AQA-Spanish-N/A-Alevel': { maxMarks:400, level:'A-Level', boundaries:[344,303,254,205,156,107], grades:['A*','A','B','C','D','E'] }, // AQA A-level grade boundaries June 2024 7692
    'AQA-Media Studies-N/A-Alevel': { maxMarks:240, level:'A-Level', boundaries:[203,183,152,122,92,62], grades:['A*','A','B','C','D','E'] }, // AQA A-level grade boundaries June 2024 7572
    'AQA-Music-N/A-Alevel': { maxMarks:300, level:'A-Level', boundaries:[242,214,187,160,134,108], grades:['A*','A','B','C','D','E'] }, // AQA A-level grade boundaries June 2024 7272
    'AQA-Philosophy-N/A-Alevel': { maxMarks:200, level:'A-Level', boundaries:[155,133,108,83,59,35], grades:['A*','A','B','C','D','E'] }, // AQA A-level grade boundaries June 2024 7172
    'AQA-Physical Education-N/A-Alevel': { maxMarks:300, level:'A-Level', boundaries:[212,192,166,140,115,90], grades:['A*','A','B','C','D','E'] }, // AQA A-level grade boundaries June 2024 7582
    'AQA-Religious Studies-N/A-Alevel': { maxMarks:200, level:'A-Level', boundaries:[169,141,113,85,57,30], grades:['A*','A','B','C','D','E'], note:'Option A shown (options C and D are the same); option B is 170/142/114/87/60/33 and option E is 170/142/114/86/58/30' }, // AQA A-level grade boundaries June 2024 7062 option A
    'AQA-Politics-N/A-Alevel': { maxMarks:231, level:'A-Level', boundaries:[168,143,118,94,70,46], grades:['A*','A','B','C','D','E'] }, // AQA A-level grade boundaries June 2024 7152
    'Edexcel-Mathematics-N/A-Alevel': { maxMarks:300, level:'A-Level', boundaries:[251,205,167,130,93,56], grades:['A*','A','B','C','D','E'] }, // Pearson Edexcel GCE AS and A level grade boundaries June 2024, overall rows 9MA0
    'Edexcel-Further Mathematics-N/A-Alevel': { maxMarks:300, level:'A-Level', boundaries:[254,225,191,157,123,89], grades:['A*','A','B','C','D','E'], note:'Option combination 01/02/3C/4C shown; the ten published combinations differ by up to about 35 marks at A* (235 to 270)' }, // Pearson Edexcel GCE AS and A level grade boundaries June 2024, overall rows 9FM0 option combination 01 02 3C 4C
    'Edexcel-Biology-N/A-Alevel': { maxMarks:300, level:'A-Level', boundaries:[199,171,144,117,91,65], grades:['A*','A','B','C','D','E'], note:'Biology A (Salters-Nuffield, 9BN0) shown; Biology B (9BI0) boundaries are 205/170/144/119/94/69' }, // Pearson Edexcel GCE AS and A level grade boundaries June 2024, overall rows 9BN0 Biology A
    'Edexcel-Chemistry-N/A-Alevel': { maxMarks:300, level:'A-Level', boundaries:[252,216,177,138,99,61], grades:['A*','A','B','C','D','E'] }, // Pearson Edexcel GCE AS and A level grade boundaries June 2024, overall rows 9CH0
    'Edexcel-Physics-N/A-Alevel': { maxMarks:300, level:'A-Level', boundaries:[231,199,166,133,100,68], grades:['A*','A','B','C','D','E'] }, // Pearson Edexcel GCE AS and A level grade boundaries June 2024, overall rows 9PH0
    'Edexcel-Economics A-N/A-Alevel': { maxMarks:335, level:'A-Level', boundaries:[278,251,216,181,146,112], grades:['A*','A','B','C','D','E'] }, // Pearson Edexcel GCE AS and A level grade boundaries June 2024, overall rows 9EC0 Economics A
    'Edexcel-Business-N/A-Alevel': { maxMarks:335, level:'A-Level', boundaries:[237,216,186,156,126,97], grades:['A*','A','B','C','D','E'] }, // Pearson Edexcel GCE AS and A level grade boundaries June 2024, overall rows 9BS0
    'Edexcel-Psychology-N/A-Alevel': { maxMarks:270, level:'A-Level', boundaries:[159,139,116,93,70,47], grades:['A*','A','B','C','D','E'] }, // Pearson Edexcel GCE AS and A level grade boundaries June 2024, overall rows 9PS0
    'Edexcel-Sociology-N/A-Alevel':      { maxMarks:90,  level:'A-Level', boundaries:[68,56,44,33,23,13], grades:['A*','A','B','C','D','E'], note:'~estimated' },
    'Edexcel-Geography-N/A-Alevel': { maxMarks:350, level:'A-Level', boundaries:[267,240,209,178,147,116], grades:['A*','A','B','C','D','E'] }, // Pearson Edexcel GCE AS and A level grade boundaries June 2024, overall rows 9GE0
    'Edexcel-History-N/A-Alevel': { maxMarks:200, level:'A-Level', boundaries:[173,158,135,112,90,68], grades:['A*','A','B','C','D','E'], note:'Option combination 04/1A/2A/35 shown; the published combinations differ by a few marks (A*: 170 to 177)' }, // Pearson Edexcel GCE AS and A level grade boundaries June 2024, overall rows 9HI0 option combination 04 1A 2A 35
    'OCR-Computer Science-N/A-Alevel': { maxMarks:350, level:'A-Level', boundaries:[292,256,215,174,133,93], grades:['A*','A','B','C','D','E'] }, // OCR AS and A Level grade boundaries June 2024, overall rows H446
    'OCR-Biology A-N/A-Alevel': { maxMarks:270, level:'A-Level', boundaries:[187,160,136,112,89,66], grades:['A*','A','B','C','D','E'] }, // OCR AS and A Level grade boundaries June 2024, overall rows H420 Biology A
    'OCR-Chemistry A-N/A-Alevel': { maxMarks:270, level:'A-Level', boundaries:[243,212,173,134,96,58], grades:['A*','A','B','C','D','E'] }, // OCR AS and A Level grade boundaries June 2024, overall rows H432 Chemistry A
    'OCR-Physics A-N/A-Alevel': { maxMarks:270, level:'A-Level', boundaries:[207,175,146,117,88,59], grades:['A*','A','B','C','D','E'] }, // OCR AS and A Level grade boundaries June 2024, overall rows H556 Physics A
    'OCR-Mathematics A-N/A-Alevel': { maxMarks:300, level:'A-Level', boundaries:[216,168,137,106,75,44], grades:['A*','A','B','C','D','E'] }, // OCR AS and A Level grade boundaries June 2024, overall rows H240 Mathematics A
    'OCR-Economics-N/A-Alevel': { maxMarks:240, level:'A-Level', boundaries:[193,166,139,112,85,58], grades:['A*','A','B','C','D','E'] }, // OCR AS and A Level grade boundaries June 2024, overall rows H460
    'OCR-Geography-N/A-Alevel': { maxMarks:300, level:'A-Level', boundaries:[237,208,178,149,120,91], grades:['A*','A','B','C','D','E'] }, // OCR AS and A Level grade boundaries June 2024, overall rows H481
    'OCR-Psychology-N/A-Alevel': { maxMarks:300, level:'A-Level', boundaries:[229,209,177,145,114,83], grades:['A*','A','B','C','D','E'] }, // OCR AS and A Level grade boundaries June 2024, overall rows H567
    'OCR-Law-N/A-Alevel': { maxMarks:240, level:'A-Level', boundaries:[184,158,128,98,69,40], grades:['A*','A','B','C','D','E'], note:'Option 01+02+03 shown; option 01+02+04 has 187/161/130/99/69/39' }, // OCR AS and A Level grade boundaries June 2024, overall rows H418 option 01+02+03
    'OCR-Business-N/A-Alevel': { maxMarks:240, level:'A-Level', boundaries:[190,170,142,114,87,60], grades:['A*','A','B','C','D','E'] }, // OCR AS and A Level grade boundaries June 2024, overall rows H431
    'OCR-Sociology-N/A-Alevel': { maxMarks:300, level:'A-Level', boundaries:[256,231,192,153,114,75], grades:['A*','A','B','C','D','E'] }, // OCR AS and A Level grade boundaries June 2024, overall rows H580
    'OCR-Religious Studies-N/A-Alevel': { maxMarks:360, level:'A-Level', boundaries:[295,251,207,163,119,76], grades:['A*','A','B','C','D','E'], note:'"All other options" row shown (H573)' }, // OCR AS and A Level grade boundaries June 2024, overall rows H573 "All other options" row
  
    // ── AQA GCSE additions, real June 2024 boundaries — not previously present for 2024 ──
    'AQA-Citizenship Studies': { maxMarks:160, boundaries:[135,124,114,99,84,69,50,32,14] },
    'AQA-Computer Science': { maxMarks:180, boundaries:[152,140,128,108,88,68,50,32,14] },
    'AQA-Dance': { maxMarks:400, boundaries:[330,305,280,249,218,188,144,100,56] },
    'AQA-Economics': { maxMarks:160, boundaries:[130,122,115,102,89,77,58,39,20] },
    'AQA-Engineering': { maxMarks:200, boundaries:[175,163,151,135,120,105,77,49,22] },
    'AQA-Bengali-Higher': { maxMarks:240, boundaries:[206,180,154,128,102,76,63,null,null] },
    'AQA-Bengali-Foundation': { maxMarks:240, boundaries:[null,null,null,null,131,106,81,56,32] },
    'AQA-Mandarin Chinese-Higher': { maxMarks:240, boundaries:[202,166,130,113,96,79,70,null,null] },
    'AQA-Mandarin Chinese-Foundation': { maxMarks:240, boundaries:[null,null,null,null,136,114,84,54,24] },
    'AQA-French-Foundation': { maxMarks:240, boundaries:[null,null,null,null,159,142,102,63,24] },
    'AQA-German-Foundation': { maxMarks:240, boundaries:[null,null,null,null,175,155,111,67,24] },
    'AQA-Italian-Higher': { maxMarks:240, boundaries:[197,172,147,128,110,92,83,null,null] },
    'AQA-Italian-Foundation': { maxMarks:240, boundaries:[null,null,null,null,157,141,105,70,35] },
    'AQA-Modern Hebrew-Higher': { maxMarks:240, boundaries:[203,173,143,123,103,84,74,null,null] },
    'AQA-Modern Hebrew-Foundation': { maxMarks:240, boundaries:[null,null,null,null,160,135,110,85,60] },
    'AQA-Panjabi-Higher': { maxMarks:240, boundaries:[219,198,178,159,140,121,111,null,null] },
    'AQA-Panjabi-Foundation': { maxMarks:240, boundaries:[null,null,null,null,186,167,119,71,24] },
    'AQA-Polish-Higher': { maxMarks:240, boundaries:[196,173,150,138,126,115,109,null,null] },
    'AQA-Polish-Foundation': { maxMarks:240, boundaries:[null,null,null,null,160,147,106,65,24] },
    'AQA-Spanish-Foundation': { maxMarks:240, boundaries:[null,null,null,null,160,141,102,63,24] },
    'AQA-Statistics-Higher': { maxMarks:160, boundaries:[135,116,98,79,60,42,33,null,null] },
    'AQA-Statistics-Foundation': { maxMarks:160, boundaries:[null,null,null,null,108,85,65,46,27] },
    'AQA-Urdu-Higher': { maxMarks:240, boundaries:[223,203,183,157,131,105,92,null,null] },
    'AQA-Urdu-Foundation': { maxMarks:240, boundaries:[null,null,null,null,133,117,86,55,24] },

    // ── CCEA AS/A-Level additions — real UMS boundaries, stable for the specification's lifetime per CCEA's own documentation, so applied to every year (2024) ──
    'CCEA-Biology-N/A-ASLevel': { maxMarks:160, level:'AS-Level', boundaries:[128, 112, 96, 80, 64], grades:['A','B','C','D','E'] },
    'CCEA-Business Studies-N/A-ASLevel': { maxMarks:160, level:'AS-Level', boundaries:[128, 112, 96, 80, 64], grades:['A','B','C','D','E'] },
    'CCEA-Chemistry-N/A-ASLevel': { maxMarks:160, level:'AS-Level', boundaries:[128, 112, 96, 80, 64], grades:['A','B','C','D','E'] },
    'CCEA-Geography-N/A-ASLevel': { maxMarks:160, level:'AS-Level', boundaries:[128, 112, 96, 80, 64], grades:['A','B','C','D','E'] },
    'CCEA-History-N/A-ASLevel': { maxMarks:200, level:'AS-Level', boundaries:[160, 140, 120, 100, 80], grades:['A','B','C','D','E'] },
    'CCEA-Mathematics-N/A-ASLevel': { maxMarks:160, level:'AS-Level', boundaries:[128, 112, 96, 80, 64], grades:['A','B','C','D','E'] },
    'CCEA-Physics-N/A-ASLevel': { maxMarks:240, level:'AS-Level', boundaries:[192, 168, 144, 120, 96], grades:['A','B','C','D','E'] },
    'CCEA-Technology and Design-N/A-ASLevel': { maxMarks:240, level:'AS-Level', boundaries:[192, 168, 144, 120, 96], grades:['A','B','C','D','E'] },
    'CCEA-Biology-N/A-Alevel': { maxMarks:400, level:'A-Level', boundaries:[320, 280, 240, 200, 160], grades:['A','B','C','D','E'], note:'A* deliberately not included — CCEA awards A* only when a candidate achieves grade A overall AND 90% UMS aggregation specifically across their A2 units, a compound rule this single total-UMS threshold cannot correctly represent' },
    'CCEA-Business Studies-N/A-Alevel': { maxMarks:300, level:'A-Level', boundaries:[240, 210, 180, 150, 120], grades:['A','B','C','D','E'], note:'A* deliberately not included — CCEA awards A* only when a candidate achieves grade A overall AND 90% UMS aggregation specifically across their A2 units, a compound rule this single total-UMS threshold cannot correctly represent' },
    'CCEA-Chemistry-N/A-Alevel': { maxMarks:400, level:'A-Level', boundaries:[320, 280, 240, 200, 160], grades:['A','B','C','D','E'], note:'A* deliberately not included — CCEA awards A* only when a candidate achieves grade A overall AND 90% UMS aggregation specifically across their A2 units, a compound rule this single total-UMS threshold cannot correctly represent' },
    'CCEA-Geography-N/A-Alevel': { maxMarks:500, level:'A-Level', boundaries:[400, 350, 300, 250, 200], grades:['A','B','C','D','E'], note:'A* deliberately not included — CCEA awards A* only when a candidate achieves grade A overall (400+/500) AND 90% UMS aggregation specifically across their A2 units, a compound rule this single total-UMS threshold cannot correctly represent. maxMarks corrected from 400 to the confirmed real 500 per CCEA-own Geography grade-boundaries page' },
    'CCEA-History-N/A-Alevel': { maxMarks:300, level:'A-Level', boundaries:[240, 210, 180, 150, 120], grades:['A','B','C','D','E'], note:'A* deliberately not included — CCEA awards A* only when a candidate achieves grade A overall AND 90% UMS aggregation specifically across their A2 units, a compound rule this single total-UMS threshold cannot correctly represent' },
    'CCEA-Mathematics-N/A-Alevel': { maxMarks:400, level:'A-Level', boundaries:[320, 280, 240, 200, 160], grades:['A','B','C','D','E'], note:'A* deliberately not included — CCEA awards A* only when a candidate achieves grade A overall AND 90% UMS aggregation specifically across their A2 units, a compound rule this single total-UMS threshold cannot correctly represent' },
    'CCEA-Physics-N/A-Alevel': { maxMarks:300, level:'A-Level', boundaries:[240, 210, 180, 150, 120], grades:['A','B','C','D','E'], note:'A* deliberately not included — CCEA awards A* only when a candidate achieves grade A overall AND 90% UMS aggregation specifically across their A2 units, a compound rule this single total-UMS threshold cannot correctly represent' },
    'CCEA-Technology and Design-N/A-Alevel': { maxMarks:300, level:'A-Level', boundaries:[240, 210, 180, 150, 120], grades:['A','B','C','D','E'], note:'A* deliberately not included — CCEA awards A* only when a candidate achieves grade A overall AND 90% UMS aggregation specifically across their A2 units, a compound rule this single total-UMS threshold cannot correctly represent' },
},

  // ─── 2023 ──────────────────────────────────────────────────────────────────
  2023: {
    // Whole-qualification boundaries below marked with a '// <board document>' tag were taken from the exam boards' own published documents (checked 2026-11),
    // replacing the earlier '~estimated' or per-paper placeholder values. Documents used:
    //   Pearson Edexcel GCSE (9-1) grade boundaries June 2023 — qualifications.pearson.com/content/dam/pdf/Support/Grade-boundaries/GCSE/2306-gcse-9-1-subject-grade-boundaries.pdf
    //   Pearson Edexcel GCE AS and A level grade boundaries June 2023 — qualifications.pearson.com/content/dam/pdf/Support/Grade-boundaries/A-level/2306-gce-subject-grade-boundaries.pdf
    //   AQA GCSE grade boundaries June 2023 — filestore.aqa.org.uk/over/stat_pdf/AQA-GCSE-GDE-BDY-JUN-2023.PDF
    //   AQA A-level grade boundaries June 2023 — filestore.aqa.org.uk/over/stat_pdf/AQA-A-LEVEL-GDE-BDY-JUN-2023.PDF
    //   OCR GCSE (9-1) grade boundaries June 2023 — ocr.org.uk/Images/690906-gcse-grade-boundaries-june-2023.pdf
    //   OCR AS and A Level grade boundaries June 2023 — ocr.org.uk/Images/690902-as-and-a-level-grade-boundaries-june-2023.pdf
    // Entries that still say '~estimated' have not been checked against a board document.
    'AQA-Mathematics-Higher':          { maxMarks:240, boundaries:[214,186,158,125,92,59,42,null,null] },
    'AQA-Mathematics-Foundation':      { maxMarks:240, boundaries:[null,null,null,null,189,158,117,76,35] },
    'AQA-English Language':            { maxMarks:160, boundaries:[121,111,102,91,81,71,52,34,16] },
    'AQA-English Literature':          { maxMarks:160, boundaries:[135,119,104,88,72,57,42,27,12] },
    'AQA-Biology-Higher':              { maxMarks:200, boundaries:[132,118,104,86,69,52,43,null,null] },
    'AQA-Biology-Foundation':          { maxMarks:200, boundaries:[null,null,null,null,134,117,85,53,21] },
    'AQA-Chemistry-Higher':            { maxMarks:200, boundaries:[149,131,113,91,69,48,37,null,null] },
    'AQA-Chemistry-Foundation':        { maxMarks:200, boundaries:[null,null,null,null,126,107,78,49,20] },
    'AQA-Physics-Higher':              { maxMarks:200, boundaries:[147,133,120,102,84,67,58,null,null] },
    'AQA-Physics-Foundation':          { maxMarks:200, boundaries:[null,null,null,null,133,120,86,53,20] },
    'AQA-Combined Science-Higher': { maxMarks:420, boundaries:[291,273,255,237,220,199,179,159,139,119,99,89], grades:['9-9','9-8','8-8','8-7','7-7','7-6','6-6','6-5','5-5','5-4','4-4','4-3'], note:'Combined Science: Trilogy (8464)' }, // AQA GCSE grade boundaries June 2023 8464 Combined Science: Trilogy
    'AQA-Combined Science-Foundation': { maxMarks:420, boundaries:[270,250,230,202,174,146,118,91,64], grades:['5-5','5-4','4-4','4-3','3-3','3-2','2-2','2-1','1-1'], note:'Combined Science: Trilogy (8464)' }, // AQA GCSE grade boundaries June 2023 8464 Combined Science: Trilogy
    'AQA-Geography':                   { maxMarks:252, boundaries:[189,170,151,133,115,97,70,43,17] },
    'AQA-History':                     { maxMarks:168, boundaries:[114,104,94,82,70,58,41,25,9] },
    'AQA-Religious Studies':           { maxMarks:204, boundaries:[177,166,155,140,125,111,83,55,27] },
    'AQA-Sociology':                   { maxMarks:200, boundaries:[157,144,132,116,100,84,59,35,11] },
    'AQA-Psychology':                  { maxMarks:200, boundaries:[161,148,135,116,97,78,56,35,14] },
    'AQA-Media Studies':               { maxMarks:240, boundaries:[192,178,164,144,125,106,78,51,24] },
    'AQA-Business':            { maxMarks:180, boundaries:[132,122,113,100,88,76,55,35,15] },
    'AQA-Drama':                       { maxMarks:200, boundaries:[169,157,146,129,113,97,72,47,22] },
    'AQA-German-Higher':               { maxMarks:240, boundaries:[199,177,156,134,113,92,81,null,null] },
    'AQA-French-Higher':               { maxMarks:240, boundaries:[188,166,144,129,114,99,91,null,null] },
    'AQA-Spanish-Higher':              { maxMarks:240, boundaries:[202,178,154,137,120,103,94,null,null] },
    'OCR-Computer Science': { maxMarks:160, boundaries:[133,119,106,91,77,63,46,29,12] }, // OCR GCSE grade boundaries June 2023, overall rows J277
    'Edexcel-Mathematics-Higher': { maxMarks:240, boundaries:[203,174,145,112,79,47,31,null,null] }, // Pearson Edexcel GCSE grade boundaries June 2023, overall rows 1MA1
    'Edexcel-Mathematics-Foundation': { maxMarks:240, boundaries:[null,null,null,null,182,147,109,71,33] }, // Pearson Edexcel GCSE grade boundaries June 2023, overall rows 1MA1
    'Edexcel-Business': { maxMarks:180, boundaries:[143,132,122,108,95,82,60,38,16] }, // Pearson Edexcel GCSE grade boundaries June 2023, overall rows 1BS0
    'WJEC-Mathematics-Higher':         { maxMarks:80,  boundaries:[63,55,47,38,30,22,16,11,5], note:'~estimated' },
    'CCEA-Mathematics-Higher':         { maxMarks:100, boundaries:[76,67,58,48,38,28,20,13,7], grades:['A*','A','B','C*','C','D','E','F','G'], note:'~estimated' },
    // A-Level 2023
    'AQA-Mathematics-N/A-Alevel': { maxMarks:300, level:'A-Level', boundaries:[248,201,163,125,87,49], grades:['A*','A','B','C','D','E'] }, // AQA A-level grade boundaries June 2023 7357
    'AQA-Biology-N/A-Alevel': { maxMarks:260, level:'A-Level', boundaries:[180,153,125,98,71,44], grades:['A*','A','B','C','D','E'] }, // AQA A-level grade boundaries June 2023 7402
    'AQA-Chemistry-N/A-Alevel': { maxMarks:300, level:'A-Level', boundaries:[250,210,173,136,99,62], grades:['A*','A','B','C','D','E'] }, // AQA A-level grade boundaries June 2023 7405
    'AQA-Physics-N/A-Alevel': { maxMarks:250, level:'A-Level', boundaries:[166,133,110,87,64,42], grades:['A*','A','B','C','D','E'], note:'Option D (Turning points) shown; the other options differ by up to 7 marks at A* (162 to 169)' }, // AQA A-level grade boundaries June 2023 7408 option D
    'Edexcel-Mathematics-N/A-Alevel': { maxMarks:300, level:'A-Level', boundaries:[244,196,158,121,84,47], grades:['A*','A','B','C','D','E'] }, // Pearson Edexcel GCE AS and A level grade boundaries June 2023, overall rows 9MA0
    'OCR-Computer Science-N/A-Alevel': { maxMarks:350, level:'A-Level', boundaries:[286,251,209,167,126,85], grades:['A*','A','B','C','D','E'] }, // OCR AS and A Level grade boundaries June 2023, overall rows H446
  
    // ── AQA GCSE additions, real June 2023 boundaries — not previously present for 2023 ──
    'AQA-Citizenship Studies': { maxMarks:160, boundaries:[133,122,112,96,81,66,49,33,17] },
    'AQA-Computer Science': { maxMarks:180, boundaries:[150,136,123,105,88,71,52,33,15] },
    'AQA-Dance': { maxMarks:400, boundaries:[338,313,288,256,224,192,145,98,52] },
    'AQA-Design & Technology': { maxMarks:200, boundaries:[175,161,147,129,112,95,70,45,20] },
    'AQA-Economics': { maxMarks:160, boundaries:[133,125,118,105,93,81,60,40,20] },
    'AQA-Engineering': { maxMarks:200, boundaries:[177,166,155,139,123,108,78,49,20] },
    'AQA-Food Preparation & Nutrition': { maxMarks:200, boundaries:[169,155,142,125,109,93,68,43,19] },
    'AQA-Music': { maxMarks:240, boundaries:[196,182,169,154,139,125,98,71,44] },
    'AQA-Physical Education': { maxMarks:260, boundaries:[207,194,181,163,145,127,96,65,34] },
    'AQA-Bengali-Higher': { maxMarks:240, boundaries:[206,182,158,131,104,77,63,null,null] },
    'AQA-Bengali-Foundation': { maxMarks:240, boundaries:[null,null,null,null,121,96,71,46,22] },
    'AQA-Mandarin Chinese-Higher': { maxMarks:240, boundaries:[200,161,122,105,88,71,62,null,null] },
    'AQA-Mandarin Chinese-Foundation': { maxMarks:240, boundaries:[null,null,null,null,117,101,75,49,24] },
    'AQA-French-Foundation': { maxMarks:240, boundaries:[null,null,null,null,158,141,102,63,24] },
    'AQA-German-Foundation': { maxMarks:240, boundaries:[null,null,null,null,166,146,105,64,24] },
    'AQA-Italian-Higher': { maxMarks:240, boundaries:[203,177,152,132,113,94,84,null,null] },
    'AQA-Italian-Foundation': { maxMarks:240, boundaries:[null,null,null,null,142,126,92,58,24] },
    'AQA-Modern Hebrew-Higher': { maxMarks:240, boundaries:[210,177,144,126,109,92,83,null,null] },
    'AQA-Modern Hebrew-Foundation': { maxMarks:240, boundaries:[null,null,null,null,160,135,110,85,60] },
    'AQA-Panjabi-Higher': { maxMarks:240, boundaries:[226,209,192,173,154,135,125,null,null] },
    'AQA-Panjabi-Foundation': { maxMarks:240, boundaries:[null,null,null,null,200,181,128,76,24] },
    'AQA-Polish-Higher': { maxMarks:240, boundaries:[198,177,157,143,130,117,110,null,null] },
    'AQA-Polish-Foundation': { maxMarks:240, boundaries:[null,null,null,null,155,142,102,63,24] },
    'AQA-Spanish-Foundation': { maxMarks:240, boundaries:[null,null,null,null,165,146,105,64,24] },
    'AQA-Statistics-Higher': { maxMarks:160, boundaries:[128,111,95,76,58,40,31,null,null] },
    'AQA-Statistics-Foundation': { maxMarks:160, boundaries:[null,null,null,null,98,75,55,35,15] },
    'AQA-Urdu-Higher': { maxMarks:240, boundaries:[223,203,184,157,130,104,91,null,null] },
    'AQA-Urdu-Foundation': { maxMarks:240, boundaries:[null,null,null,null,147,131,95,59,24] },

    // ── CCEA AS/A-Level additions — real UMS boundaries, stable for the specification's lifetime per CCEA's own documentation, so applied to every year (2023) ──
    'CCEA-Biology-N/A-ASLevel': { maxMarks:160, level:'AS-Level', boundaries:[128, 112, 96, 80, 64], grades:['A','B','C','D','E'] },
    'CCEA-Business Studies-N/A-ASLevel': { maxMarks:160, level:'AS-Level', boundaries:[128, 112, 96, 80, 64], grades:['A','B','C','D','E'] },
    'CCEA-Chemistry-N/A-ASLevel': { maxMarks:160, level:'AS-Level', boundaries:[128, 112, 96, 80, 64], grades:['A','B','C','D','E'] },
    'CCEA-Geography-N/A-ASLevel': { maxMarks:160, level:'AS-Level', boundaries:[128, 112, 96, 80, 64], grades:['A','B','C','D','E'] },
    'CCEA-History-N/A-ASLevel': { maxMarks:200, level:'AS-Level', boundaries:[160, 140, 120, 100, 80], grades:['A','B','C','D','E'] },
    'CCEA-Mathematics-N/A-ASLevel': { maxMarks:160, level:'AS-Level', boundaries:[128, 112, 96, 80, 64], grades:['A','B','C','D','E'] },
    'CCEA-Physics-N/A-ASLevel': { maxMarks:240, level:'AS-Level', boundaries:[192, 168, 144, 120, 96], grades:['A','B','C','D','E'] },
    'CCEA-Technology and Design-N/A-ASLevel': { maxMarks:240, level:'AS-Level', boundaries:[192, 168, 144, 120, 96], grades:['A','B','C','D','E'] },
    'CCEA-Biology-N/A-Alevel': { maxMarks:400, level:'A-Level', boundaries:[320, 280, 240, 200, 160], grades:['A','B','C','D','E'], note:'A* deliberately not included — CCEA awards A* only when a candidate achieves grade A overall AND 90% UMS aggregation specifically across their A2 units, a compound rule this single total-UMS threshold cannot correctly represent' },
    'CCEA-Business Studies-N/A-Alevel': { maxMarks:300, level:'A-Level', boundaries:[240, 210, 180, 150, 120], grades:['A','B','C','D','E'], note:'A* deliberately not included — CCEA awards A* only when a candidate achieves grade A overall AND 90% UMS aggregation specifically across their A2 units, a compound rule this single total-UMS threshold cannot correctly represent' },
    'CCEA-Chemistry-N/A-Alevel': { maxMarks:400, level:'A-Level', boundaries:[320, 280, 240, 200, 160], grades:['A','B','C','D','E'], note:'A* deliberately not included — CCEA awards A* only when a candidate achieves grade A overall AND 90% UMS aggregation specifically across their A2 units, a compound rule this single total-UMS threshold cannot correctly represent' },
    'CCEA-Geography-N/A-Alevel': { maxMarks:500, level:'A-Level', boundaries:[400, 350, 300, 250, 200], grades:['A','B','C','D','E'], note:'A* deliberately not included — CCEA awards A* only when a candidate achieves grade A overall (400+/500) AND 90% UMS aggregation specifically across their A2 units, a compound rule this single total-UMS threshold cannot correctly represent. maxMarks corrected from 400 to the confirmed real 500 per CCEA-own Geography grade-boundaries page' },
    'CCEA-History-N/A-Alevel': { maxMarks:300, level:'A-Level', boundaries:[240, 210, 180, 150, 120], grades:['A','B','C','D','E'], note:'A* deliberately not included — CCEA awards A* only when a candidate achieves grade A overall AND 90% UMS aggregation specifically across their A2 units, a compound rule this single total-UMS threshold cannot correctly represent' },
    'CCEA-Mathematics-N/A-Alevel': { maxMarks:400, level:'A-Level', boundaries:[320, 280, 240, 200, 160], grades:['A','B','C','D','E'], note:'A* deliberately not included — CCEA awards A* only when a candidate achieves grade A overall AND 90% UMS aggregation specifically across their A2 units, a compound rule this single total-UMS threshold cannot correctly represent' },
    'CCEA-Physics-N/A-Alevel': { maxMarks:300, level:'A-Level', boundaries:[240, 210, 180, 150, 120], grades:['A','B','C','D','E'], note:'A* deliberately not included — CCEA awards A* only when a candidate achieves grade A overall AND 90% UMS aggregation specifically across their A2 units, a compound rule this single total-UMS threshold cannot correctly represent' },
    'CCEA-Technology and Design-N/A-Alevel': { maxMarks:300, level:'A-Level', boundaries:[240, 210, 180, 150, 120], grades:['A','B','C','D','E'], note:'A* deliberately not included — CCEA awards A* only when a candidate achieves grade A overall AND 90% UMS aggregation specifically across their A2 units, a compound rule this single total-UMS threshold cannot correctly represent' },
},

  // ─── 2022 ──────────────────────────────────────────────────────────────────
  2022: {
    // Whole-qualification boundaries below marked with a '// <board document>' tag were taken from the exam boards' own published documents (checked 2026-11),
    // replacing the earlier '~estimated' or per-paper placeholder values. Documents used:
    //   Pearson Edexcel GCSE (9-1) grade boundaries June 2022 — qualifications.pearson.com/content/dam/pdf/Support/Grade-boundaries/GCSE/2206-gcse-9-1-subject-grade-boundaries.pdf
    //   Pearson Edexcel GCE AS and A level grade boundaries June 2022 — qualifications.pearson.com/content/dam/pdf/Support/Grade-boundaries/A-level/2206-gce-subject-grade-boundaries.pdf
    //   AQA GCSE grade boundaries June 2022 — filestore.aqa.org.uk/over/stat_pdf/AQA-GCSE-GDE-BDY-JUN-2022.PDF
    //   AQA A-level grade boundaries June 2022 — filestore.aqa.org.uk/over/stat_pdf/AQA-A-LEVEL-GDE-BDY-JUN-2022.PDF
    //   OCR GCSE grade boundaries June 2022 — ocr.org.uk/Images/658478-gcse-grade-boundaries-june-2022.pdf
    //   OCR AS and A Level grade boundaries June 2022 — ocr.org.uk/Images/658475-as-and-a-level-grade-boundaries-june-2022.pdf
    // Entries that still say '~estimated' have not been checked against a board document.
    'AQA-Mathematics-Higher':          { maxMarks:240, boundaries:[214,185,156,121,86,51,33,null,null] },
    'AQA-Mathematics-Foundation':      { maxMarks:240, boundaries:[null,null,null,null,172,135,101,67,33] },
    'AQA-English Language':            { maxMarks:160, boundaries:[119,109,100,90,80,70,52,34,16] },
    'AQA-English Literature':          { maxMarks:130, boundaries:[111,99,87,74,62,50,36,23,10] },
    'AQA-Biology-Higher':              { maxMarks:200, boundaries:[132,118,104,86,68,51,42,null,null] },
    'AQA-Biology-Foundation':          { maxMarks:200, boundaries:[null,null,null,null,126,109,79,49,20] },
    'AQA-Chemistry-Higher':            { maxMarks:200, boundaries:[144,123,103,80,58,36,25,null,null] },
    'AQA-Chemistry-Foundation':        { maxMarks:200, boundaries:[null,null,null,null,126,104,76,48,20] },
    'AQA-Physics-Higher':              { maxMarks:200, boundaries:[150,134,119,98,77,56,45,null,null] },
    'AQA-Physics-Foundation':          { maxMarks:200, boundaries:[null,null,null,null,135,115,83,52,21] },
    'AQA-Combined Science-Higher': { maxMarks:420, boundaries:[276,257,238,220,202,183,164,145,126,107,89,80], grades:['9-9','9-8','8-8','8-7','7-7','7-6','6-6','6-5','5-5','5-4','4-4','4-3'], note:'Combined Science: Trilogy (8464)' }, // AQA GCSE grade boundaries June 2022 8464 Combined Science: Trilogy
    'AQA-Combined Science-Foundation': { maxMarks:420, boundaries:[242,222,203,175,148,121,94,67,40], grades:['5-5','5-4','4-4','4-3','3-3','3-2','2-2','2-1','1-1'], note:'Combined Science: Trilogy (8464)' }, // AQA GCSE grade boundaries June 2022 8464 Combined Science: Trilogy
    'AQA-Geography':                   { maxMarks:252, boundaries:[193,173,154,134,114,94,68,42,17] },
    'AQA-History':                     { maxMarks:124, boundaries:[80,72,65,56,48,40,30,20,10] },
    'AQA-Religious Studies':           { maxMarks:204, boundaries:[176,164,152,136,120,104,76,48,21] },
    'AQA-Sociology':                   { maxMarks:200, boundaries:[143,131,120,104,88,73,53,33,13] },
    'AQA-Psychology':                  { maxMarks:200, boundaries:[159,145,132,114,96,79,59,39,19] },
    'AQA-German-Higher':               { maxMarks:240, boundaries:[189,166,143,124,105,86,76,null,null] },
    'AQA-French-Higher':               { maxMarks:240, boundaries:[183,159,136,120,104,89,81,null,null] },
    'AQA-Spanish-Higher':              { maxMarks:240, boundaries:[192,166,140,123,106,89,80,null,null] },
    'OCR-Computer Science': { maxMarks:160, boundaries:[132,119,106,90,75,60,45,30,16] }, // OCR GCSE grade boundaries June 2022, overall rows J277
    'Edexcel-Mathematics-Higher': { maxMarks:240, boundaries:[194,165,137,104,71,38,21,null,null] }, // Pearson Edexcel GCSE grade boundaries June 2022, overall rows 1MA1
    'Edexcel-Mathematics-Foundation': { maxMarks:240, boundaries:[null,null,null,null,173,135,100,66,32] }, // Pearson Edexcel GCSE grade boundaries June 2022, overall rows 1MA1
    'WJEC-Mathematics-Higher':         { maxMarks:80,  boundaries:[62,54,46,37,29,21,15,10,5], note:'~estimated' },
    'CCEA-Mathematics-Higher':         { maxMarks:100, boundaries:[75,66,57,47,37,27,19,13,6], grades:['A*','A','B','C*','C','D','E','F','G'], note:'~estimated' },
    // A-Level 2022
    'AQA-Mathematics-N/A-Alevel': { maxMarks:300, level:'A-Level', boundaries:[220,171,138,106,74,42], grades:['A*','A','B','C','D','E'] }, // AQA A-level grade boundaries June 2022 7357
    'AQA-Biology-N/A-Alevel': { maxMarks:260, level:'A-Level', boundaries:[173,142,115,89,63,37], grades:['A*','A','B','C','D','E'] }, // AQA A-level grade boundaries June 2022 7402
    'AQA-Chemistry-N/A-Alevel': { maxMarks:300, level:'A-Level', boundaries:[237,196,158,121,84,47], grades:['A*','A','B','C','D','E'] }, // AQA A-level grade boundaries June 2022 7405
    'AQA-Physics-N/A-Alevel': { maxMarks:250, level:'A-Level', boundaries:[165,134,111,88,65,42], grades:['A*','A','B','C','D','E'], note:'Option D (Turning points) shown; the other options differ by up to 10 marks at A* (165 to 175)' }, // AQA A-level grade boundaries June 2022 7408 option D
    'Edexcel-Mathematics-N/A-Alevel': { maxMarks:300, level:'A-Level', boundaries:[217,164,130,96,62,28], grades:['A*','A','B','C','D','E'] }, // Pearson Edexcel GCE AS and A level grade boundaries June 2022, overall rows 9MA0
    'OCR-Computer Science-N/A-Alevel': { maxMarks:350, level:'A-Level', boundaries:[264,229,189,150,111,72], grades:['A*','A','B','C','D','E'] }, // OCR AS and A Level grade boundaries June 2022, overall rows H446
  
    // ── AQA GCSE additions, real June 2022 boundaries — not previously present for 2022 ──
    'AQA-Business': { maxMarks:180, boundaries:[127,116,106,92,78,64,46,28,10] },
    'AQA-Citizenship Studies': { maxMarks:160, boundaries:[133,122,112,96,80,64,47,30,13] },
    'AQA-Computer Science': { maxMarks:180, boundaries:[148,130,113,95,77,59,43,27,11] },
    'AQA-Dance': { maxMarks:400, boundaries:[318,289,261,229,197,165,124,83,43] },
    'AQA-Design & Technology': { maxMarks:200, boundaries:[166,151,137,119,101,83,61,39,18] },
    'AQA-Drama': { maxMarks:200, boundaries:[164,151,139,122,106,90,69,49,29] },
    'AQA-Economics': { maxMarks:160, boundaries:[133,124,115,101,88,75,55,36,17] },
    'AQA-Engineering': { maxMarks:200, boundaries:[168,157,146,128,111,94,70,46,22] },
    'AQA-Food Preparation & Nutrition': { maxMarks:200, boundaries:[167,153,140,124,108,92,69,46,24] },
    'AQA-Media Studies': { maxMarks:240, boundaries:[181,165,149,128,108,88,67,46,26] },
    'AQA-Music': { maxMarks:240, boundaries:[188,174,160,146,133,120,99,78,57] },
    'AQA-Physical Education': { maxMarks:260, boundaries:[204,191,178,160,143,126,96,67,38] },
    'AQA-Bengali-Higher': { maxMarks:240, boundaries:[200,177,154,130,106,83,71,null,null] },
    'AQA-Bengali-Foundation': { maxMarks:240, boundaries:[null,null,null,null,135,110,81,52,24] },
    'AQA-Mandarin Chinese-Higher': { maxMarks:240, boundaries:[185,149,114,98,83,68,60,null,null] },
    'AQA-Mandarin Chinese-Foundation': { maxMarks:240, boundaries:[null,null,null,null,96,82,62,43,24] },
    'AQA-French-Foundation': { maxMarks:240, boundaries:[null,null,null,null,143,131,95,59,24] },
    'AQA-German-Foundation': { maxMarks:240, boundaries:[null,null,null,null,145,130,94,59,24] },
    'AQA-Italian-Higher': { maxMarks:240, boundaries:[206,181,156,132,108,84,72,null,null] },
    'AQA-Italian-Foundation': { maxMarks:240, boundaries:[null,null,null,null,135,114,84,54,24] },
    'AQA-Modern Hebrew-Higher': { maxMarks:240, boundaries:[193,162,131,115,99,83,75,null,null] },
    'AQA-Modern Hebrew-Foundation': { maxMarks:240, boundaries:[null,null,null,null,153,128,93,58,24] },
    'AQA-Panjabi-Higher': { maxMarks:240, boundaries:[209,188,168,149,130,111,101,null,null] },
    'AQA-Panjabi-Foundation': { maxMarks:240, boundaries:[null,null,null,null,170,151,108,66,24] },
    'AQA-Polish-Higher': { maxMarks:240, boundaries:[200,179,158,145,132,120,114,null,null] },
    'AQA-Polish-Foundation': { maxMarks:240, boundaries:[null,null,null,null,152,145,104,64,24] },
    'AQA-Spanish-Foundation': { maxMarks:240, boundaries:[null,null,null,null,147,134,97,60,24] },
    'AQA-Statistics-Higher': { maxMarks:160, boundaries:[113,97,82,66,51,36,28,null,null] },
    'AQA-Statistics-Foundation': { maxMarks:160, boundaries:[null,null,null,null,87,69,49,30,11] },
    'AQA-Urdu-Higher': { maxMarks:240, boundaries:[211,190,170,147,125,103,92,null,null] },
    'AQA-Urdu-Foundation': { maxMarks:240, boundaries:[null,null,null,null,140,119,87,55,24] },

    // ── CCEA AS/A-Level additions — real UMS boundaries, stable for the specification's lifetime per CCEA's own documentation, so applied to every year (2022) ──
    'CCEA-Biology-N/A-ASLevel': { maxMarks:160, level:'AS-Level', boundaries:[128, 112, 96, 80, 64], grades:['A','B','C','D','E'] },
    'CCEA-Business Studies-N/A-ASLevel': { maxMarks:160, level:'AS-Level', boundaries:[128, 112, 96, 80, 64], grades:['A','B','C','D','E'] },
    'CCEA-Chemistry-N/A-ASLevel': { maxMarks:160, level:'AS-Level', boundaries:[128, 112, 96, 80, 64], grades:['A','B','C','D','E'] },
    'CCEA-Geography-N/A-ASLevel': { maxMarks:160, level:'AS-Level', boundaries:[128, 112, 96, 80, 64], grades:['A','B','C','D','E'] },
    'CCEA-History-N/A-ASLevel': { maxMarks:200, level:'AS-Level', boundaries:[160, 140, 120, 100, 80], grades:['A','B','C','D','E'] },
    'CCEA-Mathematics-N/A-ASLevel': { maxMarks:160, level:'AS-Level', boundaries:[128, 112, 96, 80, 64], grades:['A','B','C','D','E'] },
    'CCEA-Physics-N/A-ASLevel': { maxMarks:240, level:'AS-Level', boundaries:[192, 168, 144, 120, 96], grades:['A','B','C','D','E'] },
    'CCEA-Technology and Design-N/A-ASLevel': { maxMarks:240, level:'AS-Level', boundaries:[192, 168, 144, 120, 96], grades:['A','B','C','D','E'] },
    'CCEA-Biology-N/A-Alevel': { maxMarks:400, level:'A-Level', boundaries:[320, 280, 240, 200, 160], grades:['A','B','C','D','E'], note:'A* deliberately not included — CCEA awards A* only when a candidate achieves grade A overall AND 90% UMS aggregation specifically across their A2 units, a compound rule this single total-UMS threshold cannot correctly represent' },
    'CCEA-Business Studies-N/A-Alevel': { maxMarks:300, level:'A-Level', boundaries:[240, 210, 180, 150, 120], grades:['A','B','C','D','E'], note:'A* deliberately not included — CCEA awards A* only when a candidate achieves grade A overall AND 90% UMS aggregation specifically across their A2 units, a compound rule this single total-UMS threshold cannot correctly represent' },
    'CCEA-Chemistry-N/A-Alevel': { maxMarks:400, level:'A-Level', boundaries:[320, 280, 240, 200, 160], grades:['A','B','C','D','E'], note:'A* deliberately not included — CCEA awards A* only when a candidate achieves grade A overall AND 90% UMS aggregation specifically across their A2 units, a compound rule this single total-UMS threshold cannot correctly represent' },
    'CCEA-Geography-N/A-Alevel': { maxMarks:500, level:'A-Level', boundaries:[400, 350, 300, 250, 200], grades:['A','B','C','D','E'], note:'A* deliberately not included — CCEA awards A* only when a candidate achieves grade A overall (400+/500) AND 90% UMS aggregation specifically across their A2 units, a compound rule this single total-UMS threshold cannot correctly represent. maxMarks corrected from 400 to the confirmed real 500 per CCEA-own Geography grade-boundaries page' },
    'CCEA-History-N/A-Alevel': { maxMarks:300, level:'A-Level', boundaries:[240, 210, 180, 150, 120], grades:['A','B','C','D','E'], note:'A* deliberately not included — CCEA awards A* only when a candidate achieves grade A overall AND 90% UMS aggregation specifically across their A2 units, a compound rule this single total-UMS threshold cannot correctly represent' },
    'CCEA-Mathematics-N/A-Alevel': { maxMarks:400, level:'A-Level', boundaries:[320, 280, 240, 200, 160], grades:['A','B','C','D','E'], note:'A* deliberately not included — CCEA awards A* only when a candidate achieves grade A overall AND 90% UMS aggregation specifically across their A2 units, a compound rule this single total-UMS threshold cannot correctly represent' },
    'CCEA-Physics-N/A-Alevel': { maxMarks:300, level:'A-Level', boundaries:[240, 210, 180, 150, 120], grades:['A','B','C','D','E'], note:'A* deliberately not included — CCEA awards A* only when a candidate achieves grade A overall AND 90% UMS aggregation specifically across their A2 units, a compound rule this single total-UMS threshold cannot correctly represent' },
    'CCEA-Technology and Design-N/A-Alevel': { maxMarks:300, level:'A-Level', boundaries:[240, 210, 180, 150, 120], grades:['A','B','C','D','E'], note:'A* deliberately not included — CCEA awards A* only when a candidate achieves grade A overall AND 90% UMS aggregation specifically across their A2 units, a compound rule this single total-UMS threshold cannot correctly represent' },
},

  // ─── 2021 (pandemic year — lower boundaries) ──────────────────────────────
  2021: {
    // Whole-qualification boundaries below marked with a '// <board document>' tag were taken from the exam boards' own published documents (checked 2026-11),
    // replacing the earlier '~estimated' or per-paper placeholder values. Documents used:
    //   AQA GCSE grade boundaries November 2021 — filestore.aqa.org.uk/over/stat_pdf/AQA-GCSE-GDE-BDY-NOV-2021.PDF
    //   OCR GCSE grade boundaries November 2021 — ocr.org.uk/Images/649341-gcse-grade-boundaries-except-english-and-maths-november-2021.pdf
    // Entries that still say '~estimated' have not been checked against a board document.
    'AQA-Mathematics-Higher': { maxMarks:240, boundaries:[192,155,119,90,62,34,20,null,null], note:'November 2021 series (no summer 2021 exams)' }, // AQA GCSE grade boundaries November 2021 8300H Mathematics Higher
    'AQA-Mathematics-Foundation': { maxMarks:240, boundaries:[null,null,null,null,145,108,79,51,23], note:'November 2021 series (no summer 2021 exams)' }, // AQA GCSE grade boundaries November 2021 8300F Mathematics Foundation
    'AQA-English Language':            { maxMarks:80,  boundaries:[58,52,46,40,34,27,20,13,6], note:'~estimated pandemic year' },
    'AQA-English Literature':          { maxMarks:80,  boundaries:[65,58,50,42,34,26,19,12,5], note:'~estimated pandemic year' },
    'AQA-Biology-Higher':              { maxMarks:100, boundaries:[67,59,51,40,30,19,14,9,5], note:'~estimated pandemic year' },
    'AQA-Biology-Foundation':          { maxMarks:100, boundaries:[51,45,39,33,27,21,15,10,5], note:'~estimated pandemic year' },
    'AQA-Chemistry-Higher':            { maxMarks:100, boundaries:[68,60,52,41,30,19,14,9,5], note:'~estimated pandemic year' },
    'AQA-Chemistry-Foundation':        { maxMarks:100, boundaries:[50,44,38,32,26,20,15,10,5], note:'~estimated pandemic year' },
    'AQA-Physics-Higher':              { maxMarks:100, boundaries:[66,58,50,39,29,18,13,9,4], note:'~estimated pandemic year' },
    'AQA-Physics-Foundation':          { maxMarks:100, boundaries:[50,44,38,32,26,20,15,10,5], note:'~estimated pandemic year' },
    'AQA-Combined Science-Higher':     { maxMarks:70,  boundaries:[44,41,38,35,32,28,21,14,7], note:'~estimated pandemic year' },
    'AQA-Combined Science-Foundation': { maxMarks:70,  boundaries:[39,35,31,27,23,19,14,9,5], note:'~estimated pandemic year' },
    'AQA-Geography':                   { maxMarks:88,  boundaries:[67,60,52,45,37,29,21,13,5], note:'~estimated pandemic year' },
    'AQA-History':                     { maxMarks:64,  boundaries:[50,44,38,32,25,19,14,9,4], note:'~estimated pandemic year' },
    'AQA-Religious Studies':           { maxMarks:102, boundaries:[84,78,72,64,56,48,35,22,10], note:'~estimated pandemic year' },
    'AQA-Sociology':                   { maxMarks:100, boundaries:[74,68,63,55,47,37,27,17,7], note:'~estimated pandemic year' },
    'AQA-Psychology':                  { maxMarks:100, boundaries:[75,69,62,54,46,37,27,17,8], note:'~estimated pandemic year' },
    'AQA-German-Higher':               { maxMarks:60,  boundaries:[46,40,34,28,22,16,12,8,4], note:'~estimated pandemic year' },
    'AQA-French-Higher':               { maxMarks:60,  boundaries:[45,39,33,27,21,15,11,7,3], note:'~estimated pandemic year' },
    'AQA-Spanish-Higher':              { maxMarks:60,  boundaries:[45,39,33,27,21,15,11,7,3], note:'~estimated pandemic year' },
    'OCR-Computer Science': { maxMarks:160, boundaries:[127,111,95,79,63,48,36,25,14], note:'November 2021 series (no summer 2021 exams); J276 (the specification before J277), overall row for components 01 and 02' }, // OCR GCSE grade boundaries November 2021 J276 Computer Science overall
    'Edexcel-Mathematics-Higher':      { maxMarks:80,  boundaries:[60,50,40,30,21,12,9,6,3], note:'~estimated pandemic year' },
    'Edexcel-Mathematics-Foundation':  { maxMarks:80,  boundaries:[46,40,34,28,22,16,12,8,4], note:'~estimated pandemic year' },
    'WJEC-Mathematics-Higher':         { maxMarks:80,  boundaries:[58,50,42,34,26,18,13,9,4], note:'~estimated pandemic year' },
    'CCEA-Mathematics-Higher':         { maxMarks:100, boundaries:[70,61,52,42,32,22,16,10,5], grades:['A*','A','B','C*','C','D','E','F','G'], note:'~estimated pandemic year' },
    // A-Level 2021
    'AQA-Mathematics-N/A-Alevel':      { maxMarks:100, level:'A-Level', boundaries:[62,49,38,28,18,10], grades:['A*','A','B','C','D','E'], note:'~estimated pandemic year' },
    'AQA-Biology-N/A-Alevel':          { maxMarks:87,  level:'A-Level', boundaries:[61,50,39,28,19,10], grades:['A*','A','B','C','D','E'], note:'~estimated pandemic year' },
    'AQA-Chemistry-N/A-Alevel':        { maxMarks:100, level:'A-Level', boundaries:[74,61,46,35,24,13], grades:['A*','A','B','C','D','E'], note:'~estimated pandemic year' },
    'AQA-Physics-N/A-Alevel':          { maxMarks:83,  level:'A-Level', boundaries:[57,46,35,25,16,8],  grades:['A*','A','B','C','D','E'], note:'~estimated pandemic year' },
    'Edexcel-Mathematics-N/A-Alevel':  { maxMarks:100, level:'A-Level', boundaries:[64,50,39,29,19,9],  grades:['A*','A','B','C','D','E'], note:'~estimated pandemic year' },
    'OCR-Computer Science-N/A-Alevel': { maxMarks:100, level:'A-Level', boundaries:[66,54,42,31,20,10], grades:['A*','A','B','C','D','E'], note:'~estimated pandemic year' },
  
    // ── CCEA AS/A-Level additions — real UMS boundaries, stable for the specification's lifetime per CCEA's own documentation, so applied to every year (2021) ──
    'CCEA-Biology-N/A-ASLevel': { maxMarks:160, level:'AS-Level', boundaries:[128, 112, 96, 80, 64], grades:['A','B','C','D','E'] },
    'CCEA-Business Studies-N/A-ASLevel': { maxMarks:160, level:'AS-Level', boundaries:[128, 112, 96, 80, 64], grades:['A','B','C','D','E'] },
    'CCEA-Chemistry-N/A-ASLevel': { maxMarks:160, level:'AS-Level', boundaries:[128, 112, 96, 80, 64], grades:['A','B','C','D','E'] },
    'CCEA-Geography-N/A-ASLevel': { maxMarks:160, level:'AS-Level', boundaries:[128, 112, 96, 80, 64], grades:['A','B','C','D','E'] },
    'CCEA-History-N/A-ASLevel': { maxMarks:200, level:'AS-Level', boundaries:[160, 140, 120, 100, 80], grades:['A','B','C','D','E'] },
    'CCEA-Mathematics-N/A-ASLevel': { maxMarks:160, level:'AS-Level', boundaries:[128, 112, 96, 80, 64], grades:['A','B','C','D','E'] },
    'CCEA-Physics-N/A-ASLevel': { maxMarks:240, level:'AS-Level', boundaries:[192, 168, 144, 120, 96], grades:['A','B','C','D','E'] },
    'CCEA-Technology and Design-N/A-ASLevel': { maxMarks:240, level:'AS-Level', boundaries:[192, 168, 144, 120, 96], grades:['A','B','C','D','E'] },
    'CCEA-Biology-N/A-Alevel': { maxMarks:400, level:'A-Level', boundaries:[320, 280, 240, 200, 160], grades:['A','B','C','D','E'], note:'A* deliberately not included — CCEA awards A* only when a candidate achieves grade A overall AND 90% UMS aggregation specifically across their A2 units, a compound rule this single total-UMS threshold cannot correctly represent' },
    'CCEA-Business Studies-N/A-Alevel': { maxMarks:300, level:'A-Level', boundaries:[240, 210, 180, 150, 120], grades:['A','B','C','D','E'], note:'A* deliberately not included — CCEA awards A* only when a candidate achieves grade A overall AND 90% UMS aggregation specifically across their A2 units, a compound rule this single total-UMS threshold cannot correctly represent' },
    'CCEA-Chemistry-N/A-Alevel': { maxMarks:400, level:'A-Level', boundaries:[320, 280, 240, 200, 160], grades:['A','B','C','D','E'], note:'A* deliberately not included — CCEA awards A* only when a candidate achieves grade A overall AND 90% UMS aggregation specifically across their A2 units, a compound rule this single total-UMS threshold cannot correctly represent' },
    'CCEA-Geography-N/A-Alevel': { maxMarks:500, level:'A-Level', boundaries:[400, 350, 300, 250, 200], grades:['A','B','C','D','E'], note:'A* deliberately not included — CCEA awards A* only when a candidate achieves grade A overall (400+/500) AND 90% UMS aggregation specifically across their A2 units, a compound rule this single total-UMS threshold cannot correctly represent. maxMarks corrected from 400 to the confirmed real 500 per CCEA-own Geography grade-boundaries page' },
    'CCEA-History-N/A-Alevel': { maxMarks:300, level:'A-Level', boundaries:[240, 210, 180, 150, 120], grades:['A','B','C','D','E'], note:'A* deliberately not included — CCEA awards A* only when a candidate achieves grade A overall AND 90% UMS aggregation specifically across their A2 units, a compound rule this single total-UMS threshold cannot correctly represent' },
    'CCEA-Mathematics-N/A-Alevel': { maxMarks:400, level:'A-Level', boundaries:[320, 280, 240, 200, 160], grades:['A','B','C','D','E'], note:'A* deliberately not included — CCEA awards A* only when a candidate achieves grade A overall AND 90% UMS aggregation specifically across their A2 units, a compound rule this single total-UMS threshold cannot correctly represent' },
    'CCEA-Physics-N/A-Alevel': { maxMarks:300, level:'A-Level', boundaries:[240, 210, 180, 150, 120], grades:['A','B','C','D','E'], note:'A* deliberately not included — CCEA awards A* only when a candidate achieves grade A overall AND 90% UMS aggregation specifically across their A2 units, a compound rule this single total-UMS threshold cannot correctly represent' },
    'CCEA-Technology and Design-N/A-Alevel': { maxMarks:300, level:'A-Level', boundaries:[240, 210, 180, 150, 120], grades:['A','B','C','D','E'], note:'A* deliberately not included — CCEA awards A* only when a candidate achieves grade A overall AND 90% UMS aggregation specifically across their A2 units, a compound rule this single total-UMS threshold cannot correctly represent' },
},

  // ─── 2020 (pandemic year — no summer exams) ────────────────────────────────
  2020: {
    // Whole-qualification boundaries below marked with a '// <board document>' tag were taken from the exam boards' own published documents (checked 2026-11),
    // replacing the earlier '~estimated' or per-paper placeholder values. Documents used:
    //   AQA GCSE grade boundaries November 2020 — filestore.aqa.org.uk/over/stat_pdf/AQA-GCSE-GDE-BDY-NOV-2020.PDF
    // Entries that still say '~estimated' have not been checked against a board document.
    'AQA-Mathematics-Higher': { maxMarks:240, boundaries:[194,159,124,95,67,39,25,null,null], note:'November 2020 series (no summer 2020 exams)' }, // AQA GCSE grade boundaries November 2020 8300H Mathematics Higher
    'AQA-Mathematics-Foundation': { maxMarks:240, boundaries:[null,null,null,null,146,116,86,56,26], note:'November 2020 series (no summer 2020 exams)' }, // AQA GCSE grade boundaries November 2020 8300F Mathematics Foundation
    'AQA-English Language':            { maxMarks:80,  boundaries:[57,51,45,39,33,26,19,12,5], note:'~estimated Nov 2020' },
    'AQA-English Literature':          { maxMarks:80,  boundaries:[64,57,49,41,33,25,18,11,5], note:'~estimated Nov 2020' },
    'AQA-Biology-Higher':              { maxMarks:100, boundaries:[66,58,50,39,29,18,13,9,4], note:'~estimated pandemic year' },
    'AQA-Biology-Foundation':          { maxMarks:100, boundaries:[50,44,38,32,26,20,15,10,5], note:'~estimated pandemic year' },
    'AQA-Chemistry-Higher':            { maxMarks:100, boundaries:[67,59,51,40,29,18,13,9,4], note:'~estimated pandemic year' },
    'AQA-Chemistry-Foundation':        { maxMarks:100, boundaries:[49,43,37,31,25,19,14,9,4], note:'~estimated pandemic year' },
    'AQA-Physics-Higher':              { maxMarks:100, boundaries:[65,57,49,38,28,17,13,8,4], note:'~estimated pandemic year' },
    'AQA-Physics-Foundation':          { maxMarks:100, boundaries:[49,43,37,31,25,19,14,9,4], note:'~estimated pandemic year' },
    'AQA-Combined Science-Higher':     { maxMarks:70,  boundaries:[43,40,37,34,31,27,20,14,7], note:'~estimated pandemic year' },
    'AQA-Combined Science-Foundation': { maxMarks:70,  boundaries:[38,34,30,26,22,18,13,9,4], note:'~estimated pandemic year' },
    'AQA-Geography':                   { maxMarks:88,  boundaries:[66,59,51,44,36,28,20,12,5], note:'~estimated pandemic year' },
    'AQA-History':                     { maxMarks:64,  boundaries:[49,43,37,31,24,18,13,8,4], note:'~estimated pandemic year' },
    'AQA-Religious Studies':           { maxMarks:102, boundaries:[83,77,71,63,55,47,34,21,9], note:'~estimated pandemic year' },
    'AQA-Sociology':                   { maxMarks:100, boundaries:[73,67,62,54,46,36,26,16,7], note:'~estimated pandemic year' },
    'AQA-Psychology':                  { maxMarks:100, boundaries:[74,68,61,53,45,36,26,16,7], note:'~estimated pandemic year' },
    'AQA-German-Higher':               { maxMarks:60,  boundaries:[45,39,33,27,21,15,11,7,4], note:'~estimated pandemic year' },
    'AQA-French-Higher':               { maxMarks:60,  boundaries:[44,38,32,26,20,14,10,7,3], note:'~estimated pandemic year' },
    'AQA-Spanish-Higher':              { maxMarks:60,  boundaries:[44,38,32,26,20,14,10,7,3], note:'~estimated pandemic year' },
    'OCR-Computer Science':            { maxMarks:80,  boundaries:[62,54,46,38,30,22,16,11,6], note:'~estimated pandemic year' },
    'Edexcel-Mathematics-Higher':      { maxMarks:80,  boundaries:[59,49,39,29,20,11,8,5,3], note:'~estimated pandemic year' },
    'Edexcel-Mathematics-Foundation':  { maxMarks:80,  boundaries:[45,39,33,27,21,15,11,7,4], note:'~estimated pandemic year' },
    'WJEC-Mathematics-Higher':         { maxMarks:80,  boundaries:[57,49,41,33,25,17,12,8,4], note:'~estimated pandemic year' },
    'CCEA-Mathematics-Higher':         { maxMarks:100, boundaries:[69,60,51,41,31,21,15,10,5], grades:['A*','A','B','C*','C','D','E','F','G'], note:'~estimated pandemic year' },
    // A-Level 2020
    'AQA-Mathematics-N/A-Alevel':      { maxMarks:100, level:'A-Level', boundaries:[61,48,37,27,17,9],  grades:['A*','A','B','C','D','E'], note:'~estimated pandemic year' },
    'AQA-Biology-N/A-Alevel':          { maxMarks:87,  level:'A-Level', boundaries:[60,49,38,27,18,9],  grades:['A*','A','B','C','D','E'], note:'~estimated pandemic year' },
    'AQA-Chemistry-N/A-Alevel':        { maxMarks:100, level:'A-Level', boundaries:[73,60,45,34,23,12], grades:['A*','A','B','C','D','E'], note:'~estimated pandemic year' },
    'AQA-Physics-N/A-Alevel':          { maxMarks:83,  level:'A-Level', boundaries:[56,45,34,24,15,7],  grades:['A*','A','B','C','D','E'], note:'~estimated pandemic year' },
    'Edexcel-Mathematics-N/A-Alevel':  { maxMarks:100, level:'A-Level', boundaries:[63,49,38,28,18,8],  grades:['A*','A','B','C','D','E'], note:'~estimated pandemic year' },
    'OCR-Computer Science-N/A-Alevel': { maxMarks:100, level:'A-Level', boundaries:[65,53,41,30,19,9],  grades:['A*','A','B','C','D','E'], note:'~estimated pandemic year' },
  
    // ── CCEA AS/A-Level additions — real UMS boundaries, stable for the specification's lifetime per CCEA's own documentation, so applied to every year (2020) ──
    'CCEA-Biology-N/A-ASLevel': { maxMarks:160, level:'AS-Level', boundaries:[128, 112, 96, 80, 64], grades:['A','B','C','D','E'] },
    'CCEA-Business Studies-N/A-ASLevel': { maxMarks:160, level:'AS-Level', boundaries:[128, 112, 96, 80, 64], grades:['A','B','C','D','E'] },
    'CCEA-Chemistry-N/A-ASLevel': { maxMarks:160, level:'AS-Level', boundaries:[128, 112, 96, 80, 64], grades:['A','B','C','D','E'] },
    'CCEA-Geography-N/A-ASLevel': { maxMarks:160, level:'AS-Level', boundaries:[128, 112, 96, 80, 64], grades:['A','B','C','D','E'] },
    'CCEA-History-N/A-ASLevel': { maxMarks:200, level:'AS-Level', boundaries:[160, 140, 120, 100, 80], grades:['A','B','C','D','E'] },
    'CCEA-Mathematics-N/A-ASLevel': { maxMarks:160, level:'AS-Level', boundaries:[128, 112, 96, 80, 64], grades:['A','B','C','D','E'] },
    'CCEA-Physics-N/A-ASLevel': { maxMarks:240, level:'AS-Level', boundaries:[192, 168, 144, 120, 96], grades:['A','B','C','D','E'] },
    'CCEA-Technology and Design-N/A-ASLevel': { maxMarks:240, level:'AS-Level', boundaries:[192, 168, 144, 120, 96], grades:['A','B','C','D','E'] },
    'CCEA-Biology-N/A-Alevel': { maxMarks:400, level:'A-Level', boundaries:[320, 280, 240, 200, 160], grades:['A','B','C','D','E'], note:'A* deliberately not included — CCEA awards A* only when a candidate achieves grade A overall AND 90% UMS aggregation specifically across their A2 units, a compound rule this single total-UMS threshold cannot correctly represent' },
    'CCEA-Business Studies-N/A-Alevel': { maxMarks:300, level:'A-Level', boundaries:[240, 210, 180, 150, 120], grades:['A','B','C','D','E'], note:'A* deliberately not included — CCEA awards A* only when a candidate achieves grade A overall AND 90% UMS aggregation specifically across their A2 units, a compound rule this single total-UMS threshold cannot correctly represent' },
    'CCEA-Chemistry-N/A-Alevel': { maxMarks:400, level:'A-Level', boundaries:[320, 280, 240, 200, 160], grades:['A','B','C','D','E'], note:'A* deliberately not included — CCEA awards A* only when a candidate achieves grade A overall AND 90% UMS aggregation specifically across their A2 units, a compound rule this single total-UMS threshold cannot correctly represent' },
    'CCEA-Geography-N/A-Alevel': { maxMarks:500, level:'A-Level', boundaries:[400, 350, 300, 250, 200], grades:['A','B','C','D','E'], note:'A* deliberately not included — CCEA awards A* only when a candidate achieves grade A overall (400+/500) AND 90% UMS aggregation specifically across their A2 units, a compound rule this single total-UMS threshold cannot correctly represent. maxMarks corrected from 400 to the confirmed real 500 per CCEA-own Geography grade-boundaries page' },
    'CCEA-History-N/A-Alevel': { maxMarks:300, level:'A-Level', boundaries:[240, 210, 180, 150, 120], grades:['A','B','C','D','E'], note:'A* deliberately not included — CCEA awards A* only when a candidate achieves grade A overall AND 90% UMS aggregation specifically across their A2 units, a compound rule this single total-UMS threshold cannot correctly represent' },
    'CCEA-Mathematics-N/A-Alevel': { maxMarks:400, level:'A-Level', boundaries:[320, 280, 240, 200, 160], grades:['A','B','C','D','E'], note:'A* deliberately not included — CCEA awards A* only when a candidate achieves grade A overall AND 90% UMS aggregation specifically across their A2 units, a compound rule this single total-UMS threshold cannot correctly represent' },
    'CCEA-Physics-N/A-Alevel': { maxMarks:300, level:'A-Level', boundaries:[240, 210, 180, 150, 120], grades:['A','B','C','D','E'], note:'A* deliberately not included — CCEA awards A* only when a candidate achieves grade A overall AND 90% UMS aggregation specifically across their A2 units, a compound rule this single total-UMS threshold cannot correctly represent' },
    'CCEA-Technology and Design-N/A-Alevel': { maxMarks:300, level:'A-Level', boundaries:[240, 210, 180, 150, 120], grades:['A','B','C','D','E'], note:'A* deliberately not included — CCEA awards A* only when a candidate achieves grade A overall AND 90% UMS aggregation specifically across their A2 units, a compound rule this single total-UMS threshold cannot correctly represent' },
},

  // ─── 2019 ──────────────────────────────────────────────────────────────────
  2019: {
    // Whole-qualification boundaries below marked with a '// <board document>' tag were taken from the exam boards' own published documents (checked 2026-11),
    // replacing the earlier '~estimated' or per-paper placeholder values. Documents used:
    //   Pearson Edexcel GCSE (9-1) grade boundaries June 2019 — qualifications.pearson.com/content/dam/pdf/Support/Grade-boundaries/GCSE/1906-GCSE-9--1-subject-grade-boundaries.pdf
    //   Pearson Edexcel GCE AS and A level grade boundaries June 2019 — qualifications.pearson.com/content/dam/pdf/Support/Grade-boundaries/A-level/gce-subject-grade-boundaries.pdf
    //   AQA GCSE grade boundaries June 2019 — filestore.aqa.org.uk/over/stat_pdf/AQA-GCSE-GDE-BDY-JUN-2019.PDF
    //   AQA A-level reformed linear grade boundaries June 2019 — filestore.aqa.org.uk/over/stat_pdf/AQA-A-LEVEL-RL-GDE-BDY-JUN-2019.PDF
    //   OCR GCSE (9-1) grade boundaries June 2019 — ocr.org.uk/Images/552370-gcse-9-1-grade-boundaries-june-2019.pdf
    //   OCR AS and A Level grade boundaries June 2019 — ocr.org.uk/Images/552365-reformed-a-level-grade-boundaries-june-2019.pdf
    // Entries that still say '~estimated' have not been checked against a board document.
    'AQA-Mathematics-Higher':          { maxMarks:240, boundaries:[206,171,136,105,74,43,27,null,null] },
    'AQA-Mathematics-Foundation':      { maxMarks:240, boundaries:[null,null,null,null,157,122,89,57,25] },
    'AQA-English Language':            { maxMarks:160, boundaries:[127,117,108,97,86,76,56,36,16] },
    'AQA-English Literature':          { maxMarks:160, boundaries:[141,127,113,98,83,68,50,33,16] },
    'AQA-Biology-Higher':              { maxMarks:200, boundaries:[134,120,107,89,72,55,46,null,null] },
    'AQA-Biology-Foundation':          { maxMarks:200, boundaries:[null,null,null,null,130,114,83,52,21] },
    'AQA-Chemistry-Higher':            { maxMarks:200, boundaries:[144,125,107,88,69,50,40,null,null] },
    'AQA-Chemistry-Foundation':        { maxMarks:200, boundaries:[null,null,null,null,133,115,83,52,21] },
    'AQA-Physics-Higher':              { maxMarks:200, boundaries:[143,125,108,89,70,51,41,null,null] },
    'AQA-Physics-Foundation':          { maxMarks:200, boundaries:[null,null,null,null,129,111,80,50,20] },
    'AQA-Combined Science-Higher': { maxMarks:420, boundaries:[269,251,233,216,199,180,161,142,123,105,87,78], grades:['9-9','9-8','8-8','8-7','7-7','7-6','6-6','6-5','5-5','5-4','4-4','4-3'], note:'Combined Science: Trilogy (8464)' }, // AQA GCSE grade boundaries June 2019 8464 Combined Science: Trilogy
    'AQA-Combined Science-Foundation': { maxMarks:420, boundaries:[243,221,200,173,146,119,93,67,41], grades:['5-5','5-4','4-4','4-3','3-3','3-2','2-2','2-1','1-1'], note:'Combined Science: Trilogy (8464)' }, // AQA GCSE grade boundaries June 2019 8464 Combined Science: Trilogy
    'AQA-Geography':                   { maxMarks:252, boundaries:[184,165,147,129,112,95,69,44,19] },
    'AQA-History':                     { maxMarks:168, boundaries:[112,99,87,76,65,55,40,25,11] },
    'AQA-Religious Studies':           { maxMarks:204, boundaries:[182,169,157,141,125,110,81,52,24] },
    'AQA-Sociology':                   { maxMarks:200, boundaries:[138,126,115,101,87,73,52,31,10] },
    'AQA-Psychology':                  { maxMarks:200, boundaries:[155,141,127,111,95,79,59,39,19] },
    'AQA-German-Higher':               { maxMarks:240, boundaries:[201,179,157,135,114,93,82,null,null] },
    'AQA-French-Higher':               { maxMarks:240, boundaries:[203,181,159,141,123,106,97,null,null] },
    'AQA-Spanish-Higher':              { maxMarks:240, boundaries:[205,181,158,138,119,100,90,null,null] },
    'OCR-Computer Science': { maxMarks:160, boundaries:[137,125,113,99,85,71,54,38,22], note:'J276 (the specification before J277), Overall row for components 01 and 02' }, // OCR GCSE grade boundaries June 2019, overall rows J276
    'Edexcel-Mathematics-Higher': { maxMarks:240, boundaries:[198,167,137,108,80,52,38,null,null] }, // Pearson Edexcel GCSE grade boundaries June 2019, overall rows 1MA1
    'Edexcel-Mathematics-Foundation': { maxMarks:240, boundaries:[null,null,null,null,184,149,111,73,36] }, // Pearson Edexcel GCSE grade boundaries June 2019, overall rows 1MA1
    'WJEC-Mathematics-Higher':         { maxMarks:80,  boundaries:[60,52,44,35,27,19,14,9,4], note:'~estimated' },
    'CCEA-Mathematics-Higher':         { maxMarks:100, boundaries:[74,65,56,46,36,26,19,12,6], grades:['A*','A','B','C*','C','D','E','F','G'], note:'~estimated' },
    // A-Level 2019
    'AQA-Mathematics-N/A-Alevel': { maxMarks:300, level:'A-Level', boundaries:[231,185,151,118,85,52], grades:['A*','A','B','C','D','E'] }, // AQA A-level reformed linear grade boundaries June 2019 7357
    'AQA-Biology-N/A-Alevel': { maxMarks:260, level:'A-Level', boundaries:[178,149,125,101,77,53], grades:['A*','A','B','C','D','E'] }, // AQA A-level reformed linear grade boundaries June 2019 7402
    'AQA-Chemistry-N/A-Alevel': { maxMarks:300, level:'A-Level', boundaries:[246,206,170,135,100,65], grades:['A*','A','B','C','D','E'] }, // AQA A-level reformed linear grade boundaries June 2019 7405
    'AQA-Physics-N/A-Alevel': { maxMarks:250, level:'A-Level', boundaries:[198,170,142,115,88,61], grades:['A*','A','B','C','D','E'], note:'Option D (Turning points) shown; the other options differ by up to 6 marks at A* (197 to 203)' }, // AQA A-level reformed linear grade boundaries June 2019 7408 option D
    'Edexcel-Mathematics-N/A-Alevel': { maxMarks:300, level:'A-Level', boundaries:[217,165,134,103,73,43], grades:['A*','A','B','C','D','E'] }, // Pearson Edexcel GCE AS and A level grade boundaries June 2019, overall rows 9MA0
    'OCR-Computer Science-N/A-Alevel': { maxMarks:350, level:'A-Level', boundaries:[285,250,212,174,137,100], grades:['A*','A','B','C','D','E'] }, // OCR AS and A Level grade boundaries June 2019, overall rows H446
  
    // ── AQA GCSE additions, real June 2019 boundaries — not previously present for 2019 ──
    'AQA-Business': { maxMarks:180, boundaries:[142,132,123,111,99,88,65,42,19] },
    'AQA-Citizenship Studies': { maxMarks:160, boundaries:[132,121,110,96,82,69,51,33,15] },
    'AQA-Computer Science': { maxMarks:160, boundaries:[137,125,114,100,86,72,53,35,17] },
    'AQA-Dance': { maxMarks:400, boundaries:[322,296,270,240,211,182,135,88,42] },
    'AQA-Design & Technology': { maxMarks:200, boundaries:[165,151,138,122,106,90,66,43,20] },
    'AQA-Drama': { maxMarks:200, boundaries:[173,160,148,131,115,99,75,51,27] },
    'AQA-Economics': { maxMarks:160, boundaries:[129,121,114,102,90,79,61,43,26] },
    'AQA-Engineering': { maxMarks:200, boundaries:[173,161,149,134,120,106,79,53,27] },
    'AQA-Food Preparation & Nutrition': { maxMarks:200, boundaries:[173,160,147,131,115,100,75,50,26] },
    'AQA-Media Studies': { maxMarks:240, boundaries:[189,172,155,135,115,96,71,47,23] },
    'AQA-Music': { maxMarks:240, boundaries:[191,178,165,151,137,123,97,71,45] },
    'AQA-Physical Education': { maxMarks:260, boundaries:[199,187,175,159,144,129,97,65,34] },
    'AQA-Bengali-Higher': { maxMarks:240, boundaries:[216,192,168,143,119,95,83,null,null] },
    'AQA-Bengali-Foundation': { maxMarks:240, boundaries:[null,null,null,null,150,125,91,57,24] },
    'AQA-Mandarin Chinese-Higher': { maxMarks:240, boundaries:[205,166,127,110,93,77,69,null,null] },
    'AQA-Mandarin Chinese-Foundation': { maxMarks:240, boundaries:[null,null,null,null,119,103,79,55,31] },
    'AQA-French-Foundation': { maxMarks:240, boundaries:[null,null,null,null,169,152,111,71,31] },
    'AQA-German-Foundation': { maxMarks:240, boundaries:[null,null,null,null,169,149,109,69,30] },
    'AQA-Italian-Higher': { maxMarks:240, boundaries:[204,173,142,123,105,87,78,null,null] },
    'AQA-Italian-Foundation': { maxMarks:240, boundaries:[null,null,null,null,146,130,95,60,25] },
    'AQA-Modern Hebrew-Higher': { maxMarks:240, boundaries:[205,173,142,126,110,95,87,null,null] },
    'AQA-Modern Hebrew-Foundation': { maxMarks:240, boundaries:[null,null,null,null,164,139,114,89,64] },
    'AQA-Panjabi-Higher': { maxMarks:240, boundaries:[223,206,190,170,151,132,122,null,null] },
    'AQA-Panjabi-Foundation': { maxMarks:240, boundaries:[null,null,null,null,194,175,124,74,24] },
    'AQA-Polish-Higher': { maxMarks:240, boundaries:[212,195,179,166,153,140,133,null,null] },
    'AQA-Polish-Foundation': { maxMarks:240, boundaries:[null,null,null,null,179,166,119,72,25] },
    'AQA-Spanish-Foundation': { maxMarks:240, boundaries:[null,null,null,null,163,144,105,66,28] },
    'AQA-Statistics-Higher': { maxMarks:160, boundaries:[139,126,114,94,74,55,45,null,null] },
    'AQA-Statistics-Foundation': { maxMarks:160, boundaries:[null,null,null,null,93,81,58,36,14] },
    'AQA-Urdu-Higher': { maxMarks:240, boundaries:[221,210,199,175,151,127,115,null,null] },
    'AQA-Urdu-Foundation': { maxMarks:240, boundaries:[null,null,null,null,174,158,113,68,24] },

    // ── CCEA AS/A-Level additions — real UMS boundaries, stable for the specification's lifetime per CCEA's own documentation, so applied to every year (2019) ──
    'CCEA-Biology-N/A-ASLevel': { maxMarks:160, level:'AS-Level', boundaries:[128, 112, 96, 80, 64], grades:['A','B','C','D','E'] },
    'CCEA-Business Studies-N/A-ASLevel': { maxMarks:160, level:'AS-Level', boundaries:[128, 112, 96, 80, 64], grades:['A','B','C','D','E'] },
    'CCEA-Chemistry-N/A-ASLevel': { maxMarks:160, level:'AS-Level', boundaries:[128, 112, 96, 80, 64], grades:['A','B','C','D','E'] },
    'CCEA-Geography-N/A-ASLevel': { maxMarks:160, level:'AS-Level', boundaries:[128, 112, 96, 80, 64], grades:['A','B','C','D','E'] },
    'CCEA-History-N/A-ASLevel': { maxMarks:200, level:'AS-Level', boundaries:[160, 140, 120, 100, 80], grades:['A','B','C','D','E'] },
    'CCEA-Mathematics-N/A-ASLevel': { maxMarks:160, level:'AS-Level', boundaries:[128, 112, 96, 80, 64], grades:['A','B','C','D','E'] },
    'CCEA-Physics-N/A-ASLevel': { maxMarks:240, level:'AS-Level', boundaries:[192, 168, 144, 120, 96], grades:['A','B','C','D','E'] },
    'CCEA-Technology and Design-N/A-ASLevel': { maxMarks:240, level:'AS-Level', boundaries:[192, 168, 144, 120, 96], grades:['A','B','C','D','E'] },
    'CCEA-Biology-N/A-Alevel': { maxMarks:400, level:'A-Level', boundaries:[320, 280, 240, 200, 160], grades:['A','B','C','D','E'], note:'A* deliberately not included — CCEA awards A* only when a candidate achieves grade A overall AND 90% UMS aggregation specifically across their A2 units, a compound rule this single total-UMS threshold cannot correctly represent' },
    'CCEA-Business Studies-N/A-Alevel': { maxMarks:300, level:'A-Level', boundaries:[240, 210, 180, 150, 120], grades:['A','B','C','D','E'], note:'A* deliberately not included — CCEA awards A* only when a candidate achieves grade A overall AND 90% UMS aggregation specifically across their A2 units, a compound rule this single total-UMS threshold cannot correctly represent' },
    'CCEA-Chemistry-N/A-Alevel': { maxMarks:400, level:'A-Level', boundaries:[320, 280, 240, 200, 160], grades:['A','B','C','D','E'], note:'A* deliberately not included — CCEA awards A* only when a candidate achieves grade A overall AND 90% UMS aggregation specifically across their A2 units, a compound rule this single total-UMS threshold cannot correctly represent' },
    'CCEA-Geography-N/A-Alevel': { maxMarks:500, level:'A-Level', boundaries:[400, 350, 300, 250, 200], grades:['A','B','C','D','E'], note:'A* deliberately not included — CCEA awards A* only when a candidate achieves grade A overall (400+/500) AND 90% UMS aggregation specifically across their A2 units, a compound rule this single total-UMS threshold cannot correctly represent. maxMarks corrected from 400 to the confirmed real 500 per CCEA-own Geography grade-boundaries page' },
    'CCEA-History-N/A-Alevel': { maxMarks:300, level:'A-Level', boundaries:[240, 210, 180, 150, 120], grades:['A','B','C','D','E'], note:'A* deliberately not included — CCEA awards A* only when a candidate achieves grade A overall AND 90% UMS aggregation specifically across their A2 units, a compound rule this single total-UMS threshold cannot correctly represent' },
    'CCEA-Mathematics-N/A-Alevel': { maxMarks:400, level:'A-Level', boundaries:[320, 280, 240, 200, 160], grades:['A','B','C','D','E'], note:'A* deliberately not included — CCEA awards A* only when a candidate achieves grade A overall AND 90% UMS aggregation specifically across their A2 units, a compound rule this single total-UMS threshold cannot correctly represent' },
    'CCEA-Physics-N/A-Alevel': { maxMarks:300, level:'A-Level', boundaries:[240, 210, 180, 150, 120], grades:['A','B','C','D','E'], note:'A* deliberately not included — CCEA awards A* only when a candidate achieves grade A overall AND 90% UMS aggregation specifically across their A2 units, a compound rule this single total-UMS threshold cannot correctly represent' },
    'CCEA-Technology and Design-N/A-Alevel': { maxMarks:300, level:'A-Level', boundaries:[240, 210, 180, 150, 120], grades:['A','B','C','D','E'], note:'A* deliberately not included — CCEA awards A* only when a candidate achieves grade A overall AND 90% UMS aggregation specifically across their A2 units, a compound rule this single total-UMS threshold cannot correctly represent' },
},
}

// ── OFFICIAL PAST PAPER & MARK SCHEME SOURCES ──────────────────────────────────
// Every URL below was checked directly against each board's own site. These are the boards'
// official *search/finder tools* (type in a subject, get every paper + mark scheme + examiner
// report for it), not individual guessed PDF URLs. That's a deliberate choice: exam board file
// storage gets restructured periodically (AQA alone has changed its PDF path scheme more than
// once), so a hand-built list of hundreds of direct PDF links would silently rot into 404s.
// The finder tools below are the boards' own permanent front doors and won't break the same way.
// CCEA splits its finder by qualification level (GCSE vs GCE/AS/A-level) rather than one combined
// tool — reflected below rather than flattened, since a single CCEA URL would be wrong half the time.
export const PAST_PAPER_SOURCES = {
  AQA: {
    pastPapers:     'https://www.aqa.org.uk/past-papers-and-mark-schemes-finder',
    gradeBoundaries:'https://www.aqa.org.uk/exams-administration/results-days/grade-boundaries',
    examTimetables: 'https://www.aqa.org.uk/exams-administration/dates-and-timetables',
  },
  Edexcel: {
    pastPapers:     'https://qualifications.pearson.com/en/support/support-topics/exams/past-papers.html',
    gradeBoundaries:'https://qualifications.pearson.com/en/support/support-topics/results-certification/grade-boundaries.html',
    examTimetables: 'https://qualifications.pearson.com/en/support/support-topics/exams/exam-timetables.html',
  },
  OCR: {
    pastPapers:     'https://www.ocr.org.uk/qualifications/past-paper-finder/',
    gradeBoundaries:'https://www.ocr.org.uk/qualifications/grade-boundaries/',
    examTimetables: 'https://www.ocr.org.uk/administration/key-dates-and-timetables/',
    note: 'OCR (Oxford Cambridge and RSA) was renamed "Cambridge OCR" in September 2025 — same board, same site, new name. Left as "OCR" here since that\'s still the board key used throughout this app\'s data files.',
  },
  WJEC: {
    pastPapers:     'https://www.wjec.co.uk/home/past-papers/',
    // WJEC publishes grade boundaries as dated PDFs, so this is the stable landing page that lists them, not one PDF.
    gradeBoundaries:'https://www.wjec.co.uk/ed/home/administration/results-grade-boundaries-and-prs/grade-boundaries/',
    examTimetables: 'https://www.wjec.co.uk/ed/home/administration/key-dates-and-timetables/',
    eduqasPastPapers: 'https://www.eduqas.co.uk/home/past-papers-and-mark-schemes/',
    note: 'WJEC and Eduqas are the same organisation (WJEC = Welsh-medium/Wales-focused specs, Eduqas = the England-focused equivalent brand); this app treats them as one board internally. Most subjects students in England actually sit are Eduqas-branded — use eduqasPastPapers for those.',
  },
  CCEA: {
    pastPapersGCSE: 'https://ccea.org.uk/key-stage-4/gcse/past-papers-mark-schemes',
    pastPapersGCE:  'https://ccea.org.uk/post-16/gce/past-papers-mark-schemes',
    // Like the past-paper finders, CCEA's timetables are separate GCSE and GCE pages: examTimetables is the GCSE page.
    examTimetables: 'https://ccea.org.uk/key-stage-4/gcse/timetables',
    examTimetablesGCE: 'https://ccea.org.uk/post-16/gce/timetables',
    note: 'CCEA has no single combined past-papers page — GCSE and GCE (AS/A-level) are separate finder tools. Use pastPapersGCE for both AS-Level and A-Level lookups.',
  },
}

// Returns the correct official finder-tool URL for a board + qualification level. Use this rather
// than hardcoding a board's URL elsewhere, so a future path change only needs updating here.
export function getPastPaperSourceUrl(board, level) {
  board = canonicalBoard(board)
  const src = PAST_PAPER_SOURCES[board]
  if (!src) return null
  if (board === 'CCEA') {
    return level === 'GCSE' ? src.pastPapersGCSE : src.pastPapersGCE
  }
  if (board === 'WJEC') {
    return src.eduqasPastPapers // Eduqas is the relevant brand for the vast majority of app users
  }
  return src.pastPapers
}


// `level` matters here as much as board/tier: PAPER_DATABASE keys A-Level papers with an
// '-Alevel-' infix (e.g. 'AQA-Mathematics-N/A-Alevel-P1') specifically so they can never collide
// with a same-numbered GCSE paper for the same board+subject (e.g. an untiered GCSE subject's
// 'AQA-Geography-N/A-P1'). Previously this function didn't take level at all, so it always built
// the GCSE-style key — meaning it could never find any A-Level paper (always returned null), and
// for untiered subjects that exist at both GCSE and A-Level, it would have silently handed back
// the GCSE paper's spec to an A-Level lookup the moment A-Level data was queried this way.
export function getPaperSpec(board, subject, tier, paper, level) {
  board = canonicalBoard(board)
  const t = tier && tier !== 'N/A' ? tier : 'N/A'
  if (level === 'A-Level') {
    return PAPER_DATABASE[`${board}-${subject}-N/A-Alevel-P${paper}`] || null
  }
  if (level === 'AS-Level') {
    return PAPER_DATABASE[`${board}-${subject}-N/A-ASLevel-P${paper}`] || null
  }
  const key = `${board}-${subject}-${t}-P${paper}`
  const alt = `${board}-${subject}-N/A-P${paper}`
  return PAPER_DATABASE[key] || PAPER_DATABASE[alt] || null
}

// Was a third, separately-drifting copy of this list (see subjects.js's TIERED_SUBJECTS, which is
// now the single source of truth — imported below).
const TIERED = TIERED_SUBJECTS

function normSubj(subject) {
  return subject
    .replace(/ A$/, '').replace(/ B$/, '')
    .replace(/ \(Advancing Biology\)/, '')
    .replace(/ \(Salters\)/, '')
    .replace(/ A \(/, ' (')
    .replace(/\s+A-Level$/, '')
    .trim()
}

// Every boundary set handed back carries provenance, so nothing downstream can mistake another
// year's numbers (or an estimate) for the official boundaries of the year that was asked for.
//   requestedYear  the exam year the caller asked about
//   sourceYear     the year the numbers actually come from
//   verified       true only when the numbers are for exactly the requested year AND the entry is
//                  not flagged as an estimate in its own `note` (RevisionFlow's bundled data marks
//                  estimates with '~estimated'; this flag reflects that labelling, it is not an
//                  independent check against the board's PDF)
//   estimated      true when it is a flagged estimate OR a different year was substituted
//   fallback       true when sourceYear !== requestedYear
//   label          ready-to-show text describing exactly what the student is looking at
function withProvenance(data, board, requestedYear, sourceYear) {
  if (!data) return null
  const reqYear   = Number(requestedYear) || sourceYear
  const flagged   = /estimat/i.test(data.note || '')
  const fallback  = sourceYear !== reqYear
  const verified  = !flagged && !fallback
  let label
  if (fallback)      label = `Official boundary data unavailable for ${reqYear} — estimated using ${sourceYear} boundaries`
  else if (flagged)  label = `Estimated ${sourceYear} boundaries — not confirmed against the board's published figures`
  else               label = `${sourceYear} boundaries as bundled with RevisionFlow`
  return {
    ...data,
    provenance: {
      requestedYear: reqYear, sourceYear, verified, estimated: flagged || fallback, fallback,
      source: 'RevisionFlow bundled boundary data', board, label,
    },
  }
}

export function getBoundaries(board, subject, tier, year, level) {
  board = canonicalBoard(board)
  const norm = normSubj(subject)
  const isTieredSubj = TIERED.includes(subject) || TIERED.includes(norm)
  const isALevel = level === 'A-Level'
  const isASLevel = level === 'AS-Level'

  function lookupIn(yearData) {
    if (!yearData) return null
    if (isALevel) {
      return yearData[`${board}-${subject}-N/A-Alevel`] || yearData[`${board}-${norm}-N/A-Alevel`] || null
    }
    if (isASLevel) {
      return yearData[`${board}-${subject}-N/A-ASLevel`] || yearData[`${board}-${norm}-N/A-ASLevel`] || null
    }
    if (isTieredSubj && tier && tier !== 'N/A') {
      return yearData[`${board}-${subject}-${tier}`]
          || yearData[`${board}-${norm}-${tier}`]
          || yearData[`${board}-${subject}`]
          || yearData[`${board}-${norm}`]
          || null
    }
    return yearData[`${board}-${subject}`] || yearData[`${board}-${norm}`] || null
  }

  // 2026 results started landing 13 Aug (A-Level/AS) and 20 Aug (GCSE) 2026. Try real 2026 data
  // first for this specific combo before falling back, instead of the old blanket redirect that
  // would have silently ignored real 2026 data forever once it existed.
  if (year === 2026 && GRADE_BOUNDARIES[2026]) {
    const real2026 = lookupIn(GRADE_BOUNDARIES[2026])
    if (real2026) return withProvenance(real2026, board, year, 2026)
  }
  const lookupYear = (!GRADE_BOUNDARIES[year] || year === 2026) ? 2025 : year
  const sourceYear = GRADE_BOUNDARIES[lookupYear] ? lookupYear : 2024
  const yearData = GRADE_BOUNDARIES[lookupYear] || GRADE_BOUNDARIES[2024]
  return withProvenance(lookupIn(yearData), board, year, sourceYear)
}

export function getBoundariesForPaper(board, subject, tier, year, paper, level) {
  board = canonicalBoard(board)
  // Mirrors the 2026-first-then-fallback logic in getBoundaries() above.
  if (year === 2026 && GRADE_BOUNDARIES[2026] && level !== 'A-Level' && level !== 'AS-Level') {
    const paperKey2026 = `${board}-${subject}-P${paper}`
    if (GRADE_BOUNDARIES[2026][paperKey2026]) return withProvenance(GRADE_BOUNDARIES[2026][paperKey2026], board, year, 2026)
  }
  const lookupYear = (!GRADE_BOUNDARIES[year] || year === 2026) ? 2025 : year
  const sourceYear = GRADE_BOUNDARIES[lookupYear] ? lookupYear : 2024
  const yearData = GRADE_BOUNDARIES[lookupYear] || GRADE_BOUNDARIES[2024]
  // A handful of untiered GCSE subjects (AQA English Literature, AQA Geography) have a different
  // maxMarks/boundary set per paper, so they're keyed as `${board}-${subject}-P${paper}` rather
  // than at subject level. That key was never given a level suffix because it only ever existed
  // for GCSE — so this lookup must stay GCSE-only. Without the level guard, an A-Level or
  // AS-Level paper for a same-named subject (e.g. Geography) could silently match a GCSE paper's
  // boundaries the moment their paper numbers lined up.
  if (yearData && level !== 'A-Level' && level !== 'AS-Level') {
    const paperKey = `${board}-${subject}-P${paper}`
    if (yearData[paperKey]) return withProvenance(yearData[paperKey], board, year, sourceYear)
  }
  return getBoundaries(board, subject, tier, year, level)
}

// Boundary sets are usually out of the WHOLE subject (e.g. 240 for three 80-mark papers), but a
// single past paper is worth fewer marks (e.g. 80). Comparing a paper's raw mark with the
// whole-subject boundaries is wrong: 75/80 would be measured against marks out of 240 and come out
// as a low grade. This converts the boundaries to the paper by PERCENTAGE: the marks needed on a
// paper worth `paperMaxMarks` to reach the same percentage as each boundary (rounded up, because
// scores are whole marks). A boundary set that is already out of the paper's total is returned as is.
export function scaleBoundariesToPaper(boundaryData, paperMaxMarks) {
  if (!boundaryData) return null
  const paperMax = Number(paperMaxMarks)
  const setMax = Number(boundaryData.maxMarks)
  if (!(paperMax > 0) || !(setMax > 0) || paperMax === setMax) return boundaryData
  return {
    ...boundaryData,
    maxMarks: paperMax,
    scaledFrom: setMax,
    // 1e-9 stops float noise (e.g. 68.00000000000001) from demanding an extra mark.
    boundaries: boundaryData.boundaries.map(b => (b === null || b === undefined ? b : Math.max(0, Math.ceil((b / setMax) * paperMax - 1e-9)))),
  }
}

// score is out of paperMaxMarks. Pass paperMaxMarks whenever the boundary set might be out of a
// different total (any whole-subject set); omit it only when score and boundaries share a total.
export function calculateGradeFromBoundaries(score, boundaryData, paperMaxMarks) {
  if (!boundaryData) return null
  const scaled = paperMaxMarks ? scaleBoundariesToPaper(boundaryData, paperMaxMarks) : boundaryData
  const { boundaries, grades } = scaled
  const gradeLabels = grades || ['9','8','7','6','5','4','3','2','1']
  for (let i = 0; i < boundaries.length; i++) {
    if (boundaries[i] !== null && score >= boundaries[i]) return gradeLabels[i]
  }
  return 'U'
}

export function getBoundariesWithPercentages(board, subject, tier, year, paper, level) {
  const data = paper
    ? getBoundariesForPaper(board, subject, tier, year, paper, level)
    : getBoundaries(board, subject, tier, year, level)
  if (!data) return null
  const gradeLabels = data.grades || ['9','8','7','6','5','4','3','2','1']
  return {
    ...data,
    withPercentages: data.boundaries.map((b,i) => ({
      grade:      gradeLabels[i],
      marks:      b,
      percentage: b !== null ? Math.round((b / data.maxMarks)*100) : null,
      estimated:  !!(data.note && data.note.includes('~')),
    })).filter(x => x.marks !== null)
  }
}

export const AVAILABLE_YEARS = [2026, 2025, 2024, 2023, 2022, 2021, 2020, 2019]
// Where bundled data for a requested year is missing (or flagged as an estimate), getBoundaries()
// says so through its `provenance` field rather than passing another year's numbers off as official.
