import fs from "node:fs";
import path from "node:path";

const rootDir = process.cwd();
const configPath = path.join(rootDir, "reviews-config.json");
const outPath = path.join(rootDir, "reviews.json");

const config = JSON.parse(fs.readFileSync(configPath, "utf8"));
const owner = config.githubOwner || "filedownloadmanager";
const repo = config.githubRepo || "filedownloadmanager.github.io";
const maxHighlight = Number(config.maxHighlight) || 15;
const chromeExtensionId = (config.chromeExtensionId || "").trim();
const chromeExtensionUrl = (config.chromeExtensionUrl || "").trim() ||
  (chromeExtensionId ? `https://chromewebstore.google.com/detail/${chromeExtensionId}` : "");

function parseRating(title, body) {
  const combined = `${title || ""}\n${body || ""}`;
  const numMatch = combined.match(/(?:rating|score|stars?)\s*[:\-]\s*([1-5])(?:\s*\/\s*5)?/i) ||
    combined.match(/\b([1-5])\s*\/\s*5\b/);
  if (numMatch) {
    return Math.min(5, Math.max(1, Number(numMatch[1])));
  }
  const starMatch = combined.match(/★+/);
  if (starMatch) {
    return Math.min(5, Math.max(1, starMatch[0].length));
  }
  return 5;
}

function cleanReviewBody(body) {
  const lines = String(body || "")
    .replace(/\r\n/g, "\n")
    .split("\n")
    .filter((line) => !/^\s*(?:rating|score|stars?)\s*[:\-]/i.test(line))
    .join(" ")
    .replace(/\[review\]/gi, "")
    .replace(/\s+/g, " ")
    .trim();
  return lines.slice(0, 280);
}

function isReviewDiscussion(node) {
  const slug = (node.category?.slug || "").toLowerCase();
  if (slug === "reviews" || slug === "show-and-tell") return true;
  const title = node.title || "";
  const body = node.body || "";
  return /\[review\]/i.test(title) ||
    /^\s*(?:rating|score|stars?)\s*[:\-]\s*[1-5]/im.test(body) ||
    /★{1,5}/.test(title);
}

async function fetchGitHubReviews() {
  const token = process.env.GITHUB_TOKEN;
  if (!token) {
    console.warn("GITHUB_TOKEN missing; skipping GitHub Discussions fetch.");
    return [];
  }

  const query = `
    query($owner: String!, $repo: String!, $after: String) {
      repository(owner: $owner, name: $repo) {
        discussions(first: 100, after: $after, orderBy: { field: CREATED_AT, direction: DESC }) {
          pageInfo { hasNextPage endCursor }
          nodes {
            id
            title
            body
            url
            createdAt
            category { slug name }
            author { login avatarUrl }
          }
        }
      }
    }
  `;

  const items = [];
  let after = null;
  let hasNextPage = true;

  while (hasNextPage) {
    const res = await fetch("https://api.github.com/graphql", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        "User-Agent": "fdm-reviews-sync"
      },
      body: JSON.stringify({ query, variables: { owner, repo, after } })
    });

    if (!res.ok) {
      throw new Error(`GitHub GraphQL error ${res.status}: ${await res.text()}`);
    }

    const payload = await res.json();
    if (payload.errors) {
      throw new Error(`GitHub GraphQL returned errors: ${JSON.stringify(payload.errors)}`);
    }

    const conn = payload.data?.repository?.discussions;
    if (!conn) break;

    for (const node of conn.nodes || []) {
      if (!isReviewDiscussion(node)) continue;
      const text = cleanReviewBody(node.body) || node.title.replace(/\[review\]/gi, "").trim();
      if (!text) continue;
      items.push({
        id: `gh-${node.id}`,
        author: node.author?.login || "GitHub User",
        avatarUrl: node.author?.avatarUrl || "",
        rating: parseRating(node.title, node.body),
        text,
        source: "github",
        sourceLabel: "GitHub Discussions",
        url: node.url,
        createdAt: node.createdAt
      });
    }

    hasNextPage = Boolean(conn.pageInfo?.hasNextPage);
    after = conn.pageInfo?.endCursor || null;
  }

  return items;
}

async function fetchChromeWebStoreReviews() {
  if (!chromeExtensionId) return [];

  // Ready hook for Chrome Web Store reviews once the extension ID is published.
  // Fails gracefully so GitHub Discussions reviews still sync cleanly if CWS format changes.
  try {
    const url = `https://chromewebstore.google.com/detail/${encodeURIComponent(chromeExtensionId)}/reviews`;
    const res = await fetch(url, {
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
        "Accept-Language": "en-US,en;q=0.9"
      }
    });
    if (!res.ok) return [];
    const html = await res.text();

    const reviews = [];
    const ldMatches = html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/gi);
    for (const match of ldMatches) {
      try {
        const data = JSON.parse(match[1]);
        const list = Array.isArray(data.review) ? data.review : [];
        for (let i = 0; i < list.length; i++) {
          const r = list[i];
          const text = String(r.reviewBody || "").trim();
          if (!text) continue;
          reviews.push({
            id: `cws-${i}-${r.datePublished || "0"}`,
            author: r.author?.name || "Chrome User",
            avatarUrl: "",
            rating: Math.min(5, Math.max(1, Number(r.reviewRating?.ratingValue) || 5)),
            text: text.slice(0, 280),
            source: "chrome_web_store",
            sourceLabel: "Chrome Web Store",
            url: chromeExtensionUrl || url,
            createdAt: r.datePublished || new Date().toISOString()
          });
        }
      } catch {
        // Ignore non-JSON-LD blocks
      }
    }
    return reviews;
  } catch (err) {
    console.warn("Chrome Web Store review sync skipped:", err.message);
    return [];
  }
}

async function main() {
  const [ghReviews, cwsReviews] = await Promise.all([
    fetchGitHubReviews(),
    fetchChromeWebStoreReviews()
  ]);

  const all = [...ghReviews, ...cwsReviews].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );

  const totalCount = all.length;
  const averageRating = totalCount
    ? Number((all.reduce((sum, r) => sum + r.rating, 0) / totalCount).toFixed(1))
    : 0;

  const output = {
    updatedAt: new Date().toISOString(),
    totalCount,
    maxHighlight,
    averageRating,
    sources: {
      github: ghReviews.length,
      chrome_web_store: cwsReviews.length
    },
    chromeExtensionUrl,
    latest: all.slice(0, maxHighlight)
  };

  fs.writeFileSync(outPath, JSON.stringify(output, null, 2) + "\n", "utf8");
  console.log(`Synced ${totalCount} total reviews (highlighting latest ${output.latest.length}).`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
