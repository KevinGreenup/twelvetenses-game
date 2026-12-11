# Twelve Tenses – learn.twelvetenses.com

Free, fun English practice games by Kevin (grammar, vocabulary, IELTS, Cambridge and Duolingo English Test practice).
Hosted on Cloudflare Pages; every push to `main` goes live.

- `index.html` – the whole games app (also works as a single file in a Claude artifact)
- `packs.html` – English Pack Quest: card packs and coins
- `ielts.html`, `det.html` – IELTS papers and DET practice
- `speak.html` + `speak-data.js` – Speaking Practice: IELTS and B2 First questions, timer, record yourself, example answers at 3 levels
- `verbs.html` – Irregular Verbs (A1 to C2, all three forms)
- `arcade.js` – Arcade games (Space Shooter, Maze Chase, Snake, Whack-a-Mole) using the normal question picker; loaded at the end of index.html
- `trials.js` – Trial Bike: 5-level motorbike game with question gates (uses the Arcade screen)
- `burger.js` – Burger Blast: physics throwing game (chef, burgers, kitchen rats) with a question before each throw; uses `lib/planck.min.js` (planck.js, MIT, see `lib/planck-LICENSE.txt`)
- `spider.html` – Spider Board: branching conversation map for live speaking lessons (Teachers door, teacher mode only)
- `landing.js` – the front page for new visitors (I'm a teacher / I'm a student); the logo in the top bar opens it again
- `live-quiz.js` – Live Quiz: host on the big screen, players join at /join with a PIN (uses functions/api/live.js)
- `privacy.html`, `terms.html` – privacy and terms pages
- `fonts/` – self-hosted fonts (SIL Open Font License)
- `_headers` – browser caching rules for Cloudflare Pages
- `connect4.html` – Team Connect Four (2–6 teams; more teams = bigger board), question mode, and "Let students join" (live game code) (Teachers door)
- `join.html` – students join a live game at /join with the 4-digit code and play from their own device
- `accounts.js` – online accounts (nickname + 4 or 6 digit PIN, no email) that work on any device, progress sync, and 🏫 My classes for teachers (class codes, see students' progress, give a new PIN); loaded at the end of index.html
- `functions/api/acct.js` – Cloudflare Pages Function for online accounts and classes (same D1 database `DB`; tables are created automatically). PINs are hashed; 5 wrong tries = locked for 10 minutes
- `functions/api/live.js` – Cloudflare Pages Function for live games; needs a D1 database bound as `DB` (tables are created automatically)
