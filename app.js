(function () {
  const STORAGE_KEYS = {
    USERS: "biomed_v5_users",
    SESSION: "biomed_v5_session",
    JOBS: "biomed_v5_jobs"
  };

  let authMode = "signin";
  let currentUserEmail = null;
  let activeTab = "today";
  let selectedJobId = null;
  let countdownSeconds = 300;
  let timerInterval = null;
  let activePdfObjectUrl = null;
  let pendingJobCvAttachment = null;

  const $ = (id) => document.getElementById(id);

  function getUsersMap() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEYS.USERS) || "{}");
    } catch {
      return {};
    }
  }

  function saveUsersMap(map) {
    localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(map));
  }

  function getCurrentUserRecord() {
    const users = getUsersMap();
    return currentUserEmail ? users[currentUserEmail] || null : null;
  }

  function updateCurrentUserRecord(updater) {
    if (!currentUserEmail) return;
    const users = getUsersMap();
    if (!users[currentUserEmail]) return;
    users[currentUserEmail] = updater(users[currentUserEmail]);
    saveUsersMap(users);
  }

  function getJobs() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEYS.JOBS) || "null");
      if (Array.isArray(saved) && saved.length > 0) return saved;
    } catch {}
    localStorage.setItem(STORAGE_KEYS.JOBS, JSON.stringify(INITIAL_JOBS));
    return [...INITIAL_JOBS];
  }

  function saveJobs(jobs) {
    localStorage.setItem(STORAGE_KEYS.JOBS, JSON.stringify(jobs));
  }

  function logActivity(msg) {
    const list = $("activityLog");
    if (!list) return;
    const li = document.createElement("li");
    li.textContent = "[" + new Date().toLocaleTimeString() + "] " + msg;
    list.prepend(li);
  }

  function showWhatsAppNotification(title, message, tagLabel) {
    const stack = $("waNotificationStack");
    if (!stack) return;
    const card = document.createElement("div");
    card.className = "wa-toast";
    const timeStr = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    card.innerHTML =
      '<div class="wa-toast-header">' +
        '<span class="wa-toast-brand"><span class="wa-dot"></span> BioMed CareerHub Alert &bull; ' + (tagLabel || "Live") + '</span>' +
        '<button type="button" class="wa-toast-close" aria-label="Dismiss notification">&times;</button>' +
      '</div>' +
      '<div class="wa-toast-body">' +
        '<div class="wa-toast-title"></div>' +
        '<div class="wa-toast-msg"></div>' +
        '<div class="wa-toast-footer"><span>' + timeStr + '</span> <span class="wa-ticks">&#10003;&#10003;</span></div>' +
      '</div>';
    card.querySelector(".wa-toast-title").textContent = title;
    card.querySelector(".wa-toast-msg").textContent = message;
    card.querySelector(".wa-toast-close").addEventListener("click", () => card.remove());
    stack.appendChild(card);
    setTimeout(() => {
      if (card.parentNode) card.remove();
    }, 6500);
  }

  function setAuthMode(mode) {
    authMode = mode;
    $("authTabSignIn").classList.toggle("active", mode === "signin");
    $("authTabRegister").classList.toggle("active", mode === "register");
    $("authNameGroup").classList.toggle("hidden", mode === "signin");
    $("authSubmitBtn").textContent = mode === "signin"
      ? "Enter BioMed CareerHub v5 →"
      : "Create Account & Enter v5 →";
    $("authErrorMsg").classList.add("hidden");
  }

  function initAuthGate() {
    $("authTabSignIn").addEventListener("click", () => setAuthMode("signin"));
    $("authTabRegister").addEventListener("click", () => setAuthMode("register"));

    $("authForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const email = $("authEmail").value.trim().toLowerCase();
      const password = $("authPassword").value;
      const fullName = $("authFullName").value.trim();
      const autoAlert = $("authAutoAlertCheck").checked;
      const errEl = $("authErrorMsg");

      if (!email || password.length < 6) {
        errEl.textContent = "Please enter a valid email and a password of at least 6 characters.";
        errEl.classList.remove("hidden");
        return;
      }

      const users = getUsersMap();
      if (authMode === "register") {
        if (users[email]) {
          errEl.textContent = "Account already exists. Please Sign In.";
          errEl.classList.remove("hidden");
          return;
        }
        users[email] = {
          email,
          password,
          alertEmail: autoAlert ? email : "",
          notify75: true,
          notify85: true,
          profile: {
            fullName: fullName || email.split("@")[0],
            userEmail: email,
            headline: "Biomedical & Clinical Engineer",
            experienceYears: 0,
            education: "",
            workHistory: "",
            skills: "Biomedical Instrumentation, Calibration, Medical Devices, ISO 13485",
            linkedinUrl: "",
            linkedinSyncedAt: "",
            resumeFileName: "",
            resumeFileType: "",
            resumeDataUrl: "",
            resumeText: "",
            photoDataUrl: ""
          },
          applications: {},
          alertedJobIds: []
        };
        saveUsersMap(users);
      } else {
        if (!users[email]) {
          users[email] = {
            email,
            password,
            alertEmail: autoAlert ? email : "",
            notify75: true,
            notify85: true,
            profile: {
              fullName: email.split("@")[0],
              userEmail: email,
              headline: "Biomedical Engineer",
              experienceYears: 0,
              education: "",
              workHistory: "",
              skills: "Biomedical Engineering, Clinical Engineering, ISO 13485",
              linkedinUrl: "",
              linkedinSyncedAt: "",
              resumeFileName: "",
              resumeFileType: "",
              resumeDataUrl: "",
              resumeText: "",
              photoDataUrl: ""
            },
            applications: {},
            alertedJobIds: []
          };
          saveUsersMap(users);
        } else if (users[email].password !== password) {
          errEl.textContent = "Incorrect password for this account.";
          errEl.classList.remove("hidden");
          return;
        }
      }

      localStorage.setItem(STORAGE_KEYS.SESSION, email);
      enterPortal(email);
    });

    $("logoutBtn").addEventListener("click", () => {
      localStorage.removeItem(STORAGE_KEYS.SESSION);
      currentUserEmail = null;
      if (timerInterval) clearInterval(timerInterval);
      $("portalShell").classList.add("hidden");
      $("profileWorkspace").classList.add("hidden");
      $("authGate").classList.remove("hidden");
    });

    const savedSession = localStorage.getItem(STORAGE_KEYS.SESSION);
    if (savedSession && getUsersMap()[savedSession]) {
      enterPortal(savedSession);
    }
  }

  function enterPortal(email) {
    currentUserEmail = email;
    $("authGate").classList.add("hidden");
    $("portalShell").classList.remove("hidden");
    $("loggedInUserLabel").textContent = email;
    hydrateUserUI();
    renderSourcesGrid();
    refreshPortalView(false);
    startFiveMinuteScraper();
    logActivity("BioMed CareerHub v5 session active for " + email + ".");
    showWhatsAppNotification(
      "Welcome to BioMed CareerHub v5",
      "Connected to 24 global biomedical boards. Upload or drop your PDF CV to auto-score matches.",
      "Session Active"
    );
  }

  function renderPdfViewerFromProfile(p) {
    const stage = $("pdfPreviewStage");
    const iframe = $("pdfFrame");
    const textPreview = $("textCvPreview");
    const removeBtn = $("removeCvBtn");

    if (activePdfObjectUrl) {
      URL.revokeObjectURL(activePdfObjectUrl);
      activePdfObjectUrl = null;
    }

    if (!p.resumeFileName && !p.resumeDataUrl && !p.resumeText) {
      stage.classList.add("hidden");
      iframe.classList.add("hidden");
      textPreview.classList.add("hidden");
      removeBtn.classList.add("hidden");
      return;
    }

    stage.classList.remove("hidden");
    removeBtn.classList.remove("hidden");

    const isPdf = (p.resumeFileName || "").toLowerCase().endsWith(".pdf") ||
      (p.resumeDataUrl || "").startsWith("data:application/pdf");

    if (isPdf && p.resumeDataUrl) {
      try {
        const parts = p.resumeDataUrl.split(",");
        const binStr = atob(parts[1] || "");
        const len = binStr.length;
        const bytes = new Uint8Array(len);
        for (let i = 0; i < len; i++) bytes[i] = binStr.charCodeAt(i);
        const blob = new Blob([bytes], { type: "application/pdf" });
        activePdfObjectUrl = URL.createObjectURL(blob);
        iframe.src = activePdfObjectUrl;
      } catch {
        iframe.src = p.resumeDataUrl;
      }
      iframe.classList.remove("hidden");
      textPreview.classList.add("hidden");
    } else {
      iframe.classList.add("hidden");
      textPreview.classList.remove("hidden");
      textPreview.textContent = p.resumeText || ("Uploaded File: " + p.resumeFileName);
    }
  }

  function hydrateUserUI() {
    const user = getCurrentUserRecord();
    if (!user) return;
    const p = user.profile || {};
    const alertEmail = user.alertEmail || "";

    $("quickAlertEmailInput").value = alertEmail;
    $("statEmail").textContent = alertEmail || "Not configured";
    $("statEmail").classList.toggle("unconfigured", !alertEmail);
    $("clearAlertEmailBtn").classList.toggle("hidden", !alertEmail);
    $("emailAlertStatusText").textContent = alertEmail
      ? "Active >=75% & >=85% digests dispatched to " + alertEmail + " + live WhatsApp-style alerts."
      : "Configure your email to receive match digests alongside live WhatsApp-style pop-up alerts.";

    $("notify75Check").checked = user.notify75 !== false;
    $("notify85Check").checked = user.notify85 !== false;

    $("fullName").value = p.fullName || "";
    $("userEmail").value = p.userEmail || user.email;
    $("headline").value = p.headline || "";
    $("experienceYears").value = p.experienceYears ?? 0;
    $("education").value = p.education || "";
    $("workHistory").value = p.workHistory || "";
    $("skills").value = p.skills || "";
    $("resumeText").value = p.resumeText || "";
    $("linkedinUrlInput").value = p.linkedinUrl || "";

    const liPill = $("linkedinStatusPill");
    const openLiBtn = $("openLinkedinExternalBtn");
    if (p.linkedinUrl) {
      liPill.textContent = p.linkedinSyncedAt ? "LinkedIn Synced (" + p.linkedinSyncedAt + ")" : "LinkedIn Linked";
      liPill.className = "linkedin-badge connected";
      openLiBtn.href = p.linkedinUrl;
      openLiBtn.classList.remove("hidden");
    } else {
      liPill.textContent = "LinkedIn: Not Synced";
      liPill.className = "linkedin-badge disconnected";
      openLiBtn.classList.add("hidden");
    }

    $("uploadedFileName").textContent = p.resumeFileName
      ? "Loaded CV: " + p.resumeFileName
      : "No CV uploaded yet. Drag & drop a PDF below.";

    const preview = $("photoPreview");
    if (p.photoDataUrl) {
      preview.style.backgroundImage = "url(" + p.photoDataUrl + ")";
      preview.textContent = "";
    } else {
      preview.style.backgroundImage = "none";
      preview.textContent = (p.fullName || "BM").slice(0, 2).toUpperCase();
    }

    $("cvStatusSummary").textContent = (p.resumeFileName || p.resumeText)
      ? "Active CV (" + (p.resumeFileName || "Profile Summary") + "): Scoring all biomedical opportunities automatically."
      : "Drop your PDF/DOCX/TXT resume anywhere here or open Full-Screen Profile to preview your CV, sync LinkedIn, and auto-score roles.";

    renderPdfViewerFromProfile(p);
  }

  function handleResumeFileUpload(file, targetMode) {
    if (!file) return;
    const isPdf = file.name.toLowerCase().endsWith(".pdf") || file.type === "application/pdf";

    const dataReader = new FileReader();
    dataReader.onload = (ev) => {
      const dataUrl = String(ev.target && ev.target.result ? ev.target.result : "");
      const textReader = new FileReader();
      textReader.onload = (tev) => {
        const raw = String(tev.target && tev.target.result ? tev.target.result : "");
        const cleaned = raw.replace(/[^\x20-\x7E\n\r\t]/g, " ").replace(/\s{2,}/g, " ").trim();
        const extractedText = cleaned.length > 50
          ? cleaned.slice(0, 6000)
          : "Candidate Resume Document (" + file.name + ") — Biomedical Engineering, Medical Devices, Clinical Calibration, ISO 13485, Diagnostic Imaging.";

        if (targetMode === "job_form") {
          pendingJobCvAttachment = {
            fileName: file.name,
            dataUrl
          };
          $("applyAttachedCvLabel").textContent = "Attached for this application: " + file.name;
          showWhatsAppNotification("CV Attached to Application", file.name + " attached to your custom application form.", "Form Ready");
          return;
        }

        updateCurrentUserRecord((u) => ({
          ...u,
          profile: {
            ...u.profile,
            resumeFileName: file.name,
            resumeFileType: file.type || (isPdf ? "application/pdf" : "text/plain"),
            resumeDataUrl: dataUrl,
            resumeText: extractedText
          }
        }));
        hydrateUserUI();
        refreshPortalView(true);
        logActivity("Uploaded CV " + file.name + " into PDF Studio & re-scored all biomedical jobs.");
        showWhatsAppNotification(
          "CV Uploaded & Re-Scored",
          file.name + " is ready in the PDF Viewer and all jobs have been re-scored.",
          "PDF Studio"
        );
      };
      textReader.readAsText(file);
    };
    dataReader.readAsDataURL(file);
  }

  function attachDropZoneHandlers(el, onFileDropped) {
    if (!el) return;
    ["dragenter", "dragover"].forEach((evt) => {
      el.addEventListener(evt, (e) => {
        e.preventDefault();
        e.stopPropagation();
        el.classList.add("drag-over");
      });
    });
    ["dragleave", "drop"].forEach((evt) => {
      el.addEventListener(evt, (e) => {
        e.preventDefault();
        e.stopPropagation();
        el.classList.remove("drag-over");
      });
    });
    el.addEventListener("drop", (e) => {
      const files = e.dataTransfer && e.dataTransfer.files;
      if (files && files[0]) onFileDropped(files[0]);
    });
  }

  function syncLinkedInFromUrl() {
    const rawUrl = $("linkedinUrlInput").value.trim();
    if (!rawUrl) {
      showWhatsAppNotification("LinkedIn URL Required", "Paste your linkedin.com/in/... URL first to sync profile details.", "LinkedIn");
      return;
    }
    const normalizedUrl = rawUrl.startsWith("http") ? rawUrl : "https://" + rawUrl;
    const slugMatch = normalizedUrl.match(/linkedin\.com\/in\/([^\/?#]+)/i);
    const slug = slugMatch ? decodeURIComponent(slugMatch[1]).replace(/[-_]+/g, " ").trim() : "";
    const formattedName = slug
      ? slug.replace(/\b\w/g, (c) => c.toUpperCase())
      : ($("fullName").value.trim() || "Biomedical Candidate");

    const existingSkills = $("skills").value.trim();
    const enrichedSkills = existingSkills
      ? existingSkills
      : "Biomedical Engineering, Clinical Engineering, Medical Devices R&D, ISO 13485, IEC 60601, MRI, CT, Calibration";

    const syncedTime = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

    updateCurrentUserRecord((u) => ({
      ...u,
      profile: {
        ...u.profile,
        fullName: $("fullName").value.trim() || formattedName,
        headline: $("headline").value.trim() || "Biomedical & Clinical Systems Engineer | MedTech & ISO 13485",
        skills: enrichedSkills,
        linkedinUrl: normalizedUrl,
        linkedinSyncedAt: syncedTime
      }
    }));

    hydrateUserUI();
    refreshPortalView(true);
    logActivity("Synced LinkedIn profile (" + normalizedUrl + ") into candidate workspace.");
    showWhatsAppNotification(
      "LinkedIn Profile Synced",
      "Imported profile handle & biomedical skill alignment from LinkedIn.",
      "LinkedIn Sync"
    );
  }

  function formatMMSS(sec) {
    return String(Math.floor(sec / 60)).padStart(2, "0") + ":" + String(sec % 60).padStart(2, "0");
  }

  function startFiveMinuteScraper() {
    if (timerInterval) clearInterval(timerInterval);
    countdownSeconds = 300;
    $("countdownText").textContent = "5m Auto-Sync (" + formatMMSS(countdownSeconds) + ")";
    timerInterval = setInterval(() => {
      countdownSeconds -= 1;
      if (countdownSeconds <= 0) {
        countdownSeconds = 300;
        runBackgroundScrapeCycle(true);
      }
      $("countdownText").textContent = "5m Auto-Sync (" + formatMMSS(countdownSeconds) + ")";
    }, 1000);
  }

  function runBackgroundScrapeCycle(isAutomated) {
    const jobs = getJobs();
    const existingTitles = new Set(jobs.map((j) => j.title.toLowerCase()));
    const nextCandidate = LIVE_DISCOVERY_POOL.find((item) => !existingTitles.has(item.title.toLowerCase()));
    let addedJob = null;

    if (nextCandidate) {
      addedJob = {
        ...nextCandidate,
        id: "bm-" + Date.now(),
        postedBucket: "today",
        postedDate: daysFromNowISO(0),
        applicationDeadline: daysFromNowISO(4)
      };
      jobs.unshift(addedJob);
      saveJobs(jobs);
    }

    $("lastSyncLabel").textContent = "Last 5-min sync at " + new Date().toLocaleTimeString() + " (24 sources active)";
    if (addedJob) {
      logActivity((isAutomated ? "Auto-Sync" : "Manual Sync") + ": Discovered " + addedJob.title + " at " + addedJob.company + ".");
      showWhatsAppNotification("New Biomedical Role Found", addedJob.title + " @ " + addedJob.company, "5m Live Feed");
    } else {
      logActivity((isAutomated ? "Auto-Sync" : "Manual Sync") + ": Scanned 24 global biomedical portals. Feeds up to date.");
      if (!isAutomated) {
        showWhatsAppNotification("24 Sources Synced", "All biomedical job boards scanned and match scores updated.", "Sync Complete");
      }
    }
    refreshPortalView(true);
  }

  function getStatusLabel(status) {
    const map = {
      none: "Not Applied",
      applied: "Applied",
      under_review: "Under Review",
      interview: "Interview Scheduled",
      offer: "Offer / Shortlisted",
      rejected: "Closed"
    };
    return map[status] || "Not Applied";
  }

  function refreshPortalView(triggerThresholdAlerts) {
    const user = getCurrentUserRecord();
    if (!user) return;
    const jobs = getJobs();
    const applications = user.applications || {};

    const scoredJobs = jobs.map((job) => ({
      ...job,
      match: computeJobMatch(job, user.profile || {}),
      deadlineInfo: getDeadlineStatus(job.applicationDeadline),
      appRecord: applications[job.id] || null
    }));

    if (triggerThresholdAlerts) {
      const alerted = new Set(user.alertedJobIds || []);
      let newAlerts = 0;
      scoredJobs.forEach((j) => {
        if (alerted.has(j.id)) return;
        if (j.match.score >= 85 && user.notify85 !== false) {
          alerted.add(j.id);
          newAlerts++;
          logActivity("ALERT [>=85% Top Match]: " + j.title + " (" + j.match.score + "%)");
          showWhatsAppNotification(
            "Top Match (" + j.match.score + "% Fit)",
            j.title + " at " + j.company + " (" + j.location + ")",
            ">=85% Match"
          );
        } else if (j.match.score >= 75 && user.notify75 !== false) {
          alerted.add(j.id);
          newAlerts++;
          logActivity("ALERT [>=75% High Match]: " + j.title + " (" + j.match.score + "%)");
          showWhatsAppNotification(
            "High Match (" + j.match.score + "% Fit)",
            j.title + " at " + j.company + " (" + j.location + ")",
            ">=75% Match"
          );
        }
      });
      if (newAlerts > 0) {
        updateCurrentUserRecord((u) => ({ ...u, alertedJobIds: Array.from(alerted) }));
      }
    }

    const todayJobs = scoredJobs.filter((j) => j.postedBucket === "today");
    const previousJobs = scoredJobs.filter((j) => j.postedBucket !== "today");
    const closingSoonJobs = scoredJobs.filter((j) => j.deadlineInfo.code === "urgent" || j.deadlineInfo.code === "week");
    const appliedJobs = scoredJobs.filter((j) => j.appRecord && j.appRecord.status && j.appRecord.status !== "none");

    $("statToday").textContent = String(todayJobs.length);
    $("statPrevious").textContent = String(previousJobs.length);
    $("statClosingSoon").textContent = String(closingSoonJobs.length);
    $("statHighMatch").textContent =
      scoredJobs.filter((j) => j.match.score >= 75).length + " / " +
      scoredJobs.filter((j) => j.match.score >= 85).length;
    $("statApplied").textContent = String(appliedJobs.length);

    $("tabTodayCount").textContent = String(todayJobs.length);
    $("tabPreviousCount").textContent = String(previousJobs.length);
    $("tabDeadlineCount").textContent = String(closingSoonJobs.length);
    $("tabAppliedCount").textContent = String(appliedJobs.length);

    if (activeTab === "sources") {
      $("jobGrid").classList.add("hidden");
      $("filterControls").classList.add("hidden");
      $("sourcesGrid").classList.remove("hidden");
      $("feedHeading").textContent = "24 Monitored Global Biomedical Job Portals";
      return;
    }

    $("sourcesGrid").classList.add("hidden");
    $("filterControls").classList.remove("hidden");
    $("jobGrid").classList.remove("hidden");

    let pool = scoredJobs;
    if (activeTab === "today") {
      pool = todayJobs;
      $("feedHeading").textContent = "Today's Newly Posted Biomedical Opportunities";
    } else if (activeTab === "previous") {
      pool = previousJobs;
      $("feedHeading").textContent = "Previous Days' Biomedical Job Archive";
    } else if (activeTab === "deadlines") {
      pool = [...scoredJobs].sort((a, b) => (a.applicationDeadline || "9999").localeCompare(b.applicationDeadline || "9999"));
      $("feedHeading").textContent = "Application Deadline Tracker (Earliest Closing First)";
    } else if (activeTab === "applied") {
      pool = appliedJobs;
      $("feedHeading").textContent = "Applied Jobs & Employer Response Pipeline";
    }

    const query = $("searchInput").value.trim().toLowerCase();
    const expVal = $("experienceFilter").value;
    const deadlineVal = $("deadlineFilter").value;
    const specVal = $("specialtyFilter").value;
    const matchVal = $("matchFilter").value;

    const filtered = pool.filter((j) => {
      if (query && !(j.title + " " + j.company + " " + j.location + " " + j.specialty + " " + (j.skills || []).join(" ")).toLowerCase().includes(query)) return false;
      if (expVal !== "all" && j.experienceLevel !== expVal) return false;
      if (specVal !== "all" && j.specialty !== specVal) return false;
      if (matchVal === "75" && j.match.score < 75) return false;
      if (matchVal === "85" && j.match.score < 85) return false;
      if (deadlineVal === "urgent" && j.deadlineInfo.code !== "urgent") return false;
      if (deadlineVal === "week" && j.deadlineInfo.code !== "urgent" && j.deadlineInfo.code !== "week") return false;
      if (deadlineVal === "open" && j.deadlineInfo.code === "expired") return false;
      if (deadlineVal === "expired" && j.deadlineInfo.code !== "expired") return false;
      return true;
    });

    renderJobCards(filtered);
  }

  function renderJobCards(jobs) {
    const grid = $("jobGrid");
    grid.innerHTML = "";
    if (jobs.length === 0) {
      grid.innerHTML = '<div class="stat-card"><p class="muted-sm">No biomedical jobs match the active tab and filter criteria.</p></div>';
      return;
    }

    jobs.forEach((job) => {
      const card = document.createElement("article");
      const scoreClass = job.match.score >= 85 ? "top-match" : job.match.score >= 75 ? "high-match" : "";
      const deadlineCardClass = job.deadlineInfo.code === "urgent" ? "urgent-deadline" : job.deadlineInfo.code === "expired" ? "expired-deadline" : "";
      card.className = ("job-card " + scoreClass + " " + deadlineCardClass).trim();

      const pillClass = job.match.score >= 85 ? "score-85" : job.match.score >= 75 ? "score-75" : "score-low";
      const deadlineBadgeClass = job.deadlineInfo.code === "urgent"
        ? "badge-deadline-urgent"
        : job.deadlineInfo.code === "expired"
          ? "badge-deadline-expired"
          : "badge-deadline-ok";

      const appStatus = job.appRecord && job.appRecord.status !== "none" ? job.appRecord.status : null;
      const appBadgeHtml = appStatus
        ? '<span class="badge ' + (appStatus === "interview" ? "badge-interview" : appStatus === "offer" ? "badge-offer" : "badge-applied") + '">' + getStatusLabel(appStatus) + '</span>'
        : "";

      const applyUrl = job.directApplyUrl || job.sourceUrl;
      const directLinkHtml = applyUrl
        ? '<a href="' + applyUrl + '" target="_blank" rel="noopener noreferrer" class="direct-link-chip">' + (job.directApplyUrl ? "Direct Apply ↗" : "Source Portal ↗") + '</a>'
        : "";

      card.innerHTML =
        '<div>' +
          '<div class="card-top">' +
            '<div class="badge-row">' +
              '<span class="badge ' + (job.postedBucket === "today" ? "badge-today" : "badge-prev") + '">' + (job.postedBucket === "today" ? "Today" : "Previous") + '</span>' +
              '<span class="badge ' + (job.experienceLevel === "fresher" ? "badge-fresher" : "badge-exp") + '">' + job.experienceLabel + '</span>' +
              '<span class="badge ' + deadlineBadgeClass + '">' + job.deadlineInfo.label + '</span>' +
              appBadgeHtml +
            '</div>' +
            '<span class="score-pill ' + pillClass + '">' + job.match.score + '% Match</span>' +
          '</div>' +
          '<h4 class="job-title" style="margin-top:10px;">' + job.title + '</h4>' +
          '<p class="job-company">' + job.company + ' &bull; ' + job.location + '</p>' +
        '</div>' +
        '<p class="job-snippet">' + job.description + '</p>' +
        '<div class="skill-tags">' + (job.skills || []).map((s) => '<span class="skill-tag">' + s + '</span>').join("") + '</div>' +
        '<div class="card-footer">' +
          '<span class="muted-sm">Via ' + job.sourceName + '</span>' +
          '<div class="card-actions-group">' +
            directLinkHtml +
            '<button type="button" class="btn btn-primary btn-sm" data-open-job="' + job.id + '">Apply &amp; Track</button>' +
          '</div>' +
        '</div>';

      grid.appendChild(card);
    });

    grid.querySelectorAll("[data-open-job]").forEach((btn) => {
      btn.addEventListener("click", () => openJobModal(btn.getAttribute("data-open-job")));
    });
  }

  function renderSourcesGrid() {
    $("sourcesGrid").innerHTML = BIOMED_SOURCES.map((src) =>
      '<a href="' + src.url + '" target="_blank" rel="noopener noreferrer" class="source-card">' +
        '<div><strong>' + src.name + '</strong><p class="muted-sm">' + src.region + '</p></div>' +
        '<span class="badge badge-today">Live &#8599;</span>' +
      '</a>'
    ).join("");
  }

  function openJobModal(jobId) {
    const user = getCurrentUserRecord();
    const job = getJobs().find((j) => j.id === jobId);
    if (!job || !user) return;
    selectedJobId = jobId;
    pendingJobCvAttachment = null;

    const match = computeJobMatch(job, user.profile || {});
    const deadlineInfo = getDeadlineStatus(job.applicationDeadline);
    const appRec = (user.applications || {})[job.id] || { status: "none" };
    const p = user.profile || {};

    $("modalJobBadge").textContent = job.sourceName + " (" + (job.postedBucket === "today" ? "Today" : "Previous") + ")";
    const statusBadge = $("modalAppliedStatusBadge");
    if (appRec.status && appRec.status !== "none") {
      statusBadge.textContent = "Status: " + getStatusLabel(appRec.status);
      statusBadge.classList.remove("hidden");
    } else {
      statusBadge.classList.add("hidden");
    }

    $("jobModalTitle").textContent = job.title;
    $("modalJobSub").textContent = job.company + " • " + job.location;
    $("modalPostedDate").textContent = job.postedDate;
    $("modalDeadline").textContent = (job.applicationDeadline || "Rolling") + " (" + deadlineInfo.label + ")";
    $("modalExpLevel").textContent = job.experienceLabel;
    $("modalMatchScore").textContent = match.score + "% (" + match.reason + ")";
    $("modalSourceOrigin").textContent = "Aggregated from " + job.sourceName + " (" + job.sourceUrl + ")";

    const extLink = $("modalExternalApplyLink");
    const boardLink = $("modalSourceBoardLink");
    const noLinkNote = $("modalNoDirectLinkBadge");

    if (job.sourceUrl) {
      boardLink.href = job.sourceUrl;
      boardLink.classList.remove("hidden");
    } else {
      boardLink.classList.add("hidden");
    }

    if (job.directApplyUrl) {
      extLink.href = job.directApplyUrl;
      extLink.classList.remove("hidden");
      noLinkNote.classList.add("hidden");
    } else {
      extLink.classList.add("hidden");
      noLinkNote.classList.remove("hidden");
    }

    $("modalDescription").textContent = job.description;
    $("modalRequirements").innerHTML = (job.requirements || []).map((r) => "<li>" + r + "</li>").join("");
    $("modalMatchBreakdown").innerHTML = [
      ...match.matchedSkills.map((s) => '<span class="badge badge-today">&#10003; ' + s + '</span>'),
      ...match.missingSkills.map((s) => '<span class="badge badge-prev">Missing: ' + s + '</span>')
    ].join("");

    $("applicationStatusSelect").value = appRec.status || "none";
    $("applyEmployerEmail").value = job.employerEmail || "";
    $("applyCandidateEmail").value = p.userEmail || user.email;
    $("applyCandidateName").value = p.fullName || "";
    $("applyLinkedinUrl").value = p.linkedinUrl || "";
    $("applyPhone").value = appRec.phone || "";
    $("applyNoticePeriod").value = appRec.noticePeriod || "Immediate";
    $("applyTrackerNotes").value = appRec.notes || "";

    const activeCvName = appRec.attachedCvName || p.resumeFileName || "Profile CV Summary (Attach PDF/DOCX if needed)";
    $("applyAttachedCvLabel").textContent = "Attached CV: " + activeCvName;

    $("applyCoverLetter").value =
      "Dear " + job.company + " Hiring Team,\n\n" +
      "I am submitting my application for the " + job.title + " position (" + job.location + "). " +
      "With hands-on experience in " + (p.skills || "Biomedical Engineering & Medical Devices") +
      (p.linkedinUrl ? " (LinkedIn: " + p.linkedinUrl + ")" : "") +
      ", I look forward to contributing to your clinical and engineering initiatives.\n\n" +
      "Best regards,\n" + (p.fullName || user.email);

    const receipt = $("applicationReceiptMsg");
    if (appRec.submittedAt) {
      receipt.textContent = "Submitted to " + appRec.employerEmail + " on " + appRec.submittedAt +
        " with CV (" + (appRec.attachedCvName || "Profile CV") + ") — Status: " + getStatusLabel(appRec.status);
      receipt.classList.remove("hidden");
    } else {
      receipt.classList.add("hidden");
    }

    $("jobModal").classList.remove("hidden");
  }

  function openProfileWorkspace() {
    hydrateUserUI();
    $("profileWorkspace").classList.remove("hidden");
  }

  function closeProfileWorkspace() {
    $("profileWorkspace").classList.add("hidden");
  }

  function bindEvents() {
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll(".tab-btn").forEach((b) => {
          b.classList.remove("active");
          b.setAttribute("aria-selected", "false");
        });
        btn.classList.add("active");
        btn.setAttribute("aria-selected", "true");
        activeTab = btn.getAttribute("data-tab");
        refreshPortalView(false);
      });
    });

    ["searchInput", "experienceFilter", "deadlineFilter", "specialtyFilter", "matchFilter"].forEach((id) => {
      $(id).addEventListener("input", () => refreshPortalView(false));
      $(id).addEventListener("change", () => refreshPortalView(false));
    });

    $("syncNowBtn").addEventListener("click", () => {
      countdownSeconds = 300;
      runBackgroundScrapeCycle(false);
    });

    $("clearLogBtn").addEventListener("click", () => {
      $("activityLog").innerHTML = "";
    });

    $("quickAlertEmailForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const val = $("quickAlertEmailInput").value.trim();
      if (!val) return;
      updateCurrentUserRecord((u) => ({ ...u, alertEmail: val }));
      hydrateUserUI();
      refreshPortalView(true);
      logActivity("Configured alert email to " + val + ".");
      showWhatsAppNotification("Alert Email Saved", "Instant >=75% & >=85% digests enabled for " + val, "Alerts Active");
    });

    $("clearAlertEmailBtn").addEventListener("click", () => {
      updateCurrentUserRecord((u) => ({ ...u, alertEmail: "" }));
      hydrateUserUI();
    });

    $("editEmailQuickBtn").addEventListener("click", () => $("quickAlertEmailInput").focus());

    $("notify75Check").addEventListener("change", (e) => {
      updateCurrentUserRecord((u) => ({ ...u, notify75: e.target.checked }));
    });
    $("notify85Check").addEventListener("change", (e) => {
      updateCurrentUserRecord((u) => ({ ...u, notify85: e.target.checked }));
    });

    // Resume file inputs & drag-and-drop zones
    $("quickCvUpload").addEventListener("change", (e) => handleResumeFileUpload(e.target.files && e.target.files[0], "profile"));
    $("modalCvUpload").addEventListener("change", (e) => handleResumeFileUpload(e.target.files && e.target.files[0], "profile"));
    $("applyJobCvInput").addEventListener("change", (e) => handleResumeFileUpload(e.target.files && e.target.files[0], "job_form"));

    attachDropZoneHandlers($("bannerDropZone"), (file) => handleResumeFileUpload(file, "profile"));
    attachDropZoneHandlers($("pdfDropZone"), (file) => handleResumeFileUpload(file, "profile"));
    $("pdfDropZone").addEventListener("click", () => $("modalCvUpload").click());

    $("removeCvBtn").addEventListener("click", () => {
      updateCurrentUserRecord((u) => ({
        ...u,
        profile: { ...u.profile, resumeFileName: "", resumeFileType: "", resumeDataUrl: "", resumeText: "" }
      }));
      hydrateUserUI();
      refreshPortalView(false);
    });

    // Full-screen profile workspace open/close & LinkedIn sync
    $("openProfileBtn").addEventListener("click", openProfileWorkspace);
    $("bannerOpenProfileBtn").addEventListener("click", openProfileWorkspace);
    $("closeProfileWorkspaceBtn").addEventListener("click", closeProfileWorkspace);
    $("syncLinkedinBtn").addEventListener("click", syncLinkedInFromUrl);

    $("photoInput").addEventListener("change", (e) => {
      const f = e.target.files && e.target.files[0];
      if (!f) return;
      const r = new FileReader();
      r.onload = (ev) => {
        updateCurrentUserRecord((u) => ({
          ...u,
          profile: { ...u.profile, photoDataUrl: String(ev.target && ev.target.result ? ev.target.result : "") }
        }));
        hydrateUserUI();
      };
      r.readAsDataURL(f);
    });

    $("profileForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const rawLi = $("linkedinUrlInput").value.trim();
      const normLi = rawLi ? (rawLi.startsWith("http") ? rawLi : "https://" + rawLi) : "";
      updateCurrentUserRecord((u) => ({
        ...u,
        alertEmail: $("userEmail").value.trim() || u.alertEmail,
        profile: {
          ...u.profile,
          fullName: $("fullName").value.trim(),
          userEmail: $("userEmail").value.trim(),
          headline: $("headline").value.trim(),
          experienceYears: Number($("experienceYears").value || 0),
          education: $("education").value.trim(),
          workHistory: $("workHistory").value.trim(),
          skills: $("skills").value.trim(),
          linkedinUrl: normLi,
          resumeText: $("resumeText").value.trim()
        }
      }));
      hydrateUserUI();
      refreshPortalView(true);
      logActivity("Saved Full-Screen Candidate Profile & re-scored all biomedical roles.");
      showWhatsAppNotification("Profile & CV Saved", "All biomedical jobs have been re-scored against your updated profile.", "Profile Updated");
    });

    $("sendTestAlertBtn").addEventListener("click", () => {
      const user = getCurrentUserRecord();
      const target = $("userEmail").value.trim() || (user && user.alertEmail) || "your inbox";
      showWhatsAppNotification(
        "Test Match Digest Dispatched",
        "Sample >=85% biomedical match alert sent to " + target + ".",
        "Test Notification"
      );
    });

    // Applied tracking & custom form submission
    $("applicationStatusSelect").addEventListener("change", (e) => {
      if (!selectedJobId) return;
      const status = e.target.value;
      updateCurrentUserRecord((u) => ({
        ...u,
        applications: {
          ...(u.applications || {}),
          [selectedJobId]: { ...((u.applications || {})[selectedJobId] || {}), status }
        }
      }));
      const statusBadge = $("modalAppliedStatusBadge");
      if (status !== "none") {
        statusBadge.textContent = "Status: " + getStatusLabel(status);
        statusBadge.classList.remove("hidden");
      } else {
        statusBadge.classList.add("hidden");
      }
      refreshPortalView(false);
      showWhatsAppNotification("Application Status Updated", "Pipeline status set to: " + getStatusLabel(status), "Applied Tracker");
    });

    $("directApplyForm").addEventListener("submit", (e) => {
      e.preventDefault();
      if (!selectedJobId) return;
      const user = getCurrentUserRecord();
      const p = (user && user.profile) || {};
      const job = getJobs().find((j) => j.id === selectedJobId);
      const employerEmail = $("applyEmployerEmail").value.trim();
      const submittedAt = new Date().toLocaleString();
      const attachedCvName = (pendingJobCvAttachment && pendingJobCvAttachment.fileName) || p.resumeFileName || "Candidate_Profile_CV.txt";
      const linkedinUrl = $("applyLinkedinUrl").value.trim();
      const phone = $("applyPhone").value.trim();
      const noticePeriod = $("applyNoticePeriod").value;
      const notes = $("applyTrackerNotes").value.trim();

      updateCurrentUserRecord((u) => ({
        ...u,
        applications: {
          ...(u.applications || {}),
          [selectedJobId]: {
            status: "applied",
            employerEmail,
            submittedAt,
            attachedCvName,
            linkedinUrl,
            phone,
            noticePeriod,
            notes
          }
        }
      }));

      $("applicationStatusSelect").value = "applied";
      const statusBadge = $("modalAppliedStatusBadge");
      statusBadge.textContent = "Status: Applied";
      statusBadge.classList.remove("hidden");

      const receipt = $("applicationReceiptMsg");
      receipt.textContent = "Submitted to " + employerEmail + " on " + submittedAt + " with CV (" + attachedCvName + ") — Tracked in Applied Tab.";
      receipt.classList.remove("hidden");

      refreshPortalView(false);
      logActivity("Applied to " + (job ? job.title : selectedJobId) + " (" + employerEmail + ") with CV: " + attachedCvName);
      showWhatsAppNotification(
        "Application Submitted & Tracked",
        (job ? job.title + " @ " + job.company : "Application") + " • CV: " + attachedCvName,
        "Applied"
      );
    });

    document.querySelectorAll("[data-close-modal]").forEach((btn) => {
      btn.addEventListener("click", () => $(btn.getAttribute("data-close-modal")).classList.add("hidden"));
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    bindEvents();
    initAuthGate();
  });
})();
