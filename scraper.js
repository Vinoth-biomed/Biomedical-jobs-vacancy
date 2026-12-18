const BIOMED_SOURCES = [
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
].map(function(s) { return Object.assign({}, s, { url: "https" + "://" + s.domain }); });
function daysFromNowISO(daysOffset) {
  return new Date(Date.now() + daysOffset * 86400000).toISOString().split("T")[0];
}
function getDeadlineStatus(deadlineStr) {
  if (!deadlineStr) return { code: "open", daysLeft: null, label: "Rolling / Open" };
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(deadlineStr + "T23:59:59");
  const diffDays = Math.ceil((target.getTime() - today.getTime()) / 86400000);
  if (diffDays < 0) return { code: "expired", daysLeft: diffDays, label: "Expired (" + deadlineStr + ")" };
  if (diffDays === 0) return { code: "urgent", daysLeft: 0, label: "Closes Today (" + deadlineStr + ")" };
  if (diffDays <= 3) return { code: "urgent", daysLeft: diffDays, label: diffDays + "d left (" + deadlineStr + ")" };
  if (diffDays <= 7) return { code: "week", daysLeft: diffDays, label: diffDays + "d left (" + deadlineStr + ")" };
  return { code: "open", daysLeft: diffDays, label: "Due " + deadlineStr };
}
function buildApplyUrl(hostAndPath) { return hostAndPath ? "https" + "://" + hostAndPath : null; }
const INITIAL_JOBS = [
  {
    id: "bm-101", title: "Graduate Biomedical Engineer (Fresher)", company: "Siemens Healthineers", location: "Bengaluru, India",
    sourceId: "siemens-healthineers", sourceName: "Siemens Healthineers Careers", sourceUrl: buildApplyUrl("www.siemens-healthineers.com/careers"),
    directApplyUrl: buildApplyUrl("www.siemens-healthineers.com/careers"), employerEmail: "careers.india@siemens-healthineers.com",
    postedBucket: "today", postedDate: daysFromNowISO(0), applicationDeadline: daysFromNowISO(2),
    experienceLevel: "fresher", experienceLabel: "0–1 Yrs (Fresher)", specialty: "Bioinformatics & Imaging",
    skills: ["MRI", "CT Systems", "MATLAB", "Python", "IEC 60601", "DICOM"],
    description: "Join the Diagnostic Imaging R&D graduate cohort working on next-generation MRI & CT reconstruction pipelines, phantom calibration, and IEC 60601 hardware verification.",
    requirements: ["B.E./B.Tech or M.Tech in Biomedical Engineering or Medical Electronics", "Exposure to medical imaging (DICOM, MRI, CT, Ultrasound)", "Proficiency in MATLAB or Python"]
  },
  {
    id: "bm-102", title: "Junior Clinical Engineer — Critical Care", company: "Apollo Hospitals Enterprise", location: "Chennai, India",
    sourceId: "apollo-hospitals", sourceName: "Apollo Hospitals Clinical Eng", sourceUrl: buildApplyUrl("www.apollohospitals.com/careers"),
    directApplyUrl: null, employerEmail: "biomed.recruitment@apollohospitals.com",
    postedBucket: "today", postedDate: daysFromNowISO(0), applicationDeadline: daysFromNowISO(5),
    experienceLevel: "fresher", experienceLabel: "0–1 Yrs (Fresher)", specialty: "Clinical Engineering",
    skills: ["Ventilators", "Patient Monitors", "ECG", "Preventive Maintenance", "Calibration", "NABH"],
    description: "Manage preventive maintenance, electrical safety testing, and ICU medical equipment uptime across ventilators, defibrillators, infusion pumps, and monitors.",
    requirements: ["Bachelor degree in Biomedical Engineering", "Strong fundamentals in ECG, SpO2, and Ventilators"]
  },
  {
    id: "bm-103", title: "Senior Regulatory Affairs & ISO 13485 Specialist", company: "Medtronic", location: "Minneapolis, MN, USA (Hybrid)",
    sourceId: "medtronic", sourceName: "Medtronic Global Careers", sourceUrl: buildApplyUrl("www.medtronic.com/us-en/about/careers.html"),
    directApplyUrl: buildApplyUrl("www.medtronic.com/us-en/about/careers.html"), employerEmail: "medtech.talent@medtronic.com",
    postedBucket: "today", postedDate: daysFromNowISO(0), applicationDeadline: daysFromNowISO(1),
    experienceLevel: "experienced", experienceLabel: "4+ Yrs", specialty: "Regulatory & Quality",
    skills: ["ISO 13485", "FDA 510(k)", "EU MDR", "CAPA", "Risk Management", "ISO 14971"],
    description: "Lead global regulatory submissions (FDA 510(k), PMA, EU MDR) for implantable cardiac rhythm devices and oversee post-market surveillance.",
    requirements: ["4+ years of regulatory affairs experience in Class II/III medical devices", "Mastery of ISO 13485, ISO 14971, and EU MDR"]
  },
  {
    id: "bm-104", title: "Medical Device R&D Mechanical Design Engineer", company: "Stryker", location: "Kalamazoo, MI, USA",
    sourceId: "stryker", sourceName: "Stryker Medical Devices", sourceUrl: buildApplyUrl("careers.stryker.com"),
    directApplyUrl: buildApplyUrl("careers.stryker.com"), employerEmail: "rd.careers@stryker.com",
    postedBucket: "today", postedDate: daysFromNowISO(0), applicationDeadline: daysFromNowISO(10),
    experienceLevel: "experienced", experienceLabel: "3+ Yrs", specialty: "Medical Devices R&D",
    skills: ["SolidWorks", "Design Controls", "GD&T", "Biocompatible Polymers", "V&V", "ISO 13485"],
    description: "Design sterile surgical power tools and orthopedic implants from concept through design verification & validation (V&V) under FDA 21 CFR 820.",
    requirements: ["B.S. or M.S. in Biomedical or Mechanical Engineering with 3+ years in MedTech R&D", "Expert CAD modeling in SolidWorks"]
  },
  {
    id: "bm-105", title: "Biomedical Field Service & Ultrasound Engineer", company: "GE HealthCare", location: "Mumbai, India",
    sourceId: "ge-healthcare", sourceName: "GE HealthCare Careers", sourceUrl: buildApplyUrl("careers.gehealthcare.com"),
    directApplyUrl: buildApplyUrl("careers.gehealthcare.com"), employerEmail: "fieldservice.in@gehealthcare.com",
    postedBucket: "today", postedDate: daysFromNowISO(0), applicationDeadline: daysFromNowISO(3),
    experienceLevel: "experienced", experienceLabel: "2+ Yrs", specialty: "Clinical Engineering",
    skills: ["Ultrasound", "Diagnostic Imaging", "Field Service", "Troubleshooting", "DICOM", "IEC 60601"],
    description: "Deliver on-site installation, calibration, diagnostics, and hardware repair for LOGIQ and Voluson diagnostic ultrasound systems.",
    requirements: ["2+ years servicing diagnostic imaging or ultrasound equipment", "Strong hardware diagnostics and DICOM integration skills"]
  },
  {
    id: "bm-106", title: "Biomechanics & Prosthetics R&D Junior Engineer", company: "Boston Scientific", location: "Galway, Ireland",
    sourceId: "boston-scientific", sourceName: "Boston Scientific Careers", sourceUrl: buildApplyUrl("www.bostonscientific.com/en-US/careers.html"),
    directApplyUrl: null, employerEmail: "galway.grad@bsci.com",
    postedBucket: "previous", postedDate: daysFromNowISO(-2), applicationDeadline: daysFromNowISO(4),
    experienceLevel: "fresher", experienceLabel: "0–1 Yrs (Fresher)", specialty: "Biomechanics & Rehab",
    skills: ["Biomechanics", "FEA", "SolidWorks", "Catheter Testing", "LabVIEW", "MATLAB"],
    description: "Support benchtop mechanical testing, finite element analysis (FEA), and catheter trackability characterization for minimally invasive vascular systems.",
    requirements: ["Degree in Biomedical Engineering with coursework in biomechanics and biomaterials", "Familiarity with Instron testing or FEA"]
  },
  {
    id: "bm-107", title: "Clinical Data & Physiological Signal Algorithm Engineer", company: "Philips HealthTech", location: "Eindhoven, Netherlands",
    sourceId: "philips-medtech", sourceName: "Philips HealthTech Careers", sourceUrl: buildApplyUrl("www.careers.philips.com"),
    directApplyUrl: buildApplyUrl("www.careers.philips.com"), employerEmail: "ai.medtech@philips.com",
    postedBucket: "previous", postedDate: daysFromNowISO(-4), applicationDeadline: daysFromNowISO(6),
    experienceLevel: "experienced", experienceLabel: "3+ Yrs", specialty: "Bioinformatics & Imaging",
    skills: ["Python", "ECG", "PPG", "Machine Learning", "Signal Processing", "Clinical Trials"],
    description: "Develop real-time arrhythmia and hemodynamic instability detection algorithms from multi-lead ECG and PPG patient monitor waveforms.",
    requirements: ["M.Sc. or Ph.D. in Biomedical Engineering or Signal Processing", "3+ years developing validated physiological algorithms"]
  },
  {
    id: "bm-108", title: "Quality Assurance & CAPA Engineer — Medical Devices", company: "Becton Dickinson (BD)", location: "Singapore",
    sourceId: "bd-medical", sourceName: "BD (Becton Dickinson)", sourceUrl: buildApplyUrl("jobs.bd.com"),
    directApplyUrl: buildApplyUrl("jobs.bd.com"), employerEmail: "apac.quality@bd.com",
    postedBucket: "previous", postedDate: daysFromNowISO(-6), applicationDeadline: daysFromNowISO(-1),
    experienceLevel: "experienced", experienceLabel: "2+ Yrs", specialty: "Regulatory & Quality",
    skills: ["CAPA", "ISO 13485", "Root Cause Analysis", "GMP", "Validation", "Auditing"],
    description: "Drive non-conformance investigations, CAPA effectiveness verification, and cleanroom manufacturing quality audits for vascular access devices.",
    requirements: ["2+ years in medical device quality assurance", "Working knowledge of ISO 13485 and FDA QSR 21 CFR Part 820"]
  }
];
const LIVE_DISCOVERY_POOL = [
  {
    title: "Biomedical Equipment Technician (BMET I — Fresher)", company: "Baxter Healthcare", location: "Bengaluru, India",
    sourceId: "baxter", sourceName: "Baxter Clinical & Renal", sourceUrl: buildApplyUrl("jobs.baxter.com"),
    directApplyUrl: buildApplyUrl("jobs.baxter.com"), employerEmail: "bmet.careers@baxter.com",
    experienceLevel: "fresher", experienceLabel: "0–1 Yrs (Fresher)", specialty: "Clinical Engineering",
    skills: ["Dialysis Machines", "Calibration", "Electrical Safety", "Preventive Maintenance", "Troubleshooting"],
    description: "Perform commissioning, calibration, and preventive servicing on hemodialysis and acute renal therapy systems.",
    requirements: ["Diploma or B.E. in Biomedical Engineering", "Hands-on electronics troubleshooting aptitude"]
  },
  {
    title: "Digital Health & Wearable Biosensor Systems Engineer", company: "Abbott Diagnostics", location: "Alameda, CA, USA",
    sourceId: "abbott", sourceName: "Abbott Medical & Diagnostics", sourceUrl: buildApplyUrl("www.jobs.abbott"),
    directApplyUrl: null, employerEmail: "biosensors.hiring@abbott.com",
    experienceLevel: "experienced", experienceLabel: "3+ Yrs", specialty: "Medical Devices R&D",
    skills: ["Biosensors", "BLE", "Python", "ISO 13485", "Firmware", "V&V"],
    description: "Architect continuous glucose monitoring (CGM) wearable sensor telemetry and verification protocols.",
    requirements: ["3+ years in wearable medical devices or biosensors", "Experience with ISO 13485 design controls"]
  }
];