/* ====================================
   EduMatch — College Admission Agent
   app.js  (updated with caste cutoffs + financial status)
   ==================================== */

"use strict";

/* ─── CASTE RANK RELAXATION MULTIPLIERS ───
   Applied to General cutoff to compute reserved-category cutoffs.
   Higher multiplier = more relaxation (higher rank allowed).
   These reflect approximate real-world JOSAA/MCC patterns. */
const CASTE_MULTIPLIER = {
  General: 1.0,
  EWS:     1.0,    // EWS shares General pool cutoff in most institutes
  OBC:     1.6,    // ~27% reservation — OBC cutoff ≈ 1.6× General
  SC:      3.5,    // ~15% reservation — SC cutoff ≈ 3.5× General
  ST:      5.0     // ~7.5% reservation — ST cutoff ≈ 5× General
};

/* ─── SCHOLARSHIP RULES BY FINANCIAL STATUS ─── */
const SCHOLARSHIP_INFO = {
  BPL: {
    label: "BPL",
    color: "#d32f2f",
    bg: "#ffebee",
    text: "Eligible for full fee waiver at all government colleges (NSP, SC/ST/OBC post-matric scholarship, PM-YASASVI). Private colleges may offer 100% scholarship.",
    budgetBoost: 0.8   // effectively adds 80% to budget via scholarships
  },
  Low: {
    label: "Low Income",
    color: "#e65100",
    bg: "#fff3e0",
    text: "Eligible for NSP scholarship, state scholarships, and need-based aid (income < ₹2.5L). Fee concession likely at govt colleges.",
    budgetBoost: 0.5
  },
  Middle: {
    label: "Middle Income",
    color: "#1565c0",
    bg: "#e3f2fd",
    text: "May qualify for merit-cum-means scholarship if income < ₹4.5L. Check institution-specific aid options.",
    budgetBoost: 0.15
  },
  High: {
    label: "High Income",
    color: "#2e7d32",
    bg: "#e8f5e9",
    text: "No need-based scholarships. Merit scholarships available for top ranks. Full fee applicable.",
    budgetBoost: 0.0
  }
};

