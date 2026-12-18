function tokenize(text) {
  if (!text) return [];
  return text.toLowerCase().replace(/[^a-z0-9+#.\s-]/g, " ").split(/\s+/).filter(function(w) { return w.length > 2; });
}
function computeJobMatch(job, profile) {
  const resumeCorpus = [profile.headline || "", profile.education || "", profile.workHistory || "", profile.skills || "", profile.resumeText || ""].join(" ").trim();
  if (!resumeCorpus) {
    return { score: 0, tier: "none", matchedSkills: [], missingSkills: job.skills || [], reason: "Upload your resume or fill in skills in Profile to compute match %." };
  }
  const corpusLower = resumeCorpus.toLowerCase();
  const corpusTokens = new Set(tokenize(resumeCorpus));
  const jobSkills = job.skills || [];
  const matchedSkills = [];
  const missingSkills = [];
  jobSkills.forEach(function(skill) {
    const sLower = skill.toLowerCase();
    const sTokens = tokenize(skill);
    const exactHit = corpusLower.includes(sLower);
    const partialHit = sTokens.length > 0 && sTokens.every(function(t) { return corpusTokens.has(t); });
    if (exactHit || partialHit) matchedSkills.push(skill); else missingSkills.push(skill);
  });
  const skillRatio = jobSkills.length > 0 ? matchedSkills.length / jobSkills.length : 0.5;
  const skillPoints = skillRatio * 60;
  const jobDescTokens = Array.from(new Set(tokenize(job.title + " " + job.specialty + " " + job.description)));
  let descHits = 0;
  jobDescTokens.forEach(function(tok) { if (corpusTokens.has(tok)) descHits += 1; });
  const descRatio = jobDescTokens.length > 0 ? Math.min(1, descHits / Math.min(18, jobDescTokens.length)) : 0.5;
  const descPoints = descRatio * 25;
  const userYears = Number(profile.experienceYears || 0);
  let expPoints = 10;
  if (job.experienceLevel === "fresher") expPoints = userYears <= 2 ? 15 : 11;
  else expPoints = userYears >= 2 ? 15 : 6;
  const rawScore = Math.round(Math.min(99, Math.max(12, skillPoints + descPoints + expPoints)));
  let tier = "low";
  if (rawScore >= 85) tier = "top85";
  else if (rawScore >= 75) tier = "high75";
  return { score: rawScore, tier: tier, matchedSkills: matchedSkills, missingSkills: missingSkills, reason: "Matched " + matchedSkills.length + "/" + jobSkills.length + " core skills + " + job.experienceLabel + " alignment." };
}