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
      const url = `https://github.com/filedownloadmanager/file-download-manager/issues/new?title=${title}&body=${body}`;
      window.open(url, "_blank", "noopener");
      document.getElementById("sugStatus").textContent = "Opening GitHub to submit your suggestion...";
    });
  }

  // Local interactive Review / Rating cards
  const revForm = document.getElementById("reviewForm");
  const revGrid = document.getElementById("reviewsGrid");
  if (revForm && revGrid) {
    revForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const name = document.getElementById("revName").value.trim() || "Anonymous";
      const starsCount = Number(document.getElementById("revStars").value) || 5;
      const text = document.getElementById("revText").value.trim();
      if (!text) return;
      const card = document.createElement("div");
      card.className = "card";
      const stars = "★".repeat(starsCount) + "☆".repeat(5 - starsCount);
      card.innerHTML = `<div class="stars">${stars}</div><h3></h3><p></p>`;
      card.querySelector("h3").textContent = name;
      card.querySelector("p").textContent = text;
      revGrid.prepend(card);
      revForm.reset();
    });
  }
})();
