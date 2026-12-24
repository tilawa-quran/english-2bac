# English 2 Bac — تانية بكالوريا

كلمات وقواعد اللغة الإنجليزية للصف الثاني الثانوي (تانية بكالوريا) — الفصل الدراسي الأول.

## Branch status

- `main` — the live site at https://tilawa-quran.github.io/english-2bac/ . Currently serves **v1.4** (APK `English2Bac.apk`, versionCode 5): 205 words, 15 grammar topics, recorded audio.
- `book-v2` — **work in progress, not deployed.** Rebuilt from the Gem 2027 Part One vocabulary and grammar extraction:
  - 5 units, 20 lessons, each lesson with its own word list and its own grammar.
  - 1,109 words, 93 grammar topics, 378 explanation rows. English and Arabic are taken verbatim from the extraction files.
  - The app UI was restructured for it (unit → lesson → words + grammar → topic rows).

## Audio — pending

`book-v2` has **no audio files yet**. The word and grammar clips for the new structure are being generated; until they are added the branch will play no recorded audio (the Android build falls back to device TTS, the web build stays silent).

Expected file names:
- words: `w-<unit>-<lesson>-<index>.mp3` (e.g. `w-1-1-0.mp3`) — 1,109 files
- grammar: `g-<unit>-<lesson>-<topic>.mp3` (e.g. `g-1-1-0.mp3`) — 93 files

## Files

`index.html`, `app.css`, `app.js`, `data.js`, `photo.jpg`, `logo.jpg`, `unit-1..5.jpg`, `English2Bac.apk`, `*.mp3`.
