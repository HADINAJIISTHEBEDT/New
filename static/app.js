const state = {
  username: localStorage.getItem("ig_username") || "",
  loggedIn: false,
};

const loginSection = document.getElementById("login-section");
const analyticsSection = document.getElementById("analytics-section");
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
  analyticsSection.classList.remove("hidden");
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
  analyticsSection.classList.add("hidden");
  usernameInput.disabled = false;
  verificationField.classList.add("hidden");
}

async function apiGet(path) {
  const res = await fetch(path);
  const data = await res.json();
  if (!res.ok) {
    const err = data.detail || data;
    throw new Error(err.message || JSON.stringify(err));
  }
  return data;
}

function formatDate(iso) {
  try {
    return new Date(iso).toLocaleString();
  } catch {
    return iso;
  }
}

function renderUserCard(user) {
  const pic = user.profile_pic_url
    ? `<img src="${user.profile_pic_url}" alt="" class="avatar">`
    : `<div class="avatar placeholder"></div>`;
  const badges = [];
  if (user.is_verified) badges.push("verified");
  if (user.has_liked) badges.push("liked story");
  if (user.reply_text) badges.push(`replied: ${user.reply_text}`);
  const badgeHtml = badges.length
    ? `<span class="user-badges">${badges.join(" · ")}</span>`
    : "";

  return `
    <div class="user-card">
      ${pic}
      <div class="user-info">
        <a href="https://instagram.com/${user.username}" target="_blank" rel="noopener">@${user.username}</a>
        <span class="user-name">${user.full_name || ""}</span>
        ${badgeHtml}
      </div>
    </div>
  `;
}

function renderMetrics(container, metrics) {
  container.innerHTML = "";
  const entries = Object.entries(metrics || {});
  if (!entries.length) {
    container.innerHTML = '<p class="muted">No metrics available.</p>';
    return;
  }
  for (const [key, value] of entries) {
    const card = document.createElement("div");
    card.className = "metric-card";
    card.innerHTML = `<span class="metric-label">${key.replace(/_/g, " ")}</span><span class="metric-value">${value}</span>`;
    container.appendChild(card);
  }
}

async function loadStories() {
  clearResults();
  const includeArchived = document.getElementById("include-archived").checked;
  const list = document.getElementById("stories-list");
  list.innerHTML = '<p class="loading">Loading stories...</p>';
  document.getElementById("story-viewers-panel").classList.add("hidden");

  try {
    const data = await apiGet(
      `/api/stories?username=${encodeURIComponent(state.username)}&include_archived=${includeArchived}`,
    );
    if (data.note) showResult("Stories", true, data.note);

    if (!data.stories?.length) {
      list.innerHTML = '<p class="muted">No stories found. Post a story on Instagram first.</p>';
      return;
    }

    list.innerHTML = "";
    for (const story of data.stories) {
      const card = document.createElement("button");
      card.type = "button";
      card.className = "story-card";
      const thumb = story.thumbnail_url
        ? `<img src="${story.thumbnail_url}" alt="">`
        : `<div class="thumb-placeholder">${story.media_type === 2 ? "Video" : "Photo"}</div>`;
      card.innerHTML = `
        ${thumb}
        <div class="story-meta">
          <span class="story-date">${formatDate(story.taken_at)}</span>
          <span class="story-source">${story.source}</span>
        </div>
      `;
      card.addEventListener("click", () => loadStoryViewers(story));
      list.appendChild(card);
    }
  } catch (err) {
    list.innerHTML = "";
    showResult("Stories", false, err.message);
  }
}

async function loadStoryViewers(story) {
  const panel = document.getElementById("story-viewers-panel");
  const title = document.getElementById("story-viewers-title");
  const list = document.getElementById("story-viewers-list");
  panel.classList.remove("hidden");
  title.textContent = `Viewers — ${formatDate(story.taken_at)}`;
  list.innerHTML = '<p class="loading">Loading viewers...</p>';

  try {
    const data = await apiGet(
      `/api/stories/${story.pk}/viewers?username=${encodeURIComponent(state.username)}`,
    );
    if (!data.viewers?.length) {
      list.innerHTML = '<p class="muted">No viewers yet, or viewer list expired.</p>';
      return;
    }
    list.innerHTML = `<p class="viewer-count">${data.viewer_count} viewer(s)</p>`;
    for (const viewer of data.viewers) {
      list.insertAdjacentHTML("beforeend", renderUserCard(viewer));
    }
  } catch (err) {
    list.innerHTML = "";
    showResult("Story viewers", false, err.message);
  }
}

