# Medicine-Tracker-with-AI-Assist
A simple, 100% free web app for anyone to use. It helps Elders or anyone easily manage their own daily medicines, dosages, and timings—while also allowing their loved ones to stay connected and help from anywhere, on a phone, tablet, or computer
# 💊 Family Medicine Manager

A zero-cost, browser-based web application for tracking family medications, dosages, and schedules—powered by **Google Sheets**, **Google Apps Script**, and the **Google Gemini API**.

 https://tinyurl.com/TaareMed-AI[Open Family Medicine Manager](https://script.google.com/macros/s/AKfycbxY6G9ipvdSomzOvExKKxByw63nmXwFWVtxu57_QU1VTSayNBP0a4H869uOPB8-7KD04A/exec)
 Public App: (https://tinyurl.com/TaareMed-AI)
 
---

## ✨ Key Features

- **Medication & Schedule Tracking:** Record medicine names, dosages, timings, food instructions, and treatment durations in a clean, responsive interface designed for mobile, tablet, and desktop screens.
- **AI-Powered Tools (Gemini API):**
  - **Polypharmacy Analysis:** Reviews active medications together to flag potential interactions and overlaps.
  - **Per-Medicine Breakdown:** Generates plain-language explanations for individual medicines, saved permanently in Google Sheets with options to edit or delete.
  - **Handwritten List Reader:** Extracts medication details from uploaded handwritten lists or prescriptions.
  - **Resilient Model Fallback:** Automatically handles transient API errors (such as HTTP 404/503) by falling back across supported Gemini models.
- **Change History Log:** Tracks all additions, edits, deletions, modifiers, dosages, and timestamps for full accountability across caregivers.
- **One-Tap WhatsApp Copy:** Formats a clean, concise medication schedule (medicine name, timing, food instructions, and duration) ready to paste into WhatsApp.
- **Built-In Guide & Clear Loading States:** Includes an in-app user guide, login/logout session flow, and status notices during AI or database processing.

---

## 🛠️ Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Backend** | Google Apps Script (`Code.gs`) |
| **Frontend** | HTML5, CSS / Tailwind CSS, Vanilla JS (`Index.html`) |
| **Database** | Google Sheets (zero hosting cost) |
| **AI Engine** | Google Gemini API |

---

## 📂 Repository Structure

```text
├── Code.gs        # Server-side Google Apps Script logic, Sheets CRUD, Gemini API calls
├── Index.html     # Responsive frontend UI, AI dropdown tools, history view, WhatsApp export
└── README.md      # Project documentation
```

---

## 🚀 Setup & Deployment

You can deploy your own private copy in under 5 minutes with no paid servers:

1. **Create a Google Sheet:** Open [Google Sheets](https://sheets.google.com) and create a new blank spreadsheet.
2. **Open Apps Script:** Go to **Extensions → Apps Script**.
3. **Add the Code:**
   - Replace the default contents of `Code.gs` with the `Code.gs` file from this repository.
   - Click **+** next to **Files**, choose **HTML**, name it `Index` (creating `Index.html`), and paste the contents of `Index.html`.
4. **Configure Your Gemini API Key:**
   - Get a free API key from [Google AI Studio](https://aistudio.google.com/).
   - In Apps Script, go to **Project Settings (⚙️) → Script Properties → Add script property**.
   - Add your API key (e.g., `GEMINI_API_KEY`) matching the property name referenced in `Code.gs`.
5. **Deploy as a Web App:**
   - Click **Deploy → New deployment**.
   - Select **Web app** as the type.
   - Set **Execute as:** `Me` and **Who has access:** `Anyone` (or restrict to specific accounts as needed).
   - Click **Deploy**, authorize permissions, and copy your `/exec` URL.

---

## 📱 Install on Your Phone (Home Screen Shortcut)

- **Android (Chrome):** Open the web app link → tap **⋮ (top-right)** → **Add to Home screen** → **Add**.
- **iPhone (Safari):** Open the link in **Safari** → tap the **Share** icon → **Add to Home Screen** → **Add**.

---

## ⚠️ Medical Disclaimer

This application is intended for personal organization and informational purposes only. AI-generated medication summaries and polypharmacy checks are **not** a substitute for professional medical advice, diagnosis, or treatment. Always consult a qualified physician or pharmacist before making changes to any medication regimen.

---

## 📬 Contact & Credits

Built by **Taare Ventures** & **Taare Social**.

- 🌐 Website: [www.taaresocial.com](https://www.taaresocial.com)
- ✉️ Email: [taareventures@gmail.com](mailto:taareventures@gmail.com)

- ## 📊 Google Sheet Database Schema

Create the following tabs in your Google Sheet with the exact header rows in **Row 1** before deploying:

### 1. `Medicines` (Active Medication Schedule)
| Column | Header | Description |
| :--- | :--- | :--- |
| **A** | `ID` | Unique row identifier (auto-generated) |
| **B** | `FamilyCode` | Family group identifier for multi-family filtering |
| **C** | `PatientName` | Name of the family member |
| **D** | `MedicineName` | Brand or generic name of the medication |
| **E** | `Dosage` | Strength and quantity (e.g., `500mg - 1 tablet`) |
| **F** | `Timing` | Schedule slots (e.g., `Morning, Night`) |
| **G** | `FoodInstructions` | e.g., `After Food`, `Before Food`, `Empty Stomach` |
| **H** | `Duration` | Stated course length (e.g., `Ongoing`, `10 days`) |
| **I** | `Notes` | Doctor's notes or special instructions |
| **J** | `AI_Analysis` | Saved per-medicine Gemini AI breakdown (editable/deletable) |
| **K** | `LastModifiedBy` | Email or name of the last caregiver to edit |
| **L** | `LastUpdated` | Timestamp of the last update |

### 2. `History` (Change & Audit Log)
| Column | Header | Description |
| :--- | :--- | :--- |
| **A** | `Timestamp` | Date and time of the change |
| **B** | `FamilyCode` | Family group identifier |
| **C** | `ModifiedBy` | Caregiver email or name who made the change |
| **D** | `Action` | `Added`, `Edited`, or `Deleted` |
| **E** | `PatientName` | Affected family member |
| **F** | `MedicineName` | Affected medication |
| **G** | `Dosage` | Dosage recorded at the time of the action |
| **H** | `Details` | Summary of what changed |

### 3. `Users` (Login & Family Access)
| Column | Header | Description |
| :--- | :--- | :--- |
| **A** | `Email` | Authorized user email address |
| **B** | `Name` | Display name shown in the Change History log |
| **C** | `FamilyCode` | Shared family access code |
| **D** | `Role` | `Admin` or `Member` |

---

## 🚀 Setup & Deployment

You can deploy your own private copy in under 5 minutes with no paid servers:

1. **Create the Google Sheet:** Open [Google Sheets](https://sheets.google.com), create a new blank spreadsheet, and add the `Medicines`, `History`, and `Users` tabs with the Row 1 headers above.
2. **Add Your First User:** In the `Users` tab, add your email, name, a `FamilyCode` (e.g., `FAM01`), and set `Role` to `Admin`.
3. **Open Apps Script:** Go to **Extensions → Apps Script**.
4. **Add the Code:**
   - Replace the default contents of `Code.gs` with the `Code.gs` file from this repository.
   - Click **+** next to **Files**, choose **HTML**, name it `Index` (creating `Index.html`), and paste the contents of `Index.html`.
5. **Configure Your Gemini API Key:**
   - Get a free API key from [Google AI Studio](https://aistudio.google.com/).
   - In Apps Script, go to **Project Settings (⚙️) → Script Properties → Add script property**.
   - Add `GEMINI_API_KEY` as the property name and paste your key as the value.
6. **Deploy as a Web App:**
   - Click **Deploy → New deployment**.
   - Select **Web app** as the type.
   - Set **Execute as:** `Me` and **Who has access:** `Anyone`.
   - Click **Deploy**, authorize permissions, and copy your `/exec` URL.