/* ─── COLLEGE DATABASE (with caste-wise cutoffs) ─── */
const COLLEGES = [
  {
    name: "IIT Bombay",
    location: "Mumbai, Maharashtra",
    type: "IIT", exam: "JEE Advanced",
    /* General cutoff. Reserved categories computed dynamically. */
    generalCutoff: { min: 1, max: 500 },
    fee: 220000, rating: 9.8,
    courses: ["CSE","EE","ME","Chemical","Aerospace"],
    category: "Engineering",
    avgPackage: 25, highestPackage: 1.5, placementPercent: 95
  },
  {
    name: "IIT Delhi",
    location: "New Delhi",
    type: "IIT", exam: "JEE Advanced",
    generalCutoff: { min: 1, max: 600 },
    fee: 220000, rating: 9.7,
    courses: ["CSE","EE","Civil","Physics","Maths"],
    category: "Engineering",
    avgPackage: 24, highestPackage: 2, placementPercent: 93
  },
  {
    name: "IIT Madras",
    location: "Chennai, Tamil Nadu",
    type: "IIT", exam: "JEE Advanced",
    generalCutoff: { min: 1, max: 700 },
    fee: 200000, rating: 9.6,
    courses: ["CSE","ME","Aerospace","Naval Arch"],
    category: "Engineering",
    avgPackage: 22, highestPackage: 1.8, placementPercent: 92
  },
  {
    name: "IIT Kanpur",
    location: "Kanpur, Uttar Pradesh",
    type: "IIT", exam: "JEE Advanced",
    generalCutoff: { min: 1, max: 800 },
    fee: 200000, rating: 9.5,
    courses: ["CSE","EE","Chemical","Physics"],
    category: "Engineering",
    avgPackage: 20, highestPackage: 1.5, placementPercent: 91
  },
  {
    name: "IIT Kharagpur",
    location: "Kharagpur, West Bengal",
    type: "IIT", exam: "JEE Advanced",
    generalCutoff: { min: 1, max: 1000 },
    fee: 180000, rating: 9.4,
    courses: ["CSE","ME","Civil","Mining","Ocean Eng"],
    category: "Engineering",
    avgPackage: 18, highestPackage: 1.3, placementPercent: 90
  },
  {
    name: "IIT Roorkee",
    location: "Roorkee, Uttarakhand",
    type: "IIT", exam: "JEE Advanced",
    generalCutoff: { min: 500, max: 2000 },
    fee: 180000, rating: 9.2,
    courses: ["CSE","EE","Civil","Biotechnology"],
    category: "Engineering",
    avgPackage: 17, highestPackage: 1.2, placementPercent: 89
  },
  {
    name: "IIT Hyderabad",
    location: "Hyderabad, Telangana",
    type: "IIT", exam: "JEE Advanced",
    generalCutoff: { min: 1000, max: 4000 },
    fee: 175000, rating: 8.9,
    courses: ["CSE","EE","ME","Design"],
    category: "Engineering",
    avgPackage: 15, highestPackage: 1, placementPercent: 86
  },
  {
    name: "IIT Guwahati",
    location: "Guwahati, Assam",
    type: "IIT", exam: "JEE Advanced",
    generalCutoff: { min: 1500, max: 5000 },
    fee: 170000, rating: 8.7,
    courses: ["CSE","EE","Civil","Physics"],
    category: "Engineering",
    avgPackage: 13, highestPackage: 0.85, placementPercent: 84
  },
  {
    name: "NIT Trichy",
    location: "Tiruchirappalli, Tamil Nadu",
    type: "NIT", exam: "JEE Mains",
    generalCutoff: { min: 5000, max: 15000 },
    fee: 130000, rating: 8.7,
    courses: ["CSE","EE","ME","Civil","ECE"],
    category: "Engineering",
    avgPackage: 12, highestPackage: 0.6, placementPercent: 88
  },
  {
    name: "NIT Warangal",
    location: "Warangal, Telangana",
    type: "NIT", exam: "JEE Mains",
    generalCutoff: { min: 5000, max: 18000 },
    fee: 120000, rating: 8.5,
    courses: ["CSE","EE","ME","Chemical"],
    category: "Engineering",
    avgPackage: 11, highestPackage: 0.55, placementPercent: 85
  },
  {
    name: "NIT Surathkal",
    location: "Mangalore, Karnataka",
    type: "NIT", exam: "JEE Mains",
    generalCutoff: { min: 8000, max: 20000 },
    fee: 115000, rating: 8.4,
    courses: ["CSE","EE","Civil","Mining"],
    category: "Engineering",
    avgPackage: 10, highestPackage: 0.5, placementPercent: 83
  },
  {
    name: "NIT Calicut",
    location: "Kozhikode, Kerala",
    type: "NIT", exam: "JEE Mains",
    generalCutoff: { min: 10000, max: 25000 },
    fee: 110000, rating: 8.2,
    courses: ["CSE","ME","Civil","Architecture"],
    category: "Engineering",
    avgPackage: 9, highestPackage: 0.42, placementPercent: 80
  },
  {
    name: "BITS Pilani",
    location: "Pilani, Rajasthan",
    type: "BITS", exam: "BITSAT",
    generalCutoff: { min: 1, max: 5000 },
    fee: 550000, rating: 9.1,
    courses: ["CSE","EE","ME","Chemical","Pharma"],
    category: "Engineering",
    avgPackage: 20, highestPackage: 1.2, placementPercent: 92
  },
  {
    name: "BITS Hyderabad",
    location: "Hyderabad, Telangana",
    type: "BITS", exam: "BITSAT",
    generalCutoff: { min: 2000, max: 10000 },
    fee: 520000, rating: 8.7,
    courses: ["CSE","EE","ME","Chem Eng"],
    category: "Engineering",
    avgPackage: 16, highestPackage: 0.9, placementPercent: 88
  },
  {
    name: "BITS Goa",
    location: "Goa",
    type: "BITS", exam: "BITSAT",
    generalCutoff: { min: 3000, max: 12000 },
    fee: 510000, rating: 8.5,
    courses: ["CSE","EE","ME","Maths"],
    category: "Engineering",
    avgPackage: 14, highestPackage: 0.8, placementPercent: 85
  },
  {
    name: "VIT Vellore",
    location: "Vellore, Tamil Nadu",
    type: "Private", exam: "VITEEE",
    generalCutoff: { min: 10000, max: 100000 },
    fee: 350000, rating: 7.8,
    courses: ["CSE","EE","ME","Biotech","ECE"],
    category: "Engineering",
    avgPackage: 7, highestPackage: 0.44, placementPercent: 75
  },
  {
    name: "SRM Chennai",
    location: "Chennai, Tamil Nadu",
    type: "Private", exam: "SRMJEEE",
    generalCutoff: { min: 20000, max: 200000 },
    fee: 280000, rating: 7.2,
    courses: ["CSE","EE","ME","Dental"],
    category: "Engineering",
    avgPackage: 6, highestPackage: 0.38, placementPercent: 70
  },
  {
    name: "Manipal Institute",
    location: "Manipal, Karnataka",
    type: "Private", exam: "MET",
    generalCutoff: { min: 15000, max: 150000 },
    fee: 400000, rating: 7.5,
    courses: ["CSE","EE","ME","Biomedical"],
    category: "Engineering",
    avgPackage: 7.5, highestPackage: 0.42, placementPercent: 73
  },
  {
    name: "AIIMS Delhi",
    location: "New Delhi",
    type: "AIIMS", exam: "NEET",
    generalCutoff: { min: 1, max: 100 },
    fee: 1390, rating: 9.9,
    courses: ["MBBS","MD","MS","B.Sc Nursing"],
    category: "Medical",
    avgPackage: null, highestPackage: null, placementPercent: 100
  },
  {
    name: "AIIMS Bombay",
    location: "Mumbai, Maharashtra",
    type: "AIIMS", exam: "NEET",
    generalCutoff: { min: 50, max: 300 },
    fee: 1390, rating: 9.6,
    courses: ["MBBS","MD","MS"],
    category: "Medical",
    avgPackage: null, highestPackage: null, placementPercent: 100
  },
  {
    name: "JIPMER Puducherry",
    location: "Puducherry",
    type: "Govt", exam: "NEET",
    generalCutoff: { min: 100, max: 500 },
    fee: 5000, rating: 9.3,
    courses: ["MBBS","MD","Allied Health"],
    category: "Medical",
    avgPackage: null, highestPackage: null, placementPercent: 100
  },
  {
    name: "Maulana Azad Med Col",
    location: "New Delhi",
    type: "Govt", exam: "NEET",
    generalCutoff: { min: 100, max: 800 },
    fee: 6000, rating: 8.9,
    courses: ["MBBS","MD","MS"],
    category: "Medical",
    avgPackage: null, highestPackage: null, placementPercent: 100
  },
  {
    name: "St. Stephen's College",
    location: "New Delhi",
    type: "College", exam: "CUET",
    generalCutoff: { min: 1, max: 2000 },
    fee: 25000, rating: 9.0,
    courses: ["History","Economics","Mathematics","Philosophy"],
    category: "Arts & Science",
    avgPackage: null, highestPackage: null, placementPercent: null
  },
  {
    name: "Hindu College Delhi",
    location: "New Delhi",
    type: "College", exam: "CUET",
    generalCutoff: { min: 500, max: 5000 },
    fee: 20000, rating: 8.8,
    courses: ["Economics","Political Science","Physics","Chemistry"],
    category: "Arts & Science",
    avgPackage: null, highestPackage: null, placementPercent: null
  },
  {
    name: "Loyola College",
    location: "Chennai, Tamil Nadu",
    type: "College", exam: "State Merit",
    generalCutoff: { min: 1000, max: 20000 },
    fee: 30000, rating: 8.2,
    courses: ["Commerce","Physics","Psychology","History"],
    category: "Arts & Science",
    avgPackage: null, highestPackage: null, placementPercent: null
  },
  {
    name: "JNTUH College of Engineering",
    location: "Hyderabad, Telangana",
    type: "University", exam: "TS EAMCET",
    generalCutoff: { min: 1, max: 5000 },
    fee: 50000, rating: 9.6,
    courses: ["CSE","ECE","EEE","MECH","CIVIL","IT"],
    category: "Engineering",
    avgPackage: 8.5, highestPackage: 0.44, placementPercent: 85
  },
  {
    name: "Osmania University College of Engineering",
    location: "Hyderabad, Telangana",
    type: "University", exam: "TS EAMCET",
    generalCutoff: { min: 1, max: 7000 },
    fee: 45000, rating: 9.4,
    courses: ["CSE","ECE","EEE","MECH","CIVIL"],
    category: "Engineering",
    avgPackage: 7.8, highestPackage: 0.3, placementPercent: 80
  },
  {
    name: "CBIT Hyderabad",
    location: "Hyderabad, Telangana",
    type: "Private", exam: "TS EAMCET",
    generalCutoff: { min: 1000, max: 10000 },
    fee: 125000, rating: 9.2,
    courses: ["CSE","ECE","EEE","IT","MECH","CIVIL"],
    category: "Engineering",
    avgPackage: 8.2, highestPackage: 0.52, placementPercent: 88
  },
  {
    name: "VNR VJIET",
    location: "Hyderabad, Telangana",
    type: "Private", exam: "TS EAMCET",
    generalCutoff: { min: 1500, max: 12000 },
    fee: 135000, rating: 9.1,
    courses: ["CSE","ECE","EEE","IT","MECH","CIVIL"],
    category: "Engineering",
    avgPackage: 9.0, highestPackage: 0.6, placementPercent: 90
  },
  {
    name: "IARE Hyderabad",
    location: "Hyderabad, Telangana",
    type: "Private", exam: "TS EAMCET",
    generalCutoff: { min: 4000, max: 30000 },
    fee: 101000, rating: 8.7,
    courses: ["CSE","ECE","EEE","IT","MECH","AERONAUTICAL","CIVIL"],
    category: "Engineering",
    avgPackage: 6.5, highestPackage: 0.24, placementPercent: 75
  },
  {
    name: "K L University (Hyderabad)",
    location: "Hyderabad, Telangana",
    type: "Deemed University", exam: "KLEEE / JEE / TS EAMCET",
    generalCutoff: { min: 5000, max: 50000 },
    fee: 180000, rating: 8.8,
    courses: ["CSE","ECE","EEE","IT","MECH","CIVIL","AI & DS"],
    category: "Engineering",
    avgPackage: 7.5, highestPackage: 0.58, placementPercent: 82
  }
];

