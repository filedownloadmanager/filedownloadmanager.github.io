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

  // ---- Interactive Live App Preview (Desktop & Android/Mobile) ----
  const lpWindow = document.getElementById("lpWindow");
  const lpCaptureView = document.getElementById("lpCaptureView");
  const lpThemeBtn = document.getElementById("lpThemeBtn");
  const lpCatsEl = document.getElementById("lpCategories");
  const lpRowsEl = document.getElementById("lpRows");
  const lpAddBar = document.getElementById("lpAddBar");
  const lpUrlInput = document.getElementById("lpUrlInput");
  const lpAddCancel = document.getElementById("lpAddCancel");
  const lpOverlay = document.getElementById("lpOverlay");
  const lpStatusLeft = document.getElementById("lpStatusLeft");
  const lpStatusRight = document.getElementById("lpStatusRight");
  const lpBtnResume = document.getElementById("lpBtnResume");
  const lpBtnStop = document.getElementById("lpBtnStop");
  const lpBtnDelete = document.getElementById("lpBtnDelete");

  if (lpWindow && lpCatsEl && lpRowsEl) {
    const LP_CATS = [
      { id: "all", label: "All Downloads", icon: "📁" },
      { id: "compressed", label: "Compressed", icon: "🗜" },
      { id: "documents", label: "Documents", icon: "📄" },
      { id: "music", label: "Music", icon: "🎵" },
      { id: "programs", label: "Programs", icon: "⚙️" },
      { id: "video", label: "Video", icon: "🎬" },
      { id: "torrents", label: "Torrents", icon: "🧲" },
      { id: "unfinished", label: "Unfinished", icon: "⏬" },
      { id: "finished", label: "Finished", icon: "✅" }
    ];

    let lpItems = [
      { id: 1, source: "Web", name: "ubuntu-26.04-desktop-amd64.iso", size: "6.00 GB", pct: 24.5, state: "downloading", rate: "4.12 MB/s", cat: "programs" },
      { id: 2, source: "Web", name: "big-buck-bunny-1080p.mp4", size: "180.0 MB", pct: 100, state: "complete", rate: "", cat: "video" },
      { id: 3, source: "Web", name: "project-report-2026.pdf", size: "4.00 MB", pct: 100, state: "complete", rate: "", cat: "documents" },
      { id: 4, source: "Web", name: "holiday-photos.zip", size: "64.0 MB", pct: 100, state: "complete", rate: "", cat: "compressed" },
      { id: 5, source: "Web", name: "podcast-episode-42.mp3", size: "38.0 MB", pct: 100, state: "complete", rate: "", cat: "music" },
      { id: 6, source: "Torrent", name: "archlinux-2026-x86_64.iso", size: "1.12 GB", pct: 62.0, state: "paused", rate: "Paused", cat: "torrents" }
    ];
    let lpCat = "all";
    let lpSelected = 1;
    let lpNextId = 7;

    // Default to Android/Mobile view automatically on phone screens
    if (window.innerWidth <= 760) {
      lpWindow.setAttribute("data-view", "mobile");
      document.querySelectorAll("[data-lp-view]").forEach((b) => {
        b.classList.toggle("active", b.getAttribute("data-lp-view") === "mobile");
      });
    }

    const filterItems = (cat) => lpItems.filter((it) => {
      if (cat === "all") return true;
      if (cat === "unfinished") return it.state !== "complete";
      if (cat === "finished") return it.state === "complete";
      return it.cat === cat;
    });

    function syncToolbarButtons() {
      const sel = lpItems.find((x) => x.id === lpSelected);
      if (lpBtnResume) lpBtnResume.disabled = !sel || sel.state === "downloading" || sel.state === "complete";
      if (lpBtnStop) lpBtnStop.disabled = !sel || sel.state !== "downloading";
      if (lpBtnDelete) lpBtnDelete.disabled = !sel;
    }

    function renderLivePreview() {
      lpCatsEl.replaceChildren();
      for (const c of LP_CATS) {
        const count = filterItems(c.id).length;
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `fdm-cat-btn${lpCat === c.id ? " active" : ""}`;
        const left = document.createElement("span");
        left.textContent = `${c.icon} ${c.label}`;
        const cnt = document.createElement("span");
        cnt.className = "fdm-cat-count";
        cnt.textContent = `(${count})`;
        btn.append(left, cnt);
        btn.addEventListener("click", () => {
          lpCat = c.id;
          renderLivePreview();
        });
        lpCatsEl.appendChild(btn);
      }

      const shown = filterItems(lpCat);
      lpRowsEl.replaceChildren();
      if (shown.length === 0) {
        const empty = document.createElement("div");
        empty.style.cssText = "padding:32px;text-align:center;color:var(--fdm-muted);font-size:0.84rem;";
        empty.textContent = "No items in this category. Click Add URL above to try downloading!";
        lpRowsEl.appendChild(empty);
      } else {
        for (const it of shown) {
          const row = document.createElement("div");
          row.className = `fdm-row${lpSelected === it.id ? " selected" : ""}`;
          row.addEventListener("click", () => {
            lpSelected = it.id;
            renderLivePreview();
          });

          const srcWrap = document.createElement("div");
          const srcChip = document.createElement("span");
          srcChip.className = `fdm-source-chip${it.source === "Torrent" ? " torrent" : ""}`;
          srcChip.textContent = it.source;
          srcWrap.appendChild(srcChip);

          const nameWrap = document.createElement("div");
          nameWrap.className = "fdm-fname";
          nameWrap.textContent = it.name;
          if (it.state !== "complete") {
            const track = document.createElement("div");
            track.className = "fdm-prog-track";
            const fill = document.createElement("div");
            fill.className = "fdm-prog-fill";
            fill.style.width = `${Math.min(100, it.pct).toFixed(1)}%`;
            track.appendChild(fill);
            nameWrap.appendChild(track);
          }

          const size = document.createElement("div");
          size.textContent = it.size;

          const status = document.createElement("div");
          status.textContent = it.state === "complete"
            ? "Complete"
            : it.state === "paused"
              ? `${it.pct.toFixed(1)}% (Paused)`
              : `${it.pct.toFixed(1)}%`;

          const rate = document.createElement("div");
          rate.textContent = it.state === "downloading" ? it.rate : (it.state === "paused" ? "Paused" : "Done");

          row.append(srcWrap, nameWrap, size, status, rate);
          lpRowsEl.appendChild(row);
        }
      }

      const active = lpItems.filter((x) => x.state === "downloading");
      if (lpStatusLeft) lpStatusLeft.textContent = `${shown.length} downloads`;
      if (lpStatusRight) {
        lpStatusRight.textContent = active.length
          ? `${active.length} downloading, ${(active.length * 4.12).toFixed(2)} MB/sec`
          : "Queue idle";
      }
      syncToolbarButtons();
    }

    function openPreviewOverlay(kind) {
      if (!lpOverlay) return;
      lpOverlay.replaceChildren();
      const card = document.createElement("div");
      card.className = "fdm-modal-card";
      const head = document.createElement("div");
      head.className = "fdm-modal-head";
      const title = document.createElement("span");
      const closeBtn = document.createElement("button");
      closeBtn.type = "button";
      closeBtn.className = "lp-toggle";
      closeBtn.textContent = "✕ Close";
      closeBtn.addEventListener("click", () => { lpOverlay.hidden = true; });
      head.append(title, closeBtn);
      card.appendChild(head);

      const rows = kind === "options"
        ? [
            ["Max Connections", "16x Dynamic"],
            ["Appearance", lpWindow.classList.contains("fdm-dark") ? "Dark Theme" : "Light Theme"],
            ["Browser Capture", "Chrome + Video / Audio Sniffer"],
            ["Auto Updater", "yt-dlp & gallery-dl Auto-Check"]
          ]
        : [
            ["📁 Main download queue", "Daily at 11:00 PM"],
            ["📁 Synchronization queue", "Every 6 hours"],
            ["🛡️ Download limits", "Unlimited (16x)"]
          ];
      title.textContent = kind === "options" ? "⚙ Settings Preview" : "🕒 Scheduler Preview";
      for (const [k, v] of rows) {
        const r = document.createElement("div");
        r.className = "fdm-modal-row";
        const lk = document.createElement("span");
        lk.textContent = k;
        const lv = document.createElement("strong");
        lv.textContent = v;
        r.append(lk, lv);
        card.appendChild(r);
      }
      lpOverlay.appendChild(card);
      lpOverlay.hidden = false;
    }

    if (lpOverlay) {
      lpOverlay.addEventListener("click", (e) => {
        if (e.target === lpOverlay) lpOverlay.hidden = true;
      });
    }

    document.querySelectorAll("[data-lp-view]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const mode = btn.getAttribute("data-lp-view");
        document.querySelectorAll("[data-lp-view]").forEach((b) => b.classList.toggle("active", b === btn));
        if (mode === "capture") {
          lpWindow.hidden = true;
          if (lpCaptureView) lpCaptureView.hidden = false;
        } else {
          if (lpCaptureView) lpCaptureView.hidden = true;
          lpWindow.hidden = false;
          lpWindow.setAttribute("data-view", mode);
        }
      });
    });

    const togglePreviewTheme = () => {
      const isDark = lpWindow.classList.toggle("fdm-dark");
      lpWindow.classList.toggle("fdm-light", !isDark);
      if (lpThemeBtn) lpThemeBtn.textContent = isDark ? "🌙 Dark" : "☀️ Light";
    };
    if (lpThemeBtn) lpThemeBtn.addEventListener("click", togglePreviewTheme);

    document.querySelectorAll("[data-lp-action]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const act = btn.getAttribute("data-lp-action");
        if (act === "add-url" && lpAddBar) {
          lpAddBar.hidden = !lpAddBar.hidden;
          if (!lpAddBar.hidden && lpUrlInput) lpUrlInput.focus();
        } else if (act === "add-torrent") {
          const id = lpNextId++;
          lpItems.unshift({ id, source: "Torrent", name: `fedora-workstation-${id}.torrent`, size: "2.10 GB", pct: 8.0, state: "downloading", rate: "6.45 MB/s", cat: "torrents" });
          lpSelected = id;
          renderLivePreview();
        } else if (act === "resume") {
          const it = lpItems.find((x) => x.id === lpSelected);
          if (it && it.state !== "complete") {
            it.state = "downloading";
            it.rate = "4.85 MB/s";
          }
          renderLivePreview();
        } else if (act === "stop") {
          const it = lpItems.find((x) => x.id === lpSelected);
          if (it && it.state === "downloading") {
            it.state = "paused";
            it.rate = "Paused";
          }
          renderLivePreview();
        } else if (act === "stop-all") {
          lpItems.forEach((x) => { if (x.state === "downloading") { x.state = "paused"; x.rate = "Paused"; } });
          renderLivePreview();
        } else if (act === "start-queue") {
          lpItems.forEach((x) => { if (x.state === "paused") { x.state = "downloading"; x.rate = "5.20 MB/s"; } });
          renderLivePreview();
        } else if (act === "delete") {
          lpItems = lpItems.filter((x) => x.id !== lpSelected);
          lpSelected = lpItems[0]?.id || 0;
          renderLivePreview();
        } else if (act === "options" || act === "scheduler") {
          openPreviewOverlay(act);
        } else if (act === "theme") {
          togglePreviewTheme();
        }
      });
    });

    if (lpAddBar && lpUrlInput) {
      lpAddBar.addEventListener("submit", (e) => {
        e.preventDefault();
        const raw = lpUrlInput.value.trim();
        const fname = raw.split("/").pop()?.split("?")[0] || `download-${lpNextId}.mp4`;
        const id = lpNextId++;
        lpItems.unshift({ id, source: "Web", name: fname, size: "142.0 MB", pct: 4.0, state: "downloading", rate: "7.80 MB/s", cat: "video" });
        lpSelected = id;
        lpAddBar.hidden = true;
        renderLivePreview();
      });
    }
    if (lpAddCancel && lpAddBar) {
      lpAddCancel.addEventListener("click", () => { lpAddBar.hidden = true; });
    }

    document.querySelectorAll("[data-lp-toast]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (lpStatusRight) {
          lpStatusRight.textContent = btn.getAttribute("data-lp-toast") || "";
        }
      });
    });

    renderLivePreview();
    setInterval(() => {
      let changed = false;
      for (const it of lpItems) {
        if (it.state === "downloading") {
          it.pct = Math.min(100, it.pct + 1.4);
          if (it.pct >= 100) {
            it.state = "complete";
            it.rate = "";
          }
          changed = true;
        }
      }
      if (changed && !lpWindow.hidden) renderLivePreview();
    }, 900);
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
