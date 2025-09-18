"use client";

import React, { useEffect, useMemo, useState } from "react";

/**
 * AI Business Name Generator - single-file page.tsx
 * - No external packages
 * - TypeScript
 * - Works entirely client-side
 */

/* ---------------------------
   Helper data & types
   --------------------------- */
type Tone = "modern" | "classic" | "playful" | "professional" | "tech";
type Pattern =
  | "prefix-keyword"
  | "keyword-suffix"
  | "compound"
  | "portmanteau"
  | "two-word";

/* small vocab lists for generation */
const ADJECTIVES = [
  "Blue",
  "Bright",
  "Quantum",
  "Smart",
  "Rapid",
  "Nova",
  "Prime",
  "Clear",
  "Urban",
  "Happy",
  "Apex",
  "Core",
  "True",
  "Fresh",
];

const PREFIXES = [
  "Hyper",
  "Neo",
  "Eco",
  "Omni",
  "Auto",
  "Ultra",
  "Meta",
  "Intra",
  "Pro",
  "Next",
];

const SUFFIXES = [
  "Labs",
  "Works",
  "Hub",
  "Forge",
  "Studio",
  "Solutions",
  "Systems",
  "Flow",
  "Nest",
  "Collective",
];

const INDUSTRY_HINTS: Record<string, string[]> = {
  default: ["Tech", "Business", "Creative", "Service"],
  tech: ["Labs", "AI", "Cloud", "Network"],
  food: ["Kitchen", "Bites", "Plate", "Fresh"],
  fashion: ["Style", "Wear", "Couture", "Threads"],
  health: ["Care", "Well", "Clinic", "Fit"],
  finance: ["Capital", "Fund", "Ledger", "Pay"],
};

/* ---------------------------
   Utility functions
   --------------------------- */

function sanitizeWord(w?: string) {
  if (!w) return "";
  return w
    .trim()
    .replace(/[^\p{L}\p{N}\s-]/gu, "")
    .replace(/\s+/g, "-")
    .toLowerCase();
}

/** Capitalize nicely for display */
function titleCase(s: string) {
  return s
    .split(/[\s-]+/)
    .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
    .join(" ");
}

/** simple portmanteau: take first half of a and second half of b */
function portmanteau(a: string, b: string) {
  if (!a || !b) return a + b;
  const midA = Math.ceil(a.length / 2);
  const midB = Math.floor(b.length / 2);
  return (a.slice(0, midA) + b.slice(midB)).toLowerCase();
}

/** shuffle and return new array */
function shuffle<T>(arr: T[]) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/* ---------------------------
   Core generator
   --------------------------- */

function generateNames({
  seedKeyword,
  industry,
  tone,
  count,
  patterns,
}: {
  seedKeyword: string;
  industry: string;
  tone: Tone;
  count: number;
  patterns: Pattern[];
}) {
  const out: string[] = [];
  const kw = sanitizeWord(seedKeyword).replace(/-/g, " ");
  const kwParts = kw ? kw.split(/\s+/) : [];
  const base = kwParts[0] || "";

  const adjectives = [
    ...ADJECTIVES,
    ...(INDUSTRY_HINTS[industry?.toLowerCase()] || []),
  ];

  const prefixes = [...PREFIXES];
  const suffixes = [...SUFFIXES];

  // tone tweaks
  let adjectiveBias = 0;
  if (tone === "modern") adjectiveBias = 1;
  if (tone === "classic") adjectiveBias = -1;
  if (tone === "playful") adjectiveBias = 2;
  if (tone === "professional") adjectiveBias = -2;
  if (tone === "tech") adjectiveBias = 2;

  // safe word creation helpers
  const maybeAdjective = () =>
    adjectives[Math.floor(Math.random() * adjectives.length)];
  const maybePrefix = () => prefixes[Math.floor(Math.random() * prefixes.length)];
  const maybeSuffix = () => suffixes[Math.floor(Math.random() * suffixes.length)];
  const maybeKwPart = () =>
    kwParts[Math.floor(Math.random() * Math.max(1, kwParts.length))] || base;

  const tried = new Set<string>();
  let attempts = 0;

  while (out.length < count && attempts < count * 12) {
    attempts++;
    const pattern = patterns[Math.floor(Math.random() * patterns.length)];

    let candidate = "";
    switch (pattern) {
      case "prefix-keyword": {
        const p = maybePrefix();
        const k = base || maybeAdjective();
        candidate = `${p}${k}`;
        break;
      }
      case "keyword-suffix": {
        const s = maybeSuffix();
        const k = base || maybeAdjective();
        candidate = `${k}${s}`;
        break;
      }
      case "compound": {
        const a =
          adjectiveBias > 0
            ? maybeAdjective()
            : maybeKwPart() || maybeAdjective();
        const b = maybeKwPart() || maybeSuffix();
        candidate = `${a} ${b}`;
        break;
      }
      case "portmanteau": {
        const a = base || maybeAdjective();
        const b = maybeKwPart() || maybeSuffix();
        candidate = portmanteau(a.replace(/\s+/g, ""), b.replace(/\s+/g, ""));
        break;
      }
      case "two-word": {
        const a = maybeAdjective();
        const b = maybeKwPart() || maybeSuffix();
        candidate = `${a} ${b}`;
        break;
      }
      default:
        candidate = `${maybeAdjective()} ${maybeKwPart()}`;
    }

    // clean candidate
    candidate = candidate.replace(/\s+/g, " ").trim();
    const display = titleCase(candidate.replace(/[-_]+/g, " "));
    if (tried.has(display)) continue;
    tried.add(display);

    // small filters to keep quality
    if (display.length < 2 || display.length > 40) continue;
    // avoid duplicate words like "Tech Tech"
    const tokens = display.toLowerCase().split(/\s+/);
    if (tokens.length >= 2 && tokens[0] === tokens[1]) continue;

    out.push(display);
  }

  return out.slice(0, count);
}