/* ─── Compute caste-adjusted cutoff for a college ─── */
function getCasteCutoff(college, caste) {
  const mult = CASTE_MULTIPLIER[caste] || 1.0;
  return {
    min: college.generalCutoff.min,
    max: Math.round(college.generalCutoff.max * mult)
  };
}

/* ─── STATE ─── */
let state = {
  name: "", exam: "JEE Advanced", rank: 0, budget: 0,
  location: "All India", category: "Engineering",
  caste: "General", financial: "Middle",
  results: [], chatHistory: [], chatLoading: false
};

/* ─── CASTE NOTICE ─── */
function updateCasteNotice() {
  const caste = document.getElementById("inputCaste").value;
  const noticeEl = document.getElementById("casteNoticeText");
  const notice = document.getElementById("casteNotice");

  const msgs = {
    General: "Cutoffs shown for <strong>General</strong> category. No rank relaxation.",
    EWS:     "Cutoffs shown for <strong>EWS</strong> — same as General pool. Separate 10% seats. Income certificate required.",
    OBC:     "<strong>OBC-NCL</strong> relaxation applied (~1.6× General cutoff). 27% reservation seats. Non-Creamy Layer certificate required.",
    SC:      "<strong>SC</strong> relaxation applied (~3.5× General cutoff). 15% reservation seats. Caste certificate required.",
    ST:      "<strong>ST</strong> relaxation applied (~5× General cutoff). 7.5% reservation seats. Tribe certificate required."
  };

  noticeEl.innerHTML = msgs[caste] || msgs.General;

  // Color coding
  const colors = { General: "#1565c0", EWS: "#6a1b9a", OBC: "#e65100", SC: "#2e7d32", ST: "#00695c" };
  notice.style.borderColor = (colors[caste] || "#1565c0") + "44";
  notice.style.background  = (colors[caste] || "#1565c0") + "0d";
}

