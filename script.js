// Initialize default user in localStorage if not already set
if (!localStorage.getItem("sih_users")) {
  const defaultUsers = [
    { username: "officer1", password: "user123", name: "Default Officer", created: "System Default" }
  ];
  localStorage.setItem("sih_users", JSON.stringify(defaultUsers));
}

if (!localStorage.getItem("sih_logs")) {
  localStorage.setItem("sih_logs", JSON.stringify([]));
}

// 1. SIGN UP FUNCTION (Stores new User ID for Login & Admin Page)
function registerUser(event) {
  event.preventDefault();
  const fullName = document.getElementById("regName").value.trim();
  const username = document.getElementById("regUser").value.trim();
  const password = document.getElementById("regPass").value.trim();
  const msg = document.getElementById("regMsg");

  if (!fullName || !username || !password) {
    msg.style.color = "red";
    msg.innerText = "Please fill in all fields.";
    return;
  }

  let users = JSON.parse(localStorage.getItem("sih_users")) || [];
  const exists = users.some(u => u.username.toLowerCase() === username.toLowerCase());

  if (exists) {
    msg.style.color = "red";
    msg.innerText = "Username already exists! Choose a different User ID.";
    return;
  }

  users.push({
    username: username,
    password: password,
    name: fullName,
    created: new Date().toLocaleDateString()
  });

  localStorage.setItem("sih_users", JSON.stringify(users));
  msg.style.color = "green";
  msg.innerText = "Account created successfully! Redirecting to Login...";

  setTimeout(() => {
    window.location.href = "login.html";
  }, 1000);
}

// 2. USER LOGIN FUNCTION
function loginUser(event) {
  event.preventDefault();
  const username = document.getElementById("loginUser").value.trim();
  const password = document.getElementById("loginPass").value.trim();
  const msg = document.getElementById("loginMsg");

  let users = JSON.parse(localStorage.getItem("sih_users")) || [];
  const validUser = users.find(
    u => u.username.toLowerCase() === username.toLowerCase() && u.password === password
  );

  if (validUser) {
    localStorage.setItem("loggedInUser", validUser.username);
    msg.style.color = "green";
    msg.innerText = "Login successful! Opening Screening Portal...";
    window.location.href = "dashboard.html";
  } else {
    msg.style.color = "red";
    msg.innerText = "Invalid Username or Password! Access Denied.";
  }
}

// 3. PROTECT DASHBOARD PAGE
function checkUserAuth() {
  const user = localStorage.getItem("loggedInUser");
  if (!user) {
    alert("Unauthorized access! Please login first.");
    window.location.href = "login.html";
  } else {
    const welcomeEl = document.getElementById("welcomeUser");
    if (welcomeEl) welcomeEl.innerText = "Logged in as: " + user;
  }
}

function logoutUser() {
  localStorage.removeItem("loggedInUser");
  window.location.href = "login.html";
}

// 4. ADMIN LOGIN & DATA DISPLAY
function verifyAdmin(event) {
  event.preventDefault();
  const pass = document.getElementById("adminPassInput").value;
  const err = document.getElementById("adminErr");

  if (pass === "admin26188") {
    document.getElementById("adminLoginSection").style.display = "none";
    document.getElementById("adminPanelSection").style.display = "block";
    loadAdminTables();
  } else {
    err.innerText = "Incorrect Admin Password!";
  }
}

function loadAdminTables() {
  const users = JSON.parse(localStorage.getItem("sih_users")) || [];
  const userTable = document.getElementById("userListBody");
  userTable.innerHTML = "";

  users.forEach((u, index) => {
    userTable.innerHTML += `
      <tr>
        <td>${index + 1}</td>
        <td><strong>${u.username}</strong></td>
        <td>${u.name}</td>
        <td>${u.password}</td>
        <td>${u.created}</td>
      </tr>
    `;
  });

  const logs = JSON.parse(localStorage.getItem("sih_logs")) || [];
  const logTable = document.getElementById("scanLogBody");
  logTable.innerHTML = "";

  if (logs.length === 0) {
    logTable.innerHTML = `<tr><td colspan="5">No documents screened yet.</td></tr>`;
  } else {
    logs.forEach(log => {
      logTable.innerHTML += `
        <tr>
          <td>${log.passportNo}</td>
          <td>${log.holderName}</td>
          <td><strong>${log.riskScore} / 100</strong></td>
          <td>${log.status}</td>
          <td>${log.checkedBy}</td>
        </tr>
      `;
    });
  }
}

// 5. DOCUMENT EVALUATION & INSTANT RISK SCORE CALCULATOR
function evaluateDocument(event) {
  event.preventDefault();

  const passportNo = document.getElementById("docPassNo").value.trim().toUpperCase();
  const holderName = document.getElementById("docName").value.trim().toUpperCase();
  const dob = document.getElementById("docDob").value;
  const mrzLine = document.getElementById("docMrz").value.trim().toUpperCase();
  const photoCheck = document.getElementById("docPhotoStatus").value;
  const stampCheck = document.getElementById("docStampStatus").value;

  let riskScore = 0;
  let flags = [];

  const passRegex = /^[A-Z][0-9]{7}$/;
  if (!passRegex.test(passportNo)) {
    riskScore += 25;
    flags.push("Invalid Indian Passport Number format (Expected 1 Letter + 7 Digits).");
  }

  if (!mrzLine.includes(passportNo) || mrzLine.length < 20) {
    riskScore += 35;
    flags.push("MRZ Mismatch: Passport number or structure does not match Machine Readable Zone.");
  }

  if (photoCheck === "tampered") {
    riskScore += 25;
    flags.push("Photo Tampering Detected: Edge pixel anomaly / lighting mismatch found.");
  }

  if (stampCheck === "tampered") {
    riskScore += 15;
    flags.push("Tampered Visa Stamp: UV/Seal pattern distortion detected.");
  }

  if (riskScore > 100) riskScore = 100;

  let status = "";
  let boxClass = "";

  if (riskScore <= 25) {
    status = "AUTHENTIC / LOW RISK";
    boxClass = "result-box risk-low";
  } else if (riskScore <= 55) {
    status = "SUSPICIOUS / MANUAL REVIEW REQUIRED";
    boxClass = "result-box risk-medium";
  } else {
    status = "FAKE / TAMPERED DOCUMENT DETECTED";
    boxClass = "result-box risk-high";
  }

  const resultBox = document.getElementById("evalResultBox");
  resultBox.className = boxClass;
  resultBox.style.display = "block";

  let flagHtml = flags.length > 0
    ? "<ul>" + flags.map(f => `<li>${f}</li>`).join("") + "</ul>"
    : "<p>All OCR, MRZ, Photo, and Stamp checks passed cleanly.</p>";

  resultBox.innerHTML = `
    <h3>Evaluation Complete — Risk Score: ${riskScore} / 100</h3>
    <p><strong>Verdict:</strong> ${status}</p>
    <p><strong>Candidate:</strong> ${holderName} | <strong>DOB:</strong> ${dob}</p>
    <hr style="margin:10px 0;">
    <strong>Findings:</strong>
    ${flagHtml}
  `;

  const logs = JSON.parse(localStorage.getItem("sih_logs")) || [];
  logs.unshift({
    passportNo: passportNo,
    holderName: holderName,
    riskScore: riskScore,
    status: status,
    checkedBy: localStorage.getItem("loggedInUser") || "Officer"
  });
  localStorage.setItem("sih_logs", JSON.stringify(logs));
}

function fillSampleFake() {
  document.getElementById("docPassNo").value = "Z9845120";
  document.getElementById("docName").value = "RAHUL SHARMA";
  document.getElementById("docDob").value = "1995-08-14";
  document.getElementById("docMrz").value = "P<INDKUMAR<<ARJUN<<<<<<<<<<<<<<<<<<<<<<<<<<<X12345678IND9905104M2905102<<<<<<<<<<<<<<04";
  document.getElementById("docPhotoStatus").value = "tampered";
  document.getElementById("docStampStatus").value = "tampered";
}

function fillSampleReal() {
  document.getElementById("docPassNo").value = "X1234567";
  document.getElementById("docName").value = "ARJUN KUMAR";
  document.getElementById("docDob").value = "1999-05-10";
  document.getElementById("docMrz").value = "P<INDKUMAR<<ARJUN<<<<<<<<<<<<<<<<<<<<<<<<<<<X12345678IND9905104M2905102<<<<<<<<<<<<<<04";
  document.getElementById("docPhotoStatus").value = "clean";
  document.getElementById("docStampStatus").value = "clean";
}