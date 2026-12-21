# Make.com Automation Setup (IPHFL Team Confirmation)

This connects the website's **Team Registration** form (`/register`) to **Make.com** so every new team receives a Pharaoh-themed confirmation email and switches from **Pending → Active** (assigned to the competition) once they confirm.

## How the Flow Works

1. User submits `/register` (`src/pages/TeamRegistration.jsx`).
2. `POST /api/register` saves the team with `status: "pending"`, `competition_assigned: false`, and a unique `confirmation_token`.
3. The user immediately sees the **"Check Your Email to Activate Your Team!"** screen.
4. Your server POSTs the team data to `MAKE_WEBHOOK_URL`.
5. **Make.com** sends the Pharaoh-designed HTML email (`make_pharaoh_email_template.html`) to `leaderEmail` with `leaderName`, `teamName`, `confirmYesUrl`, and `confirmNoUrl`.
6. When the user clicks **Yes, We Will Attend & Activate Team**, `/confirm-team` calls `POST /api/teams/confirm` and flips the team from `pending` → `active` with `competition_assigned: true`.

---

## Step 1: Build the Scenario in Make.com

1. Open your Make.com tab and click **Create a new scenario**.
2. **Module 1 — Webhooks → Custom webhook**
   - Click **Add**, name it `IPHFL Team Registered`, and click **Save**.
   - **Copy the webhook URL** that Make gives you.
3. **Module 2 — Gmail (or Email) → Send an Email**
   - **To:** `{{1.leaderEmail}}`
   - **Subject:** `𓂀 Confirm Attendance to Activate Team {{1.teamName}} — IPHFL`
   - **Body Type / Content Type:** `HTML`
   - **Content:** Paste the entire contents of [`make_pharaoh_email_template.html`](./make_pharaoh_email_template.html).
     - The placeholders `{{1.leaderName}}`, `{{1.teamName}}`, `{{1.membersCount}}`, `{{1.confirmYesUrl}}`, and `{{1.confirmNoUrl}}` match Module 1 automatically.
   - *(Optional)* Add a Google Sheets / Notion module in parallel to log each team with `Status = Pending`.
4. Save the scenario and toggle **Scheduling** to **ON (Immediately as data arrives)**.

---

## Step 2: Connect the Website to Make.com

Set these environment variables in your local `.env` and in **Vercel → Project Settings → Environment Variables**:

```env
MAKE_WEBHOOK_URL=https://hook.eu1.make.com/YOUR_WEBHOOK_ID
PUBLIC_SITE_URL=https://pharaohleague.org
```

*(For local testing, you can omit `PUBLIC_SITE_URL` so confirmation links automatically point to your local server.)*

---

## Webhook Payload Sent to Make.com

```json
{
  "event": "team_registered",
  "teamName": "Golden Scarabs",
  "teamKey": "golden scarabs",
  "status": "pending",
  "membersCount": 3,
  "leaderName": "Ahmed Hassan",
  "leaderEmail": "ahmed@example.com",
  "members": [
    {
      "fullName": "Ahmed Hassan",
      "email": "ahmed@example.com",
      "grade": "Grade 11",
      "participatedBefore": false,
      "role": "team_leader"
    }
  ],
  "confirmationToken": "48-char-hex-token",
  "confirmYesUrl": "https://pharaohleague.org/confirm-team?token=...&response=yes",
  "confirmNoUrl": "https://pharaohleague.org/confirm-team?token=...&response=no",
  "createdAt": "2026-12-21T16:25:00.000Z"
}
```
