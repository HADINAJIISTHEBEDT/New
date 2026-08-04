const state = {
  username: localStorage.getItem("ig_username") || "",
  loggedIn: false,
};

const loginSection = document.getElementById("login-section");
const sendSection = document.getElementById("send-section");
const loginForm = document.getElementById("login-form");
const loginBtn = document.getElementById("login-btn");
const logoutBtn = document.getElementById("logout-btn");
const loginStatus = document.getElementById("login-status");
const statusText = document.getElementById("status-text");
const verificationField = document.getElementById("verification-field");
const usernameInput = document.getElementById("username");
const resultsEl = document.getElementById("results");

function showResult(target, success, message) {
  const div = document.createElement("div");
  div.className = `result-item ${success ? "success" : "error"}`;
  div.innerHTML = `<strong>${target}</strong>: ${message}`;
  resultsEl.prepend(div);
}

function clearResults() {
  resultsEl.innerHTML = "";
}

function setLoggedIn(username) {
  state.username = username;
  state.loggedIn = true;
  localStorage.setItem("ig_username", username);
  loginStatus.classList.remove("hidden", "offline");
  loginStatus.classList.add("online");
  statusText.textContent = `Logged in as @${username}`;
  logoutBtn.classList.remove("hidden");
  sendSection.classList.remove("hidden");
  usernameInput.value = username;
  usernameInput.disabled = true;
  document.getElementById("password").value = "";
}

function setLoggedOut() {
  state.loggedIn = false;
  localStorage.removeItem("ig_username");
  loginStatus.classList.remove("online");
  loginStatus.classList.add("offline");
  statusText.textContent = "Not logged in";
  logoutBtn.classList.add("hidden");
  sendSection.classList.add("hidden");
  usernameInput.disabled = false;
  verificationField.classList.add("hidden");
}

async function checkStatus() {
  if (!state.username) return;
  try {
    const res = await fetch(`/api/status?username=${encodeURIComponent(state.username)}`);
    const data = await res.json();
    if (data.logged_in) {
      setLoggedIn(data.username);
    }
  } catch {
    /* ignore */
  }
}

loginForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  loginBtn.disabled = true;
  loginBtn.textContent = "Logging in...";

  const body = {
    username: usernameInput.value.trim(),
    password: document.getElementById("password").value,
    verification_code: document.getElementById("verification_code").value.trim() || null,
  };

  try {
    const res = await fetch("/api/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await res.json();

    if (data.challenge_required) {
      verificationField.classList.remove("hidden");
      showResult("Login", false, data.message || "Enter verification code and try again.");
      return;
    }

    if (!res.ok) {
      const err = data.detail || data;
      showResult("Login", false, err.message || JSON.stringify(err));
      return;
    }

    setLoggedIn(data.username);
    showResult("Login", true, "Successfully logged in.");
  } catch (err) {
    showResult("Login", false, err.message);
  } finally {
    loginBtn.disabled = false;
    loginBtn.textContent = "Log in";
  }
});

logoutBtn.addEventListener("click", async () => {
  if (!state.username) return;
  await fetch(`/api/logout?username=${encodeURIComponent(state.username)}`, { method: "POST" });
  setLoggedOut();
  clearResults();
});

document.getElementById("single-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  clearResults();

  const body = {
    username: state.username,
    target_username: document.getElementById("target").value.trim(),
    text: document.getElementById("message").value.trim(),
  };

  try {
    const res = await fetch("/api/send", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await res.json();

    if (!res.ok) {
      const err = data.detail || data;
      showResult(`@${body.target_username}`, false, err.message || JSON.stringify(err));
      return;
    }

    showResult(`@${data.target}`, true, data.note || "Message sent.");
  } catch (err) {
    showResult("Send", false, err.message);
  }
});

document.getElementById("bulk-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  clearResults();

  const targets = document.getElementById("targets").value
    .split("\n")
    .map((t) => t.trim())
    .filter(Boolean);

  const body = {
    username: state.username,
    targets,
    text: document.getElementById("bulk-message").value.trim(),
    delay_seconds: parseFloat(document.getElementById("delay").value) || 3,
  };

  try {
    const res = await fetch("/api/send-bulk", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await res.json();

    showResult(
      "Summary",
      data.failed_count === 0,
      `${data.success_count}/${data.total} sent successfully.`,
    );

    for (const r of data.results || []) {
      const target = r.target ? `@${r.target}` : "Unknown";
      showResult(target, r.success, r.message || r.note || "");
    }
  } catch (err) {
    showResult("Bulk send", false, err.message);
  }
});

document.querySelectorAll(".tab").forEach((tab) => {
  tab.addEventListener("click", () => {
    document.querySelectorAll(".tab").forEach((t) => t.classList.remove("active"));
    tab.classList.add("active");
    const name = tab.dataset.tab;
    document.querySelectorAll(".tab-panel").forEach((panel) => {
      panel.classList.toggle("hidden", panel.dataset.panel !== name);
    });
  });
});

checkStatus();
