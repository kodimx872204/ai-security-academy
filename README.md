# AI security academy

A free course in AI security with two tracks (Foundations and Practitioner), six domains weighted like the public ISC2 AI Security pilot exam outline (October 2026), server-graded tests and certificates anyone can verify. All lessons and questions are original. This is not an ISC2 course and its certificates are not ISC2 certifications.

## How it works
- Static site (`index.html`, `app.js`, `lessons.js`), served by GitHub Pages.
- Supabase handles sign-up (email and password) and stores attempts and certificates.
- `supabase/001_academy.sql` creates the tables and functions. Every table has row-level security on and no policies, so browsers can only use the functions, which check the signed-in user.
- Tests are drawn and marked on the server. Answers never reach the browser before submission, and final test answers are never shown.
- The question bank with answers is **not** in this repository. Load it into `academy_questions` separately.

## Settings
- `config.js` holds the Supabase project URL and publishable key (public by design).
- In Supabase Auth settings, set the Site URL and redirect URL to the GitHub Pages address so confirmation and password-reset emails link back to the site.
