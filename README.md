# BioMed CareerHub (v5.0) — Enterprise Biomedical Job Portal

Upgraded from **v4** into folder `biomed-job-portal-v5` with a modern enterprise UI and full candidate application workflow:

## What's New in v5.0
1. **Professional UI & KPI Dashboard**:
   - Upgraded typography, elevated cards, 6-metric KPI bar (Today's New Jobs, Previous Archive, Closing Soon, >=75% / >=85% Matches, Applications Tracked, Alert & LinkedIn Status), and responsive two-column layouts.
2. **Full-Screen Candidate Profile & LinkedIn Integration (`#profileWorkspace`)**:
   - Dedicated full-screen candidate studio replacing the cramped modal.
   - Built-in **LinkedIn Profile Integration** (`#linkedinUrlInput`, `#syncLinkedinBtn`, `#linkedinStatusPill`) to link and sync candidate handles and biomedical skills.
3. **Interactive PDF Resume Viewer with Drag-and-Drop**:
   - Drag and drop `.pdf`, `.docx`, `.doc`, or `.txt` resumes onto either the main portal banner (`#bannerDropZone`) or the dedicated PDF Studio dropzone (`#pdfDropZone`).
   - Renders an embedded live PDF preview (`<iframe>` via Blob URL) alongside extracted keyword text used for automatic AI match scoring.
4. **Direct Official Application Links & Custom Form with CV Attachment**:
   - Renders both **Apply Directly on Official Portal** (`directApplyUrl`) and **View Source Board** (`sourceUrl`) buttons when available.
   - Enhanced Custom Application Form (`#directApplyForm`) with LinkedIn URL, Phone/WhatsApp, Availability/Notice Period, per-application CV file attachment (`#applyJobCvInput`), tailored cover note, and personal tracker notes.
5. **Applied Tracking Pipeline**:
   - Dedicated **Applied Tracking** tab and pipeline status selector (`Not Applied`, `Applied`, `Under Review`, `Interview Scheduled`, `Offer / Shortlisted`, `Closed`) with live KPI counter.
6. **WhatsApp-Style Floating Notifications (`#waNotificationStack`)**:
   - Crisp green-header floating notification cards with double-check delivery ticks (`✓✓`), timestamps, and instant alerts for >=75% / >=85% matches, CV uploads, LinkedIn sync, and submitted applications.

## Files Included
- `index.html` — Full v5 semantic markup including Auth Gate, Portal Shell, Full-Screen Profile & PDF Studio, Job Details & Custom Form Modal, and WhatsApp-style Notification Stack.
- `styles.css` — Professional v5 stylesheet with full-screen split workspace, drag-and-drop dropzone styling, and WhatsApp-style toast cards.
- `app.js` — Complete v5 controller supporting Blob-backed PDF viewing, drag-and-drop CV parsing, LinkedIn profile sync, custom form CV attachments, applied pipeline tracking, and WhatsApp-style notifications.
- `scraper.js` — 24 global biomedical job portals and initial + live-discovery biomedical roles.
- `matcher.js` — Resume & skill percentage scoring engine (>=75% and >=85% thresholds).
- `backend-monitor.mjs` — Zero-dependency Node.js 18+ background monitor daemon.
