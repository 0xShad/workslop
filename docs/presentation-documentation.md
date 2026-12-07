# workslop — Project Presentation & User Guide

---

## 1. Project Overview and Purpose

### What is workslop?
workslop is an AI-powered job search, resume builder, and application management web platform created specifically for students, interns, on-the-job trainees (OJT), and fresh graduates in the Philippines.

Instead of forcing job seekers to jump between scattered job boards, messy spreadsheets, and generic resume templates, workslop brings everything together in one clean, organized workspace:

- **Smart Job Discovery:** Refreshes early-career Philippine job opportunities every day and shows each student a clear match score based on their real skills and education.
- **Resume Builder & CV Import:** Allows students to build a clean, professional resume from scratch or upload an existing PDF resume so the system can organize their details automatically.
- **Truthful AI Resume Coach:** Reviews a student's resume against a specific job posting and suggests clear wording improvements. It never invents fake experience or skills—instead, it highlights real strengths and honestly points out any missing skills to learn.
- **Application Tracker & Daily Goals:** Helps students track every job they saved, applied to, or interviewed for, with follow-up reminders, a 4-week activity tracker, and fresh daily goals that reset every morning.

### Purpose of the System
Many students and fresh graduates struggle to land their first internship or job—not because they lack potential, but because their job search is disorganized and their resumes are not tailored to the roles they want. workslop was built to remove that friction, save time, and help early-career job seekers present their real qualifications with confidence.

*(Insert the System Architecture diagram here.)*

---

## 2. Deployment Plan and Why We Chose It

### Our Deployment Method: Cloud-Hosted Serverless Platform
workslop is deployed on **Vercel** (a modern cloud web hosting platform) connected directly to our **GitHub** project repository, supported by three trusted cloud services:
- **Supabase Cloud** for storing user data, managing logins (Email and Google Sign-In), and securely saving uploaded files such as profile photos and resumes.
- **Upstash Redis** as a high-speed daily memory cache so job listings load almost instantly for every user all day long.
- **Google Gemini AI** to power daily job curation, resume suggestions, and PDF resume reading.

*(Insert the Deployment Architecture diagram here.)*

### Why We Chose This Approach
1. **No Physical Servers to Maintain:** Earlier during development, automated background tasks ran on a local computer setup, which meant the system would stop working if that computer turned off. Moving everything to Vercel's cloud platform ensures the website stays online 24/7 and automatically handles increases in student traffic.
2. **Fast, Reliable Performance:** Using a daily cache means the system does not have to repeatedly search the database every time a student browses job pages. Pages load quickly on both laptops and mobile phones.
3. **Automatic Updates with Zero Downtime:** Whenever our team approves and publishes an improvement to the project, Vercel automatically builds, checks, and launches the update smoothly without taking the website offline.
4. **Built-In Security:** All traffic is encrypted with HTTPS, user accounts are isolated so students can only ever see their own private data, and strong password rules plus Google Sign-In protect accounts from unauthorized access.

---

## 3. Maintenance and Backup Plan

### Database Backup Plan (Monthly Full + Daily Differential)
To guarantee that student profiles, resumes, and application records are never lost due to human error or system issues, workslop runs an automated two-tier backup schedule every night at **2:00 AM Philippine Time**:

- **Monthly Full Backup (1st Day of Every Month):** Creates a complete copy of the entire system database and saves it as a compressed, verified backup file inside a private, locked cloud storage vault.
- **Daily Differential Backup (2nd Day to End of the Month):** Every following day of the month, the system automatically backs up only the new or changed records since the 1st-of-the-month Full Backup. This keeps daily backups fast and lightweight while still protecting every day's data.
- **Automatic Safety Net:** If a daily backup ever runs before a monthly Full Backup exists, the system automatically performs a Full Backup first so there is never a gap in recovery coverage.
- **Extra Security Before Downloading:** Backup files are completely hidden from regular users. Even when an authorized administrator needs to download a backup from the Admin Console, the system requires them to **re-enter their admin password** to verify their identity first, and logs the date and time of every download.
- **How Recovery Works:** If the database ever needs to be restored, the administrator simply downloads that month's Day-1 Full Backup plus the most recent Daily Differential Backup to restore the system to its latest state.