async function loadPosts() {
  clearResults();
  const list = document.getElementById("posts-list");
  list.innerHTML = '<p class="loading">Loading posts...</p>';
  document.getElementById("post-detail-panel").classList.add("hidden");

  try {
    const data = await apiGet(
      `/api/posts?username=${encodeURIComponent(state.username)}&amount=30`,
    );
    if (data.note) showResult("Posts", true, data.note);

    if (!data.posts?.length) {
      list.innerHTML = '<p class="muted">No posts found.</p>';
      return;
    }

    list.innerHTML = "";
    for (const post of data.posts) {
      const card = document.createElement("button");
      card.type = "button";
      card.className = "post-card";
      const thumb = post.thumbnail_url
        ? `<img src="${post.thumbnail_url}" alt="">`
        : `<div class="thumb-placeholder">Post</div>`;
      card.innerHTML = `
        ${thumb}
        <div class="post-meta">
          <span>${formatDate(post.taken_at)}</span>
          <span>♥ ${post.like_count}</span>
          ${post.view_count ? `<span>👁 ${post.view_count}</span>` : ""}
        </div>
        <p class="post-caption">${post.caption || ""}</p>
      `;
      card.addEventListener("click", () => loadPostDetail(post));
      list.appendChild(card);
    }
  } catch (err) {
    list.innerHTML = "";
    showResult("Posts", false, err.message);
  }
}

async function loadPostDetail(post) {
  const panel = document.getElementById("post-detail-panel");
  const title = document.getElementById("post-detail-title");
  const metricsEl = document.getElementById("post-metrics");
  const likersEl = document.getElementById("post-likers-list");
  panel.classList.remove("hidden");
  title.textContent = `Post — ${formatDate(post.taken_at)}`;
  metricsEl.innerHTML = '<p class="loading">Loading insights...</p>';
  likersEl.innerHTML = '<p class="loading">Loading likers...</p>';

  const baseMetrics = {
    likes: post.like_count,
    comments: post.comment_count,
    views: post.view_count || "—",
    plays: post.play_count ?? "—",
  };
  renderMetrics(metricsEl, baseMetrics);

  try {
    const insights = await apiGet(
      `/api/posts/${post.pk}/insights?username=${encodeURIComponent(state.username)}`,
    );
    if (insights.metrics && Object.keys(insights.metrics).length) {
      renderMetrics(metricsEl, { ...baseMetrics, ...insights.metrics });
    }
    if (insights.note) showResult("Insights", true, insights.note);
  } catch (err) {
    showResult("Insights", false, err.message);
  }

  try {
    const likers = await apiGet(
      `/api/posts/${post.pk}/likers?username=${encodeURIComponent(state.username)}&amount=50`,
    );
    if (!likers.likers?.length) {
      likersEl.innerHTML = '<p class="muted">No likers found (or likes hidden).</p>';
    } else {
      likersEl.innerHTML = `<p class="viewer-count">${likers.liker_count} liker(s)</p>`;
      for (const user of likers.likers) {
        likersEl.insertAdjacentHTML("beforeend", renderUserCard(user));
      }
    }
  } catch (err) {
    likersEl.innerHTML = "";
    showResult("Likers", false, err.message);
  }
}

async function loadAccountInsights() {
  clearResults();
  const container = document.getElementById("account-insights");
  container.innerHTML = '<p class="loading">Loading account insights...</p>';

  try {
    const data = await apiGet(
      `/api/account/insights?username=${encodeURIComponent(state.username)}`,
    );
    const combined = { ...data.summary, ...data.metrics };
    renderMetrics(container, combined);
    if (data.note) showResult("Account", true, data.note);
  } catch (err) {
    container.innerHTML = "";
    showResult("Account insights", false, err.message);
  }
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

document.getElementById("load-stories-btn").addEventListener("click", loadStories);
document.getElementById("load-posts-btn").addEventListener("click", loadPosts);
document.getElementById("load-insights-btn").addEventListener("click", loadAccountInsights);

function switchTab(name) {
  document.querySelectorAll(".tab").forEach((t) => {
    t.classList.toggle("active", t.dataset.tab === name);
  });
  document.querySelectorAll(".tab-panel").forEach((panel) => {
    panel.classList.toggle("hidden", panel.dataset.panel !== name);
  });
}

document.querySelectorAll(".tab").forEach((tab) => {
  tab.addEventListener("click", () => switchTab(tab.dataset.tab));
});

document.getElementById("goto-stories-from-posts").addEventListener("click", () => switchTab("stories"));
document.getElementById("goto-stories-from-account").addEventListener("click", () => switchTab("stories"));

checkStatus();