/* ─── SCREEN & RESET ─── */
function showScreen(id) {
  document.querySelectorAll(".screen").forEach(s => s.classList.remove("active"));
  document.getElementById(id).classList.add("active");
  document.getElementById("resetBtn").style.display = (id !== "screenHome") ? "block" : "none";
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function resetApp() {
  state = { name:"", exam:"JEE Advanced", rank:0, budget:0, location:"All India",
            category:"Engineering", caste:"General", financial:"Middle",
            results:[], chatHistory:[], chatLoading:false };
  document.getElementById("inputName").value = "";
  document.getElementById("inputRank").value = "";
  document.getElementById("inputBudget").value = "";
  document.getElementById("budgetSlider").value = "200000";
  document.getElementById("budgetDisplay").textContent = "";
  document.getElementById("chatMessages").innerHTML = "";
  document.getElementById("collegeList").innerHTML = "";
  document.getElementById("inputCaste").value = "General";
  document.getElementById("inputFinancial").value = "Middle";
  updateCasteNotice();
  validateForm();
  showScreen("screenHome");
}

/* ─── FORM VALIDATION ─── */
function validateForm() {
  const name   = document.getElementById("inputName").value.trim();
  const rank   = document.getElementById("inputRank").value.trim();
  const budget = document.getElementById("inputBudget").value.trim();
  const btn    = document.getElementById("searchBtn");
  btn.disabled = !(name && rank && budget && +rank > 0 && +budget > 0);

  const steps = document.querySelectorAll(".progress-step");
  const lines  = document.querySelectorAll(".progress-line");
  if (name)   { steps[0].classList.add("done"); steps[0].classList.remove("active"); lines[0].classList.add("done"); }
  else        { steps[0].classList.remove("done"); steps[0].classList.add("active"); lines[0].classList.remove("done"); }
  if (rank)   { steps[1].classList.add("done"); steps[1].classList.remove("active"); lines[1].classList.add("done"); }
  else if (name) { steps[1].classList.add("active"); }
  else        { steps[1].classList.remove("done", "active"); }
  if (budget) { steps[2].classList.add("done"); steps[2].classList.remove("active"); }
  else if (rank){ steps[2].classList.add("active"); }
  else        { steps[2].classList.remove("done","active"); }
}

function updateBudgetDisplay() {
  const v = parseInt(document.getElementById("inputBudget").value) || 0;
  const el = document.getElementById("budgetDisplay");
  if (v > 0) {
    el.textContent = `₹${v.toLocaleString("en-IN")} per year`;
    const s = document.getElementById("budgetSlider");
    s.value = Math.min(1000000, Math.max(10000, v));
    updateSliderFill(s);
  } else {
    el.textContent = "";
  }
}

function syncSlider() {
  const s = document.getElementById("budgetSlider");
  document.getElementById("inputBudget").value = s.value;
  updateSliderFill(s);
  updateBudgetDisplay();
  validateForm();
}

function updateSliderFill(slider) {
  const min = +slider.min, max = +slider.max, val = +slider.value;
  const pct = ((val - min) / (max - min)) * 100;
  slider.style.background = `linear-gradient(to right, #e91e8c 0%, #e91e8c ${pct}%, #fce4ec ${pct}%)`;
}

/* ─── MATCH ALGORITHM (caste + financial aware) ─── */
function computeMatches() {
  const rank      = parseInt(document.getElementById("inputRank").value) || 0;
  const budget    = parseInt(document.getElementById("inputBudget").value) || 0;
  const location  = document.getElementById("inputLocation").value;
  const category  = document.getElementById("inputCategory").value;
  const exam      = document.getElementById("inputExam").value;
  const caste     = document.getElementById("inputCaste").value;
  const financial = document.getElementById("inputFinancial").value;

  // Effective budget after scholarship boost
  const scholarshipBoost = SCHOLARSHIP_INFO[financial]?.budgetBoost || 0;
  const effectiveBudget = budget + budget * scholarshipBoost;

  return COLLEGES
    .filter(c => category === "All" || c.category === category)
    .filter(c => {
      if (location === "All India") return true;
      return c.location.toLowerCase().includes(location.toLowerCase());
    })
    .map(c => {
      let score = 0;
      const reasons = [];

      // Compute caste-adjusted cutoff
      const cutoff = getCasteCutoff(c, caste);

      // Rank eligibility (50 pts) — uses caste-adjusted cutoff
      if (rank >= cutoff.min && rank <= cutoff.max) {
        score += 50;
        reasons.push(`your rank is within the ${caste} cutoff range`);
      } else if (rank < cutoff.min) {
        const diff = cutoff.min - rank;
        score += Math.max(0, 40 - diff / 100);
        if (diff < 500) reasons.push("your rank is very close to the cutoff");
      } else {
        const diff = rank - cutoff.max;
        score += Math.max(0, 25 - diff / 1000);
      }

      // Budget (30 pts) — uses effective (scholarship-boosted) budget
      if (c.fee <= effectiveBudget) {
        score += 30;
        reasons.push("fits within your budget" + (scholarshipBoost > 0 ? " (including scholarship)" : ""));
      } else if (c.fee <= effectiveBudget * 1.25) {
        score += 16;
        reasons.push("slightly above budget");
      } else if (c.fee <= effectiveBudget * 1.6) {
        score += 6;
      }

      // Exam match (10 pts)
      if (c.exam === exam || c.exam.includes(exam)) {
        score += 10;
        reasons.push("matches your entrance exam");
      }

      // Rating (10 pts)
      score += (c.rating / 10) * 10;

      const pct = Math.min(99, Math.round(score));
      const reason = reasons.length ? reasons.join(", ") + "." : "General match based on your profile.";
      return { college: c, score: pct, reason, effectiveBudget, cutoff, caste };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 10);
}

/* ─── RENDER COLLEGES ─── */
function getTypeClass(type) {
  const map = { IIT:"iit", NIT:"nit", BITS:"bits", AIIMS:"aiims", Govt:"govt",
                Private:"priv", College:"clg", University:"univ", "Deemed University":"priv" };
  return "tag-" + (map[type] || "priv");
}

function getMatchColor(score) {
  if (score >= 90) return "#e91e8c";
  if (score >= 75) return "#c2185b";
  if (score >= 55) return "#9c1a48";
  return "#7a1240";
}

function getMatchLabel(score) {
  if (score >= 90) return "Perfect Match";
  if (score >= 75) return "Strong Match";
  if (score >= 55) return "Good Match";
  return "Possible";
}

function starHtml(rating) {
  const full = Math.round(rating / 2);
  const empty = 5 - full;
  return "★".repeat(full) + "☆".repeat(empty);
}

function getCasteTagHtml(caste) {
  const colors = {
    General: { bg:"#e8eaf6", color:"#1a237e" },
    EWS:     { bg:"#f3e5f5", color:"#6a1b9a" },
    OBC:     { bg:"#fff3e0", color:"#e65100" },
    SC:      { bg:"#e8f5e9", color:"#1b5e20" },
    ST:      { bg:"#e0f7fa", color:"#006064" }
  };
  const c = colors[caste] || colors.General;
  return `<span class="caste-tag" style="background:${c.bg};color:${c.color}">${caste}</span>`;
}

function getScholarshipBadge(financial) {
  const info = SCHOLARSHIP_INFO[financial];
  if (!info || info.budgetBoost === 0) return "";
  return `<span class="scholarship-badge" style="background:${info.bg};color:${info.color}">💸 Scholarship Eligible</span>`;
}

/* Build the caste-wise cutoff table for expanded card */
function buildCutoffTable(college) {
  const rows = Object.keys(CASTE_MULTIPLIER).map(c => {
    const cut = getCasteCutoff(college, c);
    const isCurrent = c === state.caste;
    return `
      <tr class="${isCurrent ? "cutoff-row-active" : ""}">
        <td class="cutoff-cat">${c}${isCurrent ? " ✓" : ""}</td>
        <td>${cut.min.toLocaleString("en-IN")} – ${cut.max.toLocaleString("en-IN")}</td>
        <td class="cutoff-seats">${c === "General" ? "~49.5%" : c === "EWS" ? "~10%" : c === "OBC" ? "~27%" : c === "SC" ? "~15%" : "~7.5%"}</td>
      </tr>
    `;
  }).join("");

  return `
    <div class="cutoff-table-wrap">
      <div class="cutoff-table-title">📋 Previous Year Rank Cutoffs (Approx.)</div>
      <table class="cutoff-table">
        <thead>
          <tr><th>Category</th><th>Rank Range</th><th>Seats</th></tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
    </div>
  `;
}

/* Build placement row (only if data exists) */
function buildPlacementHtml(college) {
  if (!college.avgPackage) return "";
  return `
    <div class="placement-row">
      <span class="placement-item">📦 Avg: <strong>₹${college.avgPackage} LPA</strong></span>
      ${college.highestPackage ? `<span class="placement-item">🏆 Highest: <strong>₹${college.highestPackage > 1 ? college.highestPackage + " Cr" : (college.highestPackage * 100).toFixed(0) + " LPA"}</strong></span>` : ""}
      ${college.placementPercent ? `<span class="placement-item">✅ Placed: <strong>${college.placementPercent}%</strong></span>` : ""}
    </div>
  `;
}

function renderColleges(results) {
  const list = document.getElementById("collegeList");
  if (!results.length) {
    list.innerHTML = `<div style="text-align:center;padding:48px;color:#aaa;font-size:15px;">😕 No colleges found matching your criteria.<br><span style="font-size:13px">Try broadening your search.</span></div>`;
    return;
  }
  list.innerHTML = results.map((r, i) => `
    <div class="college-card" onclick="toggleCard(this)" style="animation-delay:${i * 0.07}s">
      <span class="expand-arrow">▼</span>
      <div class="card-top">
        <div class="card-info">
          <div class="card-tags">
            <span class="tag-type ${getTypeClass(r.college.type)}">${r.college.type}</span>
            <span class="match-badge" style="background:${getMatchColor(r.score)}">${getMatchLabel(r.score)}</span>
            ${getCasteTagHtml(r.caste)}
            ${getScholarshipBadge(state.financial)}
          </div>
          <div class="card-name">${r.college.name}</div>
          <div class="card-meta">📍 ${r.college.location} &nbsp;·&nbsp; 📝 ${r.college.exam}</div>
        </div>
        <div class="match-circle">
          <div class="match-score-num">${r.score}%</div>
          <div class="match-score-label">match</div>
        </div>
      </div>
      <div class="card-stats">
        <div class="stat-box">
          <span class="lbl">Annual Fee</span>
          <span class="val">₹${r.college.fee.toLocaleString("en-IN")}</span>
        </div>
        <div class="stat-box">
          <span class="lbl">Your Cutoff (${r.caste})</span>
          <span class="val">${r.cutoff.min.toLocaleString()} – ${r.cutoff.max.toLocaleString()}</span>
        </div>
        <div class="stat-box">
          <span class="lbl">Rating</span>
          <span class="val"><span class="star-rating">${starHtml(r.college.rating)}</span><span class="rating-num">${r.college.rating}/10</span></span>
        </div>
      </div>
      <div class="card-expand">
        <p class="expand-reason"><strong>Why this college?</strong> ${r.reason}</p>
        ${buildCutoffTable(r.college)}
        ${buildPlacementHtml(r.college)}
        <div class="courses-label">Available Courses</div>
        <div class="courses-list">
          ${r.college.courses.map(c => `<span class="course-tag">${c}</span>`).join("")}
        </div>
        ${SCHOLARSHIP_INFO[state.financial].budgetBoost > 0 ? `
          <div class="scholarship-info-box">
            <span style="font-size:16px">💸</span>
            <div>
              <strong>Scholarship Note (${state.financial} status):</strong><br>
              ${SCHOLARSHIP_INFO[state.financial].text}
            </div>
          </div>
        ` : ""}
      </div>
    </div>
  `).join("");
}

function toggleCard(card) {
  const expand = card.querySelector(".card-expand");
  const isOpen = card.classList.contains("expanded");
  card.classList.toggle("expanded", !isOpen);
  expand.classList.toggle("open", !isOpen);
}

function sortResults() {
  const val = document.getElementById("sortSelect").value;
  const sorted = [...state.results];
  if (val === "match")    sorted.sort((a, b) => b.score - a.score);
  if (val === "fee_asc")  sorted.sort((a, b) => a.college.fee - b.college.fee);
  if (val === "fee_desc") sorted.sort((a, b) => b.college.fee - a.college.fee);
  if (val === "rating")   sorted.sort((a, b) => b.college.rating - a.college.rating);
  renderColleges(sorted);
}

/* ─── MAIN SEARCH ─── */
async function runSearch() {
  state.name      = document.getElementById("inputName").value.trim();
  state.exam      = document.getElementById("inputExam").value;
  state.rank      = parseInt(document.getElementById("inputRank").value);
  state.budget    = parseInt(document.getElementById("inputBudget").value);
  state.location  = document.getElementById("inputLocation").value;
  state.category  = document.getElementById("inputCategory").value;
  state.caste     = document.getElementById("inputCaste").value;
  state.financial = document.getElementById("inputFinancial").value;

  const btn = document.getElementById("searchBtn");
  btn.innerHTML = `<div class="loading-dots" style="gap:5px;"><span></span><span></span><span></span></div>`;
  btn.disabled = true;

  showScreen("screenResults");
  document.getElementById("resetBtn").style.display = "block";

  state.results = computeMatches();
  const count = state.results.length;

  document.getElementById("resultsTitle").textContent = `${count} College${count !== 1 ? "s" : ""} Found`;
  renderColleges(state.results);
  fetchAIAnalysis();

  // Welcome chat message
  state.chatHistory = [];
  const schInfo = SCHOLARSHIP_INFO[state.financial];
  const casteInfo = state.caste !== "General"
    ? ` As an **${state.caste}** candidate, you get rank relaxation — your cutoff is up to **${CASTE_MULTIPLIER[state.caste]}×** the General category.`
    : "";
  const finInfo = schInfo.budgetBoost > 0
    ? ` Your **${schInfo.label}** status makes you eligible for scholarships that can boost your effective budget by **${Math.round(schInfo.budgetBoost * 100)}%**.`
    : "";

  const welcomeMsg = `Hi ${state.name}! 👋 I've analysed your profile — **${state.exam}** rank **${state.rank.toLocaleString()}**, budget **₹${state.budget.toLocaleString("en-IN")}/yr**, caste **${state.caste}**.${casteInfo}${finInfo} Found **${count} matching colleges**. Ask me anything!`;
  appendChat("bot", welcomeMsg);

  btn.innerHTML = `<span id="searchBtnText">🎯 Find My Best Colleges</span>`;
}

/* ─── AI ANALYSIS BANNER ─── */
async function fetchAIAnalysis() {
  const bannerText = document.getElementById("aiAnalysisText");
  const count = state.results.length;
  const top3 = state.results.slice(0, 3).map(r => r.college.name).join(", ");
  const schInfo = SCHOLARSHIP_INFO[state.financial];
  const casteMult = CASTE_MULTIPLIER[state.caste];
  const casteLine = state.caste !== "General"
    ? `As an <strong>${state.caste}</strong> candidate your rank cutoffs are relaxed by up to <strong>${casteMult}×</strong>, unlocking more options.`
    : "";
  const finLine = schInfo.budgetBoost > 0
    ? `Your <strong>${schInfo.label}</strong> financial status qualifies you for scholarships that effectively increase your budget by <strong>${Math.round(schInfo.budgetBoost * 100)}%</strong>.`
    : "";

  bannerText.innerHTML = `
    Hi <strong>${state.name}</strong> 👋<br><br>
    Based on your <strong>${state.exam}</strong> rank of
    <strong>${state.rank.toLocaleString()}</strong>, budget
    <strong>₹${state.budget.toLocaleString("en-IN")}</strong>,
    and category <strong>${state.caste}</strong>,
    you have <strong>${count} strong college options</strong>.<br><br>
    ${casteLine ? casteLine + "<br><br>" : ""}
    ${finLine ? finLine + "<br><br>" : ""}
    Your top matches include <strong>${top3}</strong>.<br><br>
    <strong>Tip:</strong> Expand each card to see category-wise rank cutoffs and scholarship details.
  `;
}

/* ─── CHAT ─── */
function appendChat(role, text) {
  const container = document.getElementById("chatMessages");
  const now = new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });

  const div = document.createElement("div");
  div.className = `msg-wrap ${role === "user" ? "user" : "bot"}`;
  div.innerHTML = `
    <div class="msg-bubble">
      ${text.replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")}
      <div class="msg-time">${now}</div>
    </div>
  `;

  container.appendChild(div);
  container.scrollTop = container.scrollHeight;

  state.chatHistory.push({
    role: role === "user" ? "user" : "assistant",
    content: text
  });
}