### Routine System Maintenance
- **Daily (Automated):** The system automatically refreshes the day's Philippine early-career job listings at 8:00 AM and completes the nightly database backup at 2:00 AM. If the daily job refresh ever encounters an external service issue, a built-in safety guard keeps the previous day's jobs live so students never see an empty job board.
- **Weekly:** Check hosting health logs, verify that nightly backups completed without errors, and monitor AI usage limits.
- **Monthly:** Run automated quality and security checks, test-download the monthly Full Backup to confirm file integrity, and apply routine software updates.
- **Quarterly:** Rotate internal security keys and review account security settings.

---

## 4. Troubleshooting Example We Handled

### Real Issue: Google Sign-In Redirecting Users Back to the Homepage After Going Live

**What Happened:**
Right after deploying workslop from our local testing environment to the live Vercel website, we tested the "Continue with Google" button. Instead of taking the user into their Home Dashboard after choosing their Google account, the browser landed back on the public homepage with a login code stuck in the address bar.

**How We Found the Cause:**
We inspected the live web address returned by Google and checked our authentication security settings. For safety, our authentication service only allows logins to finish at web addresses that are explicitly pre-approved. Because our new live Vercel address had not yet been added to the approved redirect list—and included an extra redirect parameter—the security system rejected the shortcut and safely bounced the user back to the homepage.

**How We Fixed It:**
1. We updated the live authentication settings to approve our production Vercel address.
2. We simplified the Google Sign-In callback link so it always matches the approved address cleanly.
3. We added an automatic redirect safeguard so that even if a login ever lands on the homepage with a verification code, the website seamlessly forwards it to complete the sign-in and open the dashboard.

**Result:**
After applying the fix, clicking "Continue with Google" on the live website signed the user in immediately, imported their name and profile photo, and launched the guided welcome tour on the Home Dashboard.

---

## 5. Short User Manual & Training Guide (For Students & Fresh Graduates)

### Step 1: Creating Your Account & Getting Started
1. Visit the workslop website and click **Get Started**.
2. Sign up in one click using **Continue with Google**, or register with your **Email and Password** (your password must be at least 8 characters and include an uppercase letter, a lowercase letter, a number, and a special character—a live checklist guides you as you type).
3. On your first login, follow the short **Guided Tour** on the Home Dashboard, then complete the quick **3-Step Profile Setup** (your basic info, school/degree, and skills) so job recommendations match your background right away.

### Step 2: Using Your Home Dashboard
- **Job Spotlight & Categories:** View how many current Philippine roles match your skills and jump straight into categories like Technology, Design, Data, Marketing, Business, Support, or Remote.
- **Today's Goals:** Check off your 3 personalized daily goals to stay consistent. Goals refresh automatically every morning and include quick arrows that take you directly to each task.
- **Application Progress:** See a quick summary of your saved jobs, submitted applications, interviews, and upcoming reminders.

### Step 3: Finding and Saving Jobs
1. Click **Find jobs** in the left menu.
2. Type a role, company, or skill into the search bar, and narrow down results using the **Remote / Hybrid / On-site** and **Internship / Fresh Grad** filters.
3. Click any job listing to read the details and see your **Match Score**, which clearly shows which required skills you already have and which ones you are missing.
4. Click the **Bookmark** button to save a role, **Track Application** to send it to your tracker, or **Apply** to open the job posting. Use the page numbers at the bottom to browse more listings.

### Step 4: Building & Tailoring Your Resume with AI
1. Click **AI resume** in the left menu (or open **Resume builder** from your top-right account menu).
2. Create a resume from scratch or click **Upload PDF CV** to import an existing resume automatically.
3. Inside **AI Resume Studio**, pick your resume, paste a job description you want to apply for, and click **Analyze**.
4. Review the suggested wording improvements side-by-side. Approve only the suggestions you like, then save or download your finished resume as a PDF.

### Step 5: Tracking Your Applications
1. Click **Applications** in the left menu (or use the **Quick log app** button anytime).
2. Switch between **Board View** and **Table View** to move each application across Saved, Applied, Interview, Offer, and Rejected.
3. Open any application to add interview notes or set a follow-up reminder so you never miss a deadline.

### Step 6: Customizing Your Profile & Settings
1. Open **My profile** from the top-right account menu to view your interactive **3D Career Pass**, your 4-week application activity calendar, and your skill levels.
2. Open **Settings** to upload or change your **Profile Picture**, update your education or experiences, switch between **Light and Dark Mode**, and adjust the **Sound Volume** slider.