/* ---------------------------
   React Component
   --------------------------- */

export default function Page() {
  const [keyword, setKeyword] = useState("");
  const [industry, setIndustry] = useState("default");
  const [tone, setTone] = useState<Tone>("modern");
  const [count, setCount] = useState<number>(8);
  const [patterns, setPatterns] = useState<Pattern[]>(
    ["prefix-keyword", "keyword-suffix", "compound", "portmanteau", "two-word"]
  );
  const [results, setResults] = useState<string[]>([]);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [seed, setSeed] = useState<number>(Date.now());

  useEffect(() => {
    // load favorites from localStorage
    try {
      const raw = localStorage.getItem("ai-name-favs");
      if (raw) setFavorites(JSON.parse(raw));
    } catch {}
  }, []);

  useEffect(() => {
    // persist favorites
    try {
      localStorage.setItem("ai-name-favs", JSON.stringify(favorites));
    } catch {}
  }, [favorites]);

  const generate = (useNewSeed = true) => {
    if (useNewSeed) setSeed(Date.now());
    // small deterministic shuffle by seed (not strong RNG)
    const rng = (s: number) => {
      let t = s % 2147483647;
      return () => {
        t = (t * 16807) % 2147483647;
        return (t - 1) / 2147483646;
      };
    };
    const r = rng(seed);
    // temporarily randomize some lists based on seed
    const _ADJ = shuffle(ADJECTIVES).sort(() => r() - 0.5);
    const _PFX = shuffle(PREFIXES).sort(() => r() - 0.5);

    const names = generateNames({
      seedKeyword: keyword,
      industry,
      tone,
      count,
      patterns,
    });

    setResults(names);
  };

  useEffect(() => {
    // initial generation
    generate(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const toggleFavorite = (name: string) => {
    setFavorites((prev) =>
      prev.includes(name) ? prev.filter((p) => p !== name) : [name, ...prev]
    );
  };

  const copyText = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      alert(`Copied: ${text}`);
    } catch {
      // fallback
      const ta = document.createElement("textarea");
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
      alert(`Copied: ${text}`);
    }
  };

  const clearFavorites = () => {
    if (!confirm("Are you sure you want to clear favorites?")) return;
    setFavorites([]);
  };

  return (
    <main style={{ fontFamily: "Inter, system-ui, sans-serif", padding: 24 }}>
      <div
        style={{
          maxWidth: 980,
          margin: "0 auto",
          background: "#fff",
          borderRadius: 12,
          padding: 20,
          boxShadow: "0 6px 18px rgba(0,0,0,0.06)",
        }}
      >
        <h1 style={{ margin: 0, fontSize: 22 }}>AI Business Name Generator</h1>
        <p style={{ marginTop: 8, color: "#444" }}>
          Simple, fast name suggestions — paste a keyword, pick an industry & tone,
          and press Generate. (No external APIs; runs in your browser.)
        </p>

        <section style={{ display: "grid", gap: 12, marginTop: 16 }}>
          <label>
            Keyword (optional):
            <input
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="e.g., coffee, crypto, fitness"
              style={{
                width: "100%",
                padding: "8px 10px",
                marginTop: 6,
                borderRadius: 8,
                border: "1px solid #ddd",
              }}
            />
          </label>

          <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
            <label style={{ flex: 1, minWidth: 160 }}>
              Industry:
              <select
                value={industry}
                onChange={(e) => setIndustry(e.target.value)}
                style={{
                  width: "100%",
                  padding: "8px 10px",
                  marginTop: 6,
                  borderRadius: 8,
                  border: "1px solid #ddd",
                }}
              >
                <option value="default">General</option>
                <option value="tech">Tech</option>
                <option value="food">Food</option>
                <option value="fashion">Fashion</option>
                <option value="health">Health</option>
                <option value="finance">Finance</option>
              </select>
            </label>

            <label style={{ minWidth: 160 }}>
              Tone:
              <select
                value={tone}
                onChange={(e) => setTone(e.target.value as Tone)}
                style={{
                  width: "100%",
                  padding: "8px 10px",
                  marginTop: 6,
                  borderRadius: 8,
                  border: "1px solid #ddd",
                }}
              >
                <option value="modern">Modern</option>
                <option value="tech">Tech</option>
                <option value="classic">Classic</option>
                <option value="playful">Playful</option>
                <option value="professional">Professional</option>
              </select>
            </label>

            <label style={{ minWidth: 120 }}>
              # Suggestions:
              <input
                type="number"
                value={count}
                min={3}
                max={24}
                onChange={(e) => setCount(Math.max(3, Math.min(24, Number(e.target.value || 8))))}
                style={{
                  width: "100%",
                  padding: "8px 10px",
                  marginTop: 6,
                  borderRadius: 8,
                  border: "1px solid #ddd",
                }}
              />
            </label>
          </div>

          <div style={{ display: "flex", gap: 8 }}>
            <button
              onClick={() => generate(true)}
              style={{
                padding: "10px 14px",
                borderRadius: 8,
                border: "none",
                cursor: "pointer",
                background: "#0366d6",
                color: "#fff",
              }}
            >
              Generate
            </button>
            <button
              onClick={() => {
                setKeyword("");
                setIndustry("default");
                setTone("modern");
                setCount(8);
                setResults([]);
              }}
              style={{
                padding: "10px 14px",
                borderRadius: 8,
                border: "1px solid #ddd",
                background: "#fff",
                cursor: "pointer",
              }}
            >
              Reset
            </button>

            <div style={{ marginLeft: "auto", display: "flex", gap: 8 }}>
              <button
                onClick={() => {
                  const txt = results.join("\n");
                  copyText(txt);
                }}
                title="Copy all results"
                style={{
                  padding: "8px 12px",
                  borderRadius: 8,
                  border: "1px solid #ddd",
                  background: "#fff",
                  cursor: "pointer",
                }}
              >
                Copy All
              </button>
            </div>
          </div>
        </section>

        <hr style={{ margin: "18px 0", border: "none", borderTop: "1px solid #f0f0f0" }} />

        <section>
          <h2 style={{ margin: "0 0 8px 0", fontSize: 16 }}>Suggestions</h2>

          <div style={{ display: "grid", gap: 10 }}>
            {results.length === 0 && <div style={{ color: "#666" }}>No suggestions yet.</div>}

            {results.map((r) => (
              <div
                key={r}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 12,
                  padding: "10px",
                  borderRadius: 8,
                  border: "1px solid #f0f0f0",
                }}
              >
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 600 }}>{r}</div>
                  <div style={{ fontSize: 12, color: "#666" }}>
                    {sanitizeWord(r).replace(/-/g, "")}.com (suggestion)
                  </div>
                </div>

                <div style={{ display: "flex", gap: 8 }}>
                  <button
                    onClick={() => copyText(r)}
                    style={{
                      padding: "6px 10px",
                      borderRadius: 8,
                      border: "1px solid #ddd",
                      background: "#fff",
                      cursor: "pointer",
                    }}
                  >
                    Copy
                  </button>

                  <button
                    onClick={() => toggleFavorite(r)}
                    style={{
                      padding: "6px 10px",
                      borderRadius: 8,
                      border: favorites.includes(r) ? "1px solid #0366d6" : "1px solid #ddd",
                      background: favorites.includes(r) ? "#e6f0ff" : "#fff",
                      color: favorites.includes(r) ? "#0366d6" : "#333",
                      cursor: "pointer",
                    }}
                  >
                    {favorites.includes(r) ? "Saved" : "Save"}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>

        <hr style={{ margin: "18px 0", border: "none", borderTop: "1px solid #f0f0f0" }} />

        <section>
          <h2 style={{ margin: "0 0 8px 0", fontSize: 16 }}>Favorites ({favorites.length})</h2>
          {favorites.length === 0 ? (
            <div style={{ color: "#666" }}>No favorites yet — save names you like.</div>
          ) : (
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              {favorites.map((f) => (
                <div
                  key={f}
                  style={{
                    padding: "8px 10px",
                    borderRadius: 8,
                    border: "1px solid #ddd",
                    background: "#fafafa",
                    display: "flex",
                    gap: 8,
                    alignItems: "center",
                  }}
                >
                  <div style={{ fontWeight: 600 }}>{f}</div>
                  <div style={{ display: "flex", gap: 6 }}>
                    <button
                      onClick={() => copyText(f)}
                      style={{
                        padding: "6px",
                        borderRadius: 6,
                        border: "1px solid #ddd",
                        background: "#fff",
                        cursor: "pointer",
                      }}
                    >
                      Copy
                    </button>
                    <button
                      onClick={() => toggleFavorite(f)}
                      style={{
                        padding: "6px",
                        borderRadius: 6,
                        border: "1px solid #ddd",
                        background: "#fff",
                        cursor: "pointer",
                      }}
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {favorites.length > 0 && (
            <div style={{ marginTop: 10 }}>
              <button
                onClick={clearFavorites}
                style={{
                  padding: "8px 12px",
                  borderRadius: 8,
                  border: "1px solid #ddd",
                  background: "#fff",
                  cursor: "pointer",
                }}
              >
                Clear Favorites
              </button>
            </div>
          )}
        </section>

        <footer style={{ marginTop: 18, fontSize: 12, color: "#666" }}>
          Tip: try short keywords (1–2 words) and switch tones for different styles.
        </footer>
      </div>
    </main>
  );
}