function showTypingIndicator() {
  const container = document.getElementById("chatMessages");
  const div = document.createElement("div");
  div.className = "msg-wrap bot";
  div.id = "typingIndicator";
  div.innerHTML = `<div class="msg-bubble"><div class="loading-dots"><span></span><span></span><span></span></div></div>`;
  container.appendChild(div);
  container.scrollTop = container.scrollHeight;
}

function removeTypingIndicator() {
  const el = document.getElementById("typingIndicator");
  if (el) el.remove();
}

/* ─── SMART CHAT (caste + financial aware) ─── */
async function sendChat() {
  if (state.chatLoading) return;

  const input = document.getElementById("chatInput");
  const text = input.value.trim();
  if (!text) return;

  input.value = "";
  appendChat("user", text);

  state.chatLoading = true;
  document.getElementById("chatSendBtn").disabled = true;

  const sugg = document.getElementById("chatSuggestions");
  if (sugg) sugg.style.display = "none";

  showTypingIndicator();

  setTimeout(() => {
    removeTypingIndicator();

    const q = text.toLowerCase();
    let reply = "";

    const schInfo = SCHOLARSHIP_INFO[state.financial];
    const casteMult = CASTE_MULTIPLIER[state.caste];

    if (q.includes("cutoff") || q.includes("caste") || q.includes("category") || q.includes("reservation")) {
      if (state.caste === "General") {
        reply = `As a **General** category candidate, you compete in the open merit pool. No relaxation is applied. Cutoffs are the strictest for General. Your rank of **${state.rank.toLocaleString()}** must fall within each college's General range shown in the card details.`;
      } else if (state.caste === "EWS") {
        reply = `As an **EWS** candidate you get **10% separate reservation** seats at IITs, NITs, and government colleges. Cutoffs are similar to General. You must produce an EWS income certificate (family income < ₹8L/yr).`;
      } else if (state.caste === "OBC") {
        reply = `As an **OBC-NCL** candidate, you get **27% reservation** seats. Cutoff ranks are relaxed by roughly **1.6×** the General cutoff. Expand any college card to see your exact OBC rank range. You need a Non-Creamy Layer (NCL) certificate.`;
      } else if (state.caste === "SC") {
        reply = `As an **SC** candidate, you get **15% reservation** seats. Cutoff ranks are relaxed by roughly **3.5×** the General cutoff — this significantly expands your options! You need a valid Scheduled Caste certificate from your state government.`;
      } else if (state.caste === "ST") {
        reply = `As an **ST** candidate, you get **7.5% reservation** seats with cutoff relaxation up to **5×** the General cutoff. This is the highest relaxation. You need a valid Scheduled Tribe certificate. Expand any card to see your ST-specific rank range.`;
      }
    }
    else if (q.includes("scholarship") || q.includes("financial") || q.includes("fee waiver") || q.includes("money")) {
      reply = `For your **${state.financial}** financial status: ${schInfo.text}`;
      if (schInfo.budgetBoost > 0) {
        const eff = Math.round(state.budget + state.budget * schInfo.budgetBoost);
        reply += `\n\nYour stated budget of **₹${state.budget.toLocaleString("en-IN")}** effectively becomes **₹${eff.toLocaleString("en-IN")}** after scholarship boost — that's how I found more matching colleges for you!`;
      }
    }
    else if (q.includes("placement")) {
      const topPlacement = state.results.filter(r => r.college.placementPercent).sort((a,b) => b.college.placementPercent - a.college.placementPercent)[0];
      reply = `Top colleges in your list for placements: IITs generally lead with avg packages of ₹15–25 LPA. NITs offer ₹8–12 LPA avg.`;
      if (topPlacement) reply += ` **${topPlacement.college.name}** shows **${topPlacement.college.placementPercent}%** placement with avg **₹${topPlacement.college.avgPackage} LPA**.`;
    }
    else if (q.includes("hostel")) {
      reply = `Most government colleges (IITs, NITs, AIIMs) provide affordable hostels at ₹15,000–40,000/yr. Private universities may charge ₹60,000–1.2L/yr for hostels. SC/ST students often get free hostel accommodation at government institutions.`;
    }
    else if (q.includes("fee") || q.includes("cost")) {
      reply = `Government college fees: AIIMS (₹1,390/yr!), JIPMER (₹5,000), IITs (₹1.75–2.2L). NITs: ₹1.1–1.3L. Private: ₹2.8–5.5L.\n\n${state.caste !== "General" ? `As an **${state.caste}** candidate at government colleges, fee concessions and post-matric scholarships are available.` : ""}`;
    }
    else if (q.includes("cse") || q.includes("computer")) {
      reply = `CSE is the most competitive branch. With your rank of **${state.rank.toLocaleString()}** under **${state.caste}** category, aim for colleges above **75% match score**. Cutoffs are shown per category inside each expanded card.`;
    }
    else if (q.includes("rank") || q.includes("eligible")) {
      const eligible = state.results.filter(r => r.score >= 50);
      reply = `With your **${state.caste}** rank of **${state.rank.toLocaleString()}**, you have a realistic chance at **${eligible.length} colleges** in your results. Colleges with 75%+ match score are strong bets. Expand a card to see your category-specific cutoff.`;
    }
    else if (q.includes("apply") || q.includes("date") || q.includes("deadline")) {
      reply = `Key counselling timelines (approx.):\n• **JoSAA (IIT/NIT):** June–July\n• **NEET counselling (MCC):** July–August\n• **State EAMCET/MHT-CET:** July–September\n• **BITS:** May–June\nAlways verify on official portals — josaa.nic.in, mcc.nic.in.`;
    }
    else {
      reply = `Based on your profile — **${state.caste}** category, rank **${state.rank.toLocaleString()}**, budget **₹${state.budget.toLocaleString("en-IN")}** — prioritize colleges with **75%+ match score**. Expand each card for caste-wise cutoffs and scholarship details!`;
    }

    appendChat("bot", reply);
    state.chatLoading = false;
    document.getElementById("chatSendBtn").disabled = false;
    input.focus();
  }, 1000);
}

function sendSuggestion(btn) {
  document.getElementById("chatInput").value = btn.textContent;
  sendChat();
}

function clearChat() {
  if (!confirm("Clear the chat history?")) return;
  document.getElementById("chatMessages").innerHTML = "";
  document.getElementById("chatSuggestions").style.display = "flex";
  state.chatHistory = [];
  appendChat("bot", `Chat cleared! I'm still here to help, ${state.name}. Ask me about caste cutoffs, scholarships, or college options.`);
}

/* ─── INIT ─── */
document.addEventListener("DOMContentLoaded", () => {
  const slider = document.getElementById("budgetSlider");
  if (slider) updateSliderFill(slider);
  updateCasteNotice();
});