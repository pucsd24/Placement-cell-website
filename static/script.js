
let currentMember = null;

function openSignup() {
  document.getElementById("signupPopup").style.display = "flex";
}
function closeSignup() {
  document.getElementById("signupPopup").style.display = "none";
}

function openLeaderForm() {
  closeSignup();
  document.getElementById("leaderPopup").style.display = "flex";
}
function closeLeaderForm() {
  document.getElementById("leaderPopup").style.display = "none";
}

function openMemberForm() {
  closeSignup();
  document.getElementById("memberPopup").style.display = "flex";
}
function closeMemberForm() {
  document.getElementById("memberPopup").style.display = "none";
}


const leaderForm = document.getElementById("leaderForm");
if (leaderForm) {
  leaderForm.addEventListener("submit", async function (e) {
    e.preventDefault();
    const inputs = leaderForm.querySelectorAll("input");
    const data = {
      name: inputs[0].value,
      rollno: inputs[1].value,
      password: inputs[2].value,
      role: "leader"
    };
    const response = await fetch("/signup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data)
    });
    const result = await response.json();
    alert(result.message);
  });
}

const memberForm = document.getElementById("memberForm");
if (memberForm) {
  memberForm.addEventListener("submit", async function (e) {
    e.preventDefault();
    const inputs = memberForm.querySelectorAll("input");
    const data = {
      name: inputs[0].value,
      rollno: inputs[1].value,
      password: inputs[2].value,
      leader_name: inputs[3].value,
      github: inputs[4].value,
      leetcode: inputs[5].value,
      hackerrank: inputs[6].value,
      role: "member"
    };
    const response = await fetch("/signup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data)
    });
    const result = await response.json();
    alert(result.message);
  });
}

const loginForm = document.getElementById("loginForm");
if (loginForm) {
  loginForm.addEventListener("submit", async function (e) {
    e.preventDefault();
    const inputs = loginForm.querySelectorAll("input");
    const data = {
      rollno: inputs[0].value,
      password: inputs[1].value
    };
    const response = await fetch("/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data)
    });
    const result = await response.json();
    alert(result.message);

    if (result.success) {
      localStorage.setItem("role", result.role);
      localStorage.setItem("rollno", result.rollno);
      localStorage.setItem("name", result.name);
      if (result.leader_name) {
        localStorage.setItem("leader_name", result.leader_name);
      }
      window.location.href = "/dashboard";
    }
  });
}

async function loadLeaders() {
  const response = await fetch("/api/leaders");
  const leaders  = await response.json();
  const container = document.getElementById("leaderContainer");
  if (!container) return;

  container.innerHTML = "";
  leaders.forEach(leader => {
    container.innerHTML += `
      <button
        class="leader-btn"
        onclick="loadMembers('${leader.name}')">
        <div>${leader.name}</div>
        <div class="rollno">${leader.rollno}</div>
      </button>
    `;
  });
}

window.onload = function () {
  loadLeaders();
};

async function loadMembers(leaderName) {
  const response = await fetch(`/api/members/${leaderName}`);
  const members  = await response.json();
  const container = document.getElementById("memberContainer");

  container.innerHTML = `<div class="leader-name">${leaderName}</div>`;

  members.forEach(member => {
    container.innerHTML += `
      <button class="member-line"
        onclick="openMember(
          '${member.name}',
          '${member.rollno}',
          '${member.leader_name}',
          '${member.github  || ""}',
          '${member.leetcode || ""}',
          '${member.hackerrank || ""}'
        )">
        <div>${member.name}</div>
        <div>${member.rollno}</div>
      </button>
    `;
  });
}

function openMember(name, rollno, leader_name, github, leetcode, hackerrank) {
  document.getElementById("dashboardView").style.display = "none";
  document.getElementById("profileView").style.display   = "flex";

  document.getElementById("profileBox").innerHTML = `
    <p><b>Name:</b> ${name}</p>
    <p><b>Roll No:</b> ${rollno}</p>
  `;

  document.getElementById("githubBtn").onclick = () => {
    github && github.startsWith("http")
      ? window.open(github, "_blank")
      : alert("GitHub link not added");
  };
  document.getElementById("leetcodeBtn").onclick = () => {
    leetcode && leetcode.startsWith("http")
      ? window.open(leetcode, "_blank")
      : alert("LeetCode link not added");
  };
  document.getElementById("hackerrankBtn").onclick = () => {
    hackerrank && hackerrank.startsWith("http")
      ? window.open(hackerrank, "_blank")
      : alert("HackerRank link not added");
  };

  currentMember = { rollno, leader_name };

  const role           = localStorage.getItem("role");
  const loggedRollno   = localStorage.getItem("rollno");
  const projectBtn     = document.getElementById("projectBtn");

  const leaderName     = localStorage.getItem("leader_name") || localStorage.getItem("name");
  const canSeeProjects = (role === "member" && loggedRollno === rollno)
                      || (role === "leader" && leader_name === leaderName);

  if (projectBtn) {
    projectBtn.style.display = canSeeProjects ? "inline-block" : "none";
  }

  loadProjects(rollno);
}

function showDashboard() {
  document.getElementById("dashboardView").style.display = "block";
  document.getElementById("profileView").style.display   = "none";
  document.getElementById("companiesView").style.display = "none";
 
  const section = document.getElementById("projectSection");
  if (section) section.style.display = "none";
}

function toggleProjectSection() {
  const section = document.getElementById("projectSection");
  section.style.display = (section.style.display === "none") ? "block" : "none";

  const role = localStorage.getItem("role");
  if (role === "leader") {
    const addBtn = document.querySelector(".add-project-btn");
    const defaultCard = document.querySelector("#projectContainer .project-card");
    if (addBtn) addBtn.style.display = "none";
    if (defaultCard) defaultCard.style.display = "none";
  }
}

function addProject() {
  const role = localStorage.getItem("role");
  if (role !== "member") return;

  const container  = document.getElementById("projectContainer");
  const projectCard = document.createElement("div");
  projectCard.className = "project-card";
  projectCard.dataset.id = "new"; 

  projectCard.innerHTML = `
    <h2>New Project</h2>

    <label>Project Title</label>
    <input type="text" class="proj-title" placeholder="Enter project title">

    <label>Project Detail</label>
    <textarea class="proj-detail" placeholder="Enter project description"></textarea>

    <label>Project Link</label>
    <input type="text" class="proj-link" placeholder="https://yourproject.com">

    <div class="btn-group">
      <button class="btn save" onclick="saveNewProject(this)">
        Save Project
      </button>
      <button class="btn delete" onclick="this.closest('.project-card').remove()">
        Delete
      </button>
    </div>
  `;

  container.appendChild(projectCard);
}

async function saveNewProject(btn) {
  const card   = btn.closest(".project-card");
  const title  = card.querySelector(".proj-title").value.trim();
  const detail = card.querySelector(".proj-detail").value.trim();
  const link   = card.querySelector(".proj-link").value.trim();

  if (!title) { alert("Please enter a project title."); return; }

  const response = await fetch("/save_project", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      member_rollno: currentMember.rollno,
      leader_name:   currentMember.leader_name,
      title, detail, link
    })
  });
  const result = await response.json();
  alert(result.message);

  if (result.success) {
    // Reload so the card gets a real DB id
    loadProjects(currentMember.rollno);
  }
}

async function loadProjects(rollno) {
  const response = await fetch(`/api/projects/${rollno}`);
  const projects = await response.json();

  const projectList = document.getElementById("projectList");
  const role        = localStorage.getItem("role");
  const loggedRollno = localStorage.getItem("rollno");

  const canEdit = (role === "member" && loggedRollno === rollno);

  projectList.innerHTML = "";

  if (projects.length === 0) {
    projectList.innerHTML = "<p style='color:#aaa'>No projects yet.</p>";
    return;
  }

  projects.forEach(project => {
    const box = document.createElement("div");
    box.className  = "project-card";
    box.dataset.id = project.id;

    if (canEdit) {
      box.innerHTML = `
        <h2>Project Details</h2>

        <label>Project Title</label>
        <input type="text" class="proj-title" value="${escapeHtml(project.title)}">

        <label>Project Detail</label>
        <textarea class="proj-detail">${escapeHtml(project.detail)}</textarea>

        <label>Project Link</label>
        <input type="text" class="proj-link" value="${escapeHtml(project.link)}">

        <div class="btn-group">
          <button class="btn save" onclick="updateProject(this)">
            Update Project
          </button>
          <button class="btn delete" onclick="deleteProjectCard(this)">
            Delete Project
          </button>
        </div>
      `;
    } else {
      box.innerHTML = `
        <h2>Project Details</h2>

        <label>Project Title</label>
        <input type="text" value="${escapeHtml(project.title)}" readonly>

        <label>Project Detail</label>
        <textarea readonly>${escapeHtml(project.detail)}</textarea>

        <label>Project Link</label>
        <input type="text" value="${escapeHtml(project.link)}" readonly>
      `;
    }

    projectList.appendChild(box);
  });
}

async function updateProject(btn) {
  const card      = btn.closest(".project-card");
  const projectId = card.dataset.id;
  const title     = card.querySelector(".proj-title").value.trim();
  const detail    = card.querySelector(".proj-detail").value.trim();
  const link      = card.querySelector(".proj-link").value.trim();

  if (!title) { alert("Project title cannot be empty."); return; }

  const response = await fetch(`/update_project/${projectId}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ title, detail, link })
  });
  const result = await response.json();
  alert(result.message);
}

async function deleteProjectCard(btn) {
  const card      = btn.closest(".project-card");
  const projectId = card.dataset.id;

  if (!confirm("Delete this project?")) return;

  const response = await fetch(`/delete_project/${projectId}`, {
    method: "DELETE"
  });
  const result = await response.json();
  alert(result.message);

  if (result.success) {
    card.remove();
  }
}

function escapeHtml(str) {
  if (!str) return "";
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function showCompanies() {

    document.getElementById("dashboardView").style.display = "none";
    document.getElementById("membersView").style.display = "none";
    document.getElementById("profileView").style.display = "none";
    document.getElementById("profileDetailsView").style.display = "none";
    document.getElementById("companiesView").style.display = "block";
}

function showProfileDetails() {

    document.getElementById("dashboardView").style.display = "none";
    document.getElementById("membersView").style.display = "none";
    document.getElementById("profileView").style.display = "none";
    document.getElementById("companiesView").style.display = "none";

    document.getElementById("profileDetailsView").style.display = "block";
}