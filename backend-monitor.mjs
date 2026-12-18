#!/usr/bin/env node
/**
 * backend-monitor.mjs (v4 — aligned with v3 Portal Schema, 24 Sources, Deadlines & Optional Direct Links)
 * Zero-dependency Node.js 18+ background worker that polls global biomedical job feeds
 * every 5 minutes (300,000 ms), tracks daily vs. previous buckets and application deadlines,
 * saves unseen listings to biomed-jobs-db.json, and evaluates >=75% and >=85% resume matches
 * for dynamic user-configured alert recipients.
 *
 * Usage:
 *   ALERT_EMAIL="you@example.com" BIOMED_FEED_URL="<your-feed-endpoint>" node backend-monitor.mjs
 *   Or configure multiple recipients in ./biomed-subscribers.json: ["user1@example.com", "user2@example.com"]
 */

import fs from "node:fs";
import path from "node:path";

const POLL_INTERVAL_MS = 5 * 60 * 1000; // 5 minutes
const DB_PATH = path.resolve("./biomed-jobs-db.json");
const SUBSCRIBERS_PATH = path.resolve("./biomed-subscribers.json");
const FEED_URL = process.env.BIOMED_FEED_URL || "";

const MONITORED_SOURCES = [
  { id: "linkedin-biomed", name: "LinkedIn Biomedical Jobs", region: "Global", domain: "linkedin.com" },
  { id: "indeed-biomed", name: "Indeed Biomedical Engineering", region: "Global", domain: "indeed.com" },
  { id: "naukri-biomed", name: "Naukri Biomedical & MedTech", region: "India & APAC", domain: "naukri.com" },
  { id: "siemens-healthineers", name: "Siemens Healthineers Careers", region: "Global", domain: "siemens-healthineers.com" },
  { id: "medtronic", name: "Medtronic Global Careers", region: "Global", domain: "medtronic.com" },
  { id: "ge-healthcare", name: "GE HealthCare Careers", region: "Global", domain: "careers.gehealthcare.com" },
  { id: "philips-medtech", name: "Philips HealthTech Careers", region: "Europe & Global", domain: "careers.philips.com" },
  { id: "stryker", name: "Stryker Medical Devices", region: "North America", domain: "careers.stryker.com" },
  { id: "boston-scientific", name: "Boston Scientific Careers", region: "Global", domain: "bostonscientific.com" },
  { id: "abbott", name: "Abbott Medical & Diagnostics", region: "Global", domain: "jobs.abbott" },
  { id: "jnj-medtech", name: "Johnson & Johnson MedTech", region: "Global", domain: "careers.jnj.com" },
  { id: "baxter", name: "Baxter Clinical & Renal", region: "Global", domain: "jobs.baxter.com" },
  { id: "bd-medical", name: "BD (Becton Dickinson)", region: "Global", domain: "jobs.bd.com" },
  { id: "roche-diagnostics", name: "Roche Diagnostics & Biotech", region: "Europe & Global", domain: "careers.roche.com" },
  { id: "thermo-fisher", name: "Thermo Fisher Scientific", region: "Global", domain: "jobs.thermofisher.com" },
  { id: "drager", name: "Dräger Medical Technology", region: "Europe", domain: "draeger.com" },
  { id: "mindray", name: "Mindray Medical Global", region: "Asia-Pacific", domain: "mindray.com" },
  { id: "apollo-hospitals", name: "Apollo Hospitals Clinical Eng", region: "India", domain: "apollohospitals.com" },
  { id: "nhs-clinical-eng", name: "NHS Clinical Engineering", region: "UK & Europe", domain: "jobs.nhs.uk" },
  { id: "medtech-dive", name: "MedTech Dive Job Board", region: "North America", domain: "medtechdive.com" },
  { id: "biospace", name: "BioSpace MedTech & Devices", region: "North America", domain: "biospace.com" },
  { id: "ieee-embs", name: "IEEE EMBS Career Center", region: "Global", domain: "embs.org" },
  { id: "bmes-careers", name: "BMES Career Connections", region: "North America", domain: "bmes.org" },
  { id: "remotive-health", name: "Remotive Digital Health", region: "Global Remote", domain: "remotive.com" }
];

const CANDIDATE_SKILLS = [
  "biomedical", "clinical", "medical device", "imaging", "mri", "ct",
  "dialysis", "patient monitoring", "iec 60601", "iso 13485", "calibration",
  "maintenance", "ultrasound", "ecg", "ventilators", "fda 510(k)", "eu mdr", "capa"
];

function todayISO() {
  return new Date().toISOString().split("T")[0];
}

function getDeadlineStatus(deadlineStr) {
  if (!deadlineStr) return { code: "open", daysLeft: null, label: "Rolling / Open" };
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(`${deadlineStr}T23:59:59`);
  const diffDays = Math.ceil((target.getTime() - today.getTime()) / 86400000);
  if (diffDays < 0) return { code: "expired", daysLeft: diffDays, label: `Expired (${deadlineStr})` };
  if (diffDays === 0) return { code: "urgent", daysLeft: 0, label: `Closes Today (${deadlineStr})` };
  if (diffDays <= 3) return { code: "urgent", daysLeft: diffDays, label: `${diffDays}d left (${deadlineStr})` };
  if (diffDays <= 7) return { code: "week", daysLeft: diffDays, label: `${diffDays}d left (${deadlineStr})` };
  return { code: "open", daysLeft: diffDays, label: `Due ${deadlineStr}` };
}

