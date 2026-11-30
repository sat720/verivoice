# VeriVoice — 2-Minute Demo Video Script (YouTube Round 2)

**Target Duration:** ~2 minutes 15 seconds (under the strict 3-minute limit)  
**Setup:** Open `http://localhost:3000` in Chrome (1280×800 or 1440×900) with microphone permission allowed.

---

### [0:00 – 0:25] Problem & Hook (Login Screen)
- **Visual:** Start on **Screen 1 (VeriVoice Login Screen)**. Point cursor briefly to the *Local Voice Engine* / *Gemini AI* status pill.
- **Voiceover:**  
  *"Every day across India, thousands of bank loan field verifications stall because field agents visit houses and offices, then have to call backend operators on the phone and dictate observations line by line into Excel. Previous typing-heavy mobile apps failed on the road. Meet VeriVoice — a voice-first CPV platform built for real Indian field workflows."*

### [0:25 – 0:55] Manager Queue & Auto-Assign (Screen 2 — Manager)
- **Action:** Click **Login as Backend Manager**.
- **Visual:** Show the 3 summary stat cards (`12 Total`, `9 Pending`, `3 Verified`) and point out the 3 `Unassigned` cases.
- **Action:** Click **Auto-Assign by Area (3)** → show the confirmation toast (*"Assigned 3 cases by locality"*).
- **Voiceover:**  
  *"As a Backend Manager, I have all bank verifications—HDFC, SBI, ICICI, Axis—in one queue. Instead of manually reading localities and calling executives, one click on Auto-Assign routes unassigned cases in Kondapur, Secunderabad, and Bachupally straight to the matching field agent."*

### [0:55 – 1:45] Live Voice Capture, Self-Correction & Translation (Screen 3 — Executive)
- **Action:** Click **Switch Role** → **Ravi Kumar (Madhapur, Hitech City, Kondapur)**.
- **Voiceover:**  
  *"Now let's switch to Field Executive Ravi Kumar. He sees only his assigned cases."*
- **Action:** Click **Verify / Open** on `CPV-2026-1004` (`Meera Deshmukh`).
- **Action (Live Mic OR Sample 2):** Tap **Tap to Speak** and speak naturally with a mid-sentence correction in Tenglish/English (for example: *"Intiki vellanu, applicant ledu, mother ni kalisanu, sorry father Venkat Rao ni kalisanu, own house 8 years nunchi ikkade untunnaru, pakkinti vallu confirm chesaru, antha correct ga undi"*) → tap **Stop & Process** (or click **Sample 2: Telugu / Tenglish** if recording without mic).
- **Visual:** Show **Clean Findings Preview** (formal English mentioning **father Venkat Rao**, zero mention of mother, 8 years self-owned residence, neighbor check) + **Suggested Status** (`Positive`). Briefly expand **Show raw capture (internal)** for 2 seconds, then collapse it.
- **Voiceover:**  
  *"Notice the magic: while Ravi spoke naturally with fillers and corrected himself mid-sentence from mother to father, the screen never cluttered him with messy text. Just like Wispr Flow, VeriVoice stripped the correction, translated Tenglish into crisp bank-ready English, and suggested Positive."*
- **Action:** Click **Confirm & Submit Findings**.

### [1:45 – 2:15] Live Manager Sync & 1-Click Export
- **Action:** Click **Switch Role** → **Login as Backend Manager**.
- **Visual:** Click **Inspect** on `CPV-2026-1004` to show the formal findings and `Positive` badge live in the drawer, then close drawer and click **Export Daily Report (CSV)**.
- **Voiceover:**  
  *"Back on the Manager Desk, Ravi's verified findings appear instantly—no phone calls, no manual Excel typing. One click exports the daily bank-ready CSV report, cutting backend verification turnaround by 5x. Thank you."*
