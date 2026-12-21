(() => {
  const TOTAL_SEC = 180; // 03:00 sample video
  const inRange = document.getElementById("trimIn");
  const outRange = document.getElementById("trimOut");
  const fill = document.getElementById("trimFill");
  const fromLbl = document.getElementById("trimFrom");
  const toLbl = document.getElementById("trimTo");
  const durLbl = document.getElementById("trimDur");
  const screenTime = document.getElementById("demoScreenTime");
  const dlClipBtn = document.getElementById("demoDownloadClip");
  const dlMsg = document.getElementById("demoStatus");

  const fmt = (s) => {
    const m = Math.floor(s / 60);
    const sec = Math.floor(s % 60);
    return `${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
  };

  function syncTrim(changed) {
    if (!inRange || !outRange) return;
    let a = Number(inRange.value);
    let b = Number(outRange.value);
    if (a >= b - 2) {
      if (changed === "in") {
        a = Math.max(0, b - 2);
        inRange.value = a;
      } else {
        b = Math.min(TOTAL_SEC, a + 2);
        outRange.value = b;
      }
    }
    const leftPct = (a / TOTAL_SEC) * 100;
    const rightPct = (b / TOTAL_SEC) * 100;
    fill.style.left = `${leftPct}%`;
    fill.style.width = `${Math.max(0, rightPct - leftPct)}%`;
    fromLbl.textContent = fmt(a);
    toLbl.textContent = fmt(b);
    durLbl.textContent = fmt(b - a);
    screenTime.textContent = `Selected Clip: ${fmt(a)} → ${fmt(b)} (${fmt(b - a)})`;
  }

  if (inRange && outRange) {
    inRange.addEventListener("input", () => syncTrim("in"));
    outRange.addEventListener("input", () => syncTrim("out"));
    syncTrim("in");
  }

  if (dlClipBtn) {
    dlClipBtn.addEventListener("click", () => {
      const a = fmt(Number(inRange.value));
      const b = fmt(Number(outRange.value));
      dlMsg.textContent = `Queued clip [${a} → ${b}] in 1080p MP4 via File Download Manager!`;
      setTimeout(() => (dlMsg.textContent = ""), 4000);
    });
  }

  // Suggestions / Feedback -> opens pre-filled GitHub Issue
  const sugForm = document.getElementById("suggestionForm");
  if (sugForm) {
    sugForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const title = encodeURIComponent(document.getElementById("sugTitle").value.trim() || "Feature Suggestion");
      const body = encodeURIComponent(document.getElementById("sugBody").value.trim());
      const url = `https://github.com/filedownloadmanager/filedownloadmanager.github.io/issues/new?title=${title}&body=${body}`;
      window.open(url, "_blank", "noopener");
      document.getElementById("sugStatus").textContent = "Opening GitHub Issues to submit your suggestion...";
    });
  }

  // Hover-Pausing Reviews Marquee (Latest 15 Highlighted + Total Count + GitHub Discussions / CWS sync)
  const MAX_HIGHLIGHT = 15;
  const LOCAL_REVIEWS_KEY = "fdm_local_reviews_v1";
  const PREVIEW_REVIEWS = [
    {
      author: "Youssef M.",
      rating: 5,
      text: "The In/Out clip trimmer and Premiere Pro extension save me hours every week when grabbing B-roll.",
      source: "preview",
      sourceLabel: "Sample Preview",
      createdAt: "2026-12-15T10:00:00Z"
    },
    {
      author: "Sarah K.",
      rating: 5,
      text: "Finally a modern download manager that catches audio tracks on music sites and handles Facebook videos cleanly.",
      source: "preview",
      sourceLabel: "Sample Preview",
      createdAt: "2026-12-15T09:00:00Z"
    },
    {
      author: "Karim B.",
      rating: 5,
      text: "Super fast multi-threaded downloads and the automatic yt-dlp / gallery-dl updater works effortlessly.",
      source: "preview",
      sourceLabel: "Sample Preview",
      createdAt: "2026-12-15T08:00:00Z"
    }
  ];

  const reviewsTrack = document.getElementById("reviewsTrack");
  const totalCountEl = document.getElementById("reviewsTotalCount");
  const avgScoreEl = document.getElementById("reviewsAvgScore");
  const highlightNoteEl = document.getElementById("reviewsHighlightNote");
  const ghCountEl = document.getElementById("ghReviewCount");
  const cwsPillEl = document.getElementById("cwsPill");
  const cwsBadgeEl = document.getElementById("cwsReviewBadge");

  function loadLocalReviews() {
    try {
      const raw = localStorage.getItem(LOCAL_REVIEWS_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function saveLocalReview(item) {
    try {
      const current = loadLocalReviews();
      current.unshift(item);
      localStorage.setItem(LOCAL_REVIEWS_KEY, JSON.stringify(current.slice(0, MAX_HIGHLIGHT)));
    } catch {
      // Ignore storage quota / private mode issues
    }
  }

  function formatDate(iso) {
    if (!iso) return "";
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "";
    return d.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
  }

  function buildReviewCard(review) {
    const rating = Math.min(5, Math.max(1, Number(review.rating) || 5));
    const card = document.createElement("article");
    card.className = "card review-card";

    const top = document.createElement("div");
    top.className = "review-top";
    const stars = document.createElement("div");
    stars.className = "stars";
    stars.setAttribute("aria-label", `${rating} out of 5 stars`);
    stars.textContent = "★".repeat(rating) + "☆".repeat(5 - rating);
    const dateSpan = document.createElement("span");
    dateSpan.className = "review-date";
    dateSpan.textContent = formatDate(review.createdAt);
    top.append(stars, dateSpan);

    const body = document.createElement("p");
    body.className = "review-body";
    body.textContent = `“${review.text}”`;

    const footer = document.createElement("div");
    footer.className = "review-footer";

    const authorWrap = document.createElement("div");
    authorWrap.className = "review-author";

    if (review.avatarUrl) {
      const img = document.createElement("img");
      img.className = "review-avatar";
      img.src = review.avatarUrl;
      img.alt = review.author || "User";
      img.loading = "lazy";
      authorWrap.appendChild(img);
    } else {
      const avatar = document.createElement("div");
      avatar.className = "review-avatar";
      avatar.textContent = (review.author || "U").trim().charAt(0).toUpperCase();
      authorWrap.appendChild(avatar);
    }

    const name = document.createElement("span");
    name.className = "review-name";
    name.textContent = review.author || "Community User";
    authorWrap.appendChild(name);

    const sourceEl = review.url ? document.createElement("a") : document.createElement("span");
    sourceEl.className = review.source === "preview"
      ? "review-source review-source--preview"
      : "review-source";
    sourceEl.textContent = review.sourceLabel || "Community";
    if (review.url) {
      sourceEl.href = review.url;
      sourceEl.target = "_blank";
      sourceEl.rel = "noopener";
    }

    footer.append(authorWrap, sourceEl);
    card.append(top, body, footer);
    return card;
  }

  function renderReviews(payload) {
    if (!reviewsTrack) return;

    const syncedLatest = Array.isArray(payload?.latest) ? payload.latest : [];
    const syncedTotal = Number(payload?.totalCount) || 0;
    const syncedKeys = new Set(
      syncedLatest.map((r) => `${(r.text || "").trim().toLowerCase()}`)
    );
    const localReviews = loadLocalReviews().filter(
      (r) => !syncedKeys.has((r.text || "").trim().toLowerCase())
    );
    const realAndLocal = [...localReviews, ...syncedLatest];
    const hasVerified = realAndLocal.length > 0;

    // Highlight at most the latest 15 reviews
    const visibleReviews = (hasVerified ? realAndLocal : PREVIEW_REVIEWS).slice(0, MAX_HIGHLIGHT);
    const totalReviews = hasVerified ? syncedTotal + localReviews.length : 0;

    if (totalCountEl) {
      totalCountEl.textContent = String(totalReviews);
    }
    if (ghCountEl) {
      ghCountEl.textContent = String(Number(payload?.sources?.github) || 0);
    }

    const cwsCount = Number(payload?.sources?.chrome_web_store) || 0;
    if (cwsPillEl && cwsBadgeEl && (payload?.chromeExtensionUrl || cwsCount > 0)) {
      cwsBadgeEl.className = "source-count";
      cwsBadgeEl.textContent = String(cwsCount);
      if (payload.chromeExtensionUrl && cwsPillEl.tagName !== "A") {
        const link = document.createElement("a");
        link.id = "cwsPill";
        link.className = "summary-pill";
        link.href = payload.chromeExtensionUrl;
        link.target = "_blank";
        link.rel = "noopener";
        link.innerHTML = cwsPillEl.innerHTML;
        cwsPillEl.replaceWith(link);
      }
    }

    if (avgScoreEl && highlightNoteEl) {
      if (hasVerified) {
        const avg = payload?.averageRating && localReviews.length === 0
          ? Number(payload.averageRating).toFixed(1)
          : (realAndLocal.reduce((s, r) => s + (Number(r.rating) || 5), 0) / realAndLocal.length).toFixed(1);
        avgScoreEl.textContent = avg;
        highlightNoteEl.textContent = totalReviews > MAX_HIGHLIGHT
          ? `Highlighting Latest ${MAX_HIGHLIGHT} of ${totalReviews}`
          : `Showing ${visibleReviews.length} of ${totalReviews}`;
      } else {
        avgScoreEl.textContent = "—";
        highlightNoteEl.textContent = "Be the first to review on GitHub Discussions";
      }
    }

    // Fill group cleanly so even 1-3 cards span full viewport width without gaps during infinite scroll
    const groupCards = [...visibleReviews];
    while (groupCards.length < 4) {
      groupCards.push(...visibleReviews);
    }

    const buildGroup = (hidden) => {
      const group = document.createElement("div");
      group.className = "marquee-group";
      if (hidden) group.setAttribute("aria-hidden", "true");
      for (const rev of groupCards) {
        group.appendChild(buildReviewCard(rev));
      }
      return group;
    };

    reviewsTrack.replaceChildren(buildGroup(false), buildGroup(true));
    reviewsTrack.style.setProperty("--marquee-duration", `${Math.max(26, groupCards.length * 6)}s`);
  }

  let cachedReviewsPayload = null;
  renderReviews(null);

  fetch(`reviews.json?t=${Math.floor(Date.now() / 60000)}`)
    .then((res) => (res.ok ? res.json() : null))
    .then((data) => {
      if (data) {
        cachedReviewsPayload = data;
        renderReviews(data);
      }
    })
    .catch(() => {
      // Keep preview fallback silently offline / file://
    });

  // Review Form -> local instant preview + opens pre-filled GitHub Discussion
  const revForm = document.getElementById("reviewForm");
  const revStatus = document.getElementById("revStatus");
  if (revForm) {
    revForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const name = document.getElementById("revName").value.trim() || "Anonymous";
      const starsCount = Math.min(5, Math.max(1, Number(document.getElementById("revStars").value) || 5));
      const text = document.getElementById("revText").value.trim();
      if (!text) return;

      saveLocalReview({
        author: name,
        rating: starsCount,
        text,
        source: "github",
        sourceLabel: "Pending GitHub Sync",
        createdAt: new Date().toISOString()
      });
      renderReviews(cachedReviewsPayload);

      const starStr = "★".repeat(starsCount);
      const discTitle = encodeURIComponent(`[Review] ${starStr} — ${name}`);
      const discBody = encodeURIComponent(`Rating: ${starsCount}/5\n\n${text}`);
      const discUrl = `https://github.com/filedownloadmanager/filedownloadmanager.github.io/discussions/new?category=general&title=${discTitle}&body=${discBody}`;
      window.open(discUrl, "_blank", "noopener");

      if (revStatus) {
        revStatus.textContent = "Preview added above! Submit the opened GitHub Discussion tab to publish it for everyone.";
      }
      revForm.reset();
    });
  }
})();