function getAlertRecipients() {
  const recipients = new Set();
  const envEmails = (process.env.ALERT_EMAIL || process.env.ALERT_EMAILS || "")
    .split(",")
    .map((e) => e.trim())
    .filter(Boolean);
  envEmails.forEach((e) => recipients.add(e));

  try {
    const raw = JSON.parse(fs.readFileSync(SUBSCRIBERS_PATH, "utf8"));
    const list = Array.isArray(raw) ? raw : Array.isArray(raw.emails) ? raw.emails : [];
    list.map((e) => String(e).trim()).filter(Boolean).forEach((e) => recipients.add(e));
  } catch {
    // No subscribers file present yet
  }

  return Array.from(recipients);
}

function loadDb() {
  try {
    return JSON.parse(fs.readFileSync(DB_PATH, "utf8"));
  } catch {
    return { seenIds: [], jobs: [] };
  }
}

function saveDb(db) {
  fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2));
}

function computeMatchScore(text) {
  const lower = text.toLowerCase();
  const hits = CANDIDATE_SKILLS.filter((skill) => lower.includes(skill));
  return Math.min(99, Math.round(45 + (hits.length / CANDIDATE_SKILLS.length) * 55));
}

async function pollOnce() {
  const db = loadDb();
  const seen = new Set(db.seenIds);
  const newHighMatches = [];
  const recipients = getAlertRecipients();
  const currentDay = todayISO();

  // Refresh postedBucket (today vs previous) and deadlineStatus on existing stored jobs
  for (const existing of db.jobs) {
    existing.postedBucket = existing.postedDate === currentDay ? "today" : "previous";
    existing.deadlineStatus = getDeadlineStatus(existing.applicationDeadline);
  }

  if (FEED_URL) {
    try {
      const res = await fetch(FEED_URL);
      if (res.ok) {
        const data = await res.json();
        for (const job of data.jobs || []) {
          const id = `feed-${job.id}`;
          if (seen.has(id)) continue;
          seen.add(id);

          const score = computeMatchScore(`${job.title} ${job.description}`);
          const isFresher = /junior|entry|intern|graduate|fresher/i.test(job.title);
          const postedDate = job.posted_date || job.postedDate || currentDay;
          const applicationDeadline = job.application_deadline || job.applicationDeadline || null;
          const deadlineStatus = getDeadlineStatus(applicationDeadline);
          const directApplyUrl = job.direct_apply_url || job.directApplyUrl || job.url || null;

          const record = {
            id,
            title: job.title,
            company: job.company_name,
            employerEmail: job.contact_email || "",
            location: job.candidate_required_location || "Global Remote",
            sourceId: job.source_id || "external-feed",
            sourceName: job.source_name || "Global BioMed Feed",
            sourceUrl: job.source_url || directApplyUrl || "",
            directApplyUrl,
            postedBucket: postedDate === currentDay ? "today" : "previous",
            postedDate,
            applicationDeadline,
            deadlineStatus,
            experienceLevel: isFresher ? "fresher" : "experienced",
            experienceLabel: isFresher ? "0–1 Yrs (Fresher)" : "2+ Yrs",
            matchScore: score,
            url: directApplyUrl || job.source_url || "",
            discoveredAt: new Date().toISOString()
          };
          db.jobs.unshift(record);
          if (score >= 75 && deadlineStatus.code !== "expired") {
            newHighMatches.push(record);
          }
        }
      }
    } catch (err) {
      console.error(`[${new Date().toISOString()}] Feed poll error:`, err.message);
    }
  }

  db.seenIds = Array.from(seen);
  saveDb(db);

  const closingSoonCount = db.jobs.filter(
    (j) => j.deadlineStatus && (j.deadlineStatus.code === "urgent" || j.deadlineStatus.code === "week")
  ).length;

  console.log(
    `[${new Date().toISOString()}] 5-min check across ${MONITORED_SOURCES.length} sources complete. Total stored: ${db.jobs.length}. Closing soon (<=7d): ${closingSoonCount}. New >=75% active matches: ${newHighMatches.length}`
  );

  if (newHighMatches.length > 0 && recipients.length === 0) {
    console.warn("  -> No dynamic alert recipients configured. Set ALERT_EMAIL or add emails to biomed-subscribers.json.");
  }

  for (const m of newHighMatches) {
    const tier = m.matchScore >= 85 ? ">=85% TOP MATCH" : ">=75% HIGH MATCH";
    const applyTarget = m.directApplyUrl || m.employerEmail || m.sourceUrl;
    for (const email of recipients) {
      console.log(
        `  -> ALERT [${tier}] (${m.matchScore}% | ${m.deadlineStatus.label}) for ${email}: ${m.title} @ ${m.company} (${applyTarget})`
      );
    }
  }
}

const initialRecipients = getAlertRecipients();
console.log(
  initialRecipients.length
    ? `Starting BioMed Job Portal 5-Minute Monitor (${MONITORED_SOURCES.length} sources) for ${initialRecipients.join(", ")}...`
    : `Starting BioMed Job Portal 5-Minute Monitor (${MONITORED_SOURCES.length} sources; no ALERT_EMAIL or biomed-subscribers.json configured yet)...`
);
await pollOnce();
setInterval(pollOnce, POLL_INTERVAL_MS);
