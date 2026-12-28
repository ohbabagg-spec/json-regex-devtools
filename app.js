(() => {
  // Tab switching
  document.querySelectorAll(".tab").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".tab").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      document.querySelectorAll(".panel").forEach((p) => p.classList.add("hidden"));
      document.getElementById(`tab-${btn.dataset.tab}`).classList.remove("hidden");
    });
  });

  // --- JSON Studio ---
  const jsonInput = document.getElementById("jsonInput");
  const jsonOutput = document.getElementById("jsonOutput");
  const jsonStatus = document.getElementById("jsonStatus");
  const jsonMeta = document.getElementById("jsonMeta");

  function sortDeep(value) {
    if (Array.isArray(value)) return value.map(sortDeep);
    if (value && typeof value === "object") {
      return Object.keys(value).sort().reduce((acc, k) => {
        acc[k] = sortDeep(value[k]);
        return acc;
      }, {});
    }
    return value;
  }

  function processJson(mode) {
    try {
      const parsed = JSON.parse(jsonInput.value);
      const result = mode === "sort"
        ? JSON.stringify(sortDeep(parsed), null, 2)
        : mode === "min"
          ? JSON.stringify(parsed)
          : JSON.stringify(parsed, null, 2);
      jsonOutput.value = result;
      jsonStatus.textContent = "Valid JSON";
      jsonStatus.className = "status ok";
      jsonMeta.textContent = `(${result.length} bytes)`;
    } catch (err) {
      jsonOutput.value = "";
      jsonStatus.textContent = `Error: ${err.message}`;
      jsonStatus.className = "status err";
      jsonMeta.textContent = "";
    }
  }

  document.getElementById("fmtBtn").addEventListener("click", () => processJson("format"));
  document.getElementById("minBtn").addEventListener("click", () => processJson("min"));
  document.getElementById("sortBtn").addEventListener("click", () => processJson("sort"));
  document.getElementById("copyJsonBtn").addEventListener("click", async () => {
    if (!jsonOutput.value) return;
    await navigator.clipboard.writeText(jsonOutput.value).catch(() => {});
    jsonStatus.textContent = "Copied output!";
    jsonStatus.className = "status ok";
  });
  processJson("format");

  // --- Regex Tester ---
  const PRESETS = [
    { name: "Email", pattern: "[\\w.+-]+@[\\w-]+\\.[\\w.-]+", sample: "Reach team@example.com or dev@open-source.org" },
    { name: "URL", pattern: "https?:\\/\\/[^\\s/$.?#].[^\\s]*", sample: "Docs at https://github.com/ohbabagg-spec and http://localhost:3000/api" },
    { name: "UUID", pattern: "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}", sample: "id=550e8400-e29b-41d4-a716-446655440000" },
    { name: "ISO Date", pattern: "\\b\\d{4}-\\d{2}-\\d{2}\\b", sample: "Released 2026-12-28, updated 2027-01-04" },
    { name: "IPv4", pattern: "\\b(?:\\d{1,3}\\.){3}\\d{1,3}\\b", sample: "Gateway 192.168.1.1 and local 127.0.0.1" },
    { name: "SemVer", pattern: "\\b\\d+\\.\\d+\\.\\d+(?:-[\\w.-]+)?\\b", sample: "Upgraded from 1.4.2 to 2.0.0-beta.1" },
    { name: "Hex Color", pattern: "#(?:[0-9a-fA-F]{6}|[0-9a-fA-F]{3})\\b", sample: "Colors: #58a6ff, #0d1117, #fff" },
    { name: "Kebab Slug", pattern: "\\b[a-z0-9]+(?:-[a-z0-9]+)+\\b", sample: "repo-name: json-regex-devtools" }
  ];

  const rxPattern = document.getElementById("rxPattern");
  const rxText = document.getElementById("rxText");
  const rxHighlight = document.getElementById("rxHighlight");
  const rxMatches = document.getElementById("rxMatches");
  const rxStatus = document.getElementById("rxStatus");
  const flags = { g: document.getElementById("flagG"), i: document.getElementById("flagI"), m: document.getElementById("flagM") };

  const presetsWrap = document.getElementById("regexPresets");
  for (const p of PRESETS) {
    const b = document.createElement("button");
    b.className = "preset";
    b.textContent = p.name;
    b.addEventListener("click", () => { rxPattern.value = p.pattern; rxText.value = p.sample; runRegex(); });
    presetsWrap.appendChild(b);
  }

  function escapeHtml(str) {
    return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }

  function runRegex() {
    const pat = rxPattern.value;
    const text = rxText.value;
    if (!pat) {
      rxHighlight.textContent = text;
      rxMatches.innerHTML = "";
      rxStatus.textContent = "Enter a pattern";
      rxStatus.className = "status";
      return;
    }
    const flagStr = (flags.g.checked ? "g" : "") + (flags.i.checked ? "i" : "") + (flags.m.checked ? "m" : "");
    let regex;
    try {
      regex = new RegExp(pat, flagStr);
    } catch (err) {
      rxHighlight.textContent = text;
      rxMatches.innerHTML = "";
      rxStatus.textContent = err.message;
      rxStatus.className = "status err";
      return;
    }

    const found = [];
    let html = "";
    let lastIndex = 0;
    const iterFlags = flagStr.includes("g") ? flagStr : flagStr + "g";
    const iter = new RegExp(pat, iterFlags);
    let m;
    while ((m = iter.exec(text)) !== null) {
      if (m[0].length === 0) { iter.lastIndex++; continue; }
      html += escapeHtml(text.slice(lastIndex, m.index)) + `<mark>${escapeHtml(m[0])}</mark>`;
      lastIndex = m.index + m[0].length;
      found.push(m);
      if (!flags.g.checked) break;
      if (found.length > 200) break;
    }
    html += escapeHtml(text.slice(lastIndex));
    rxHighlight.innerHTML = html;

    rxStatus.textContent = `${found.length} match${found.length === 1 ? "" : "es"}`;
    rxStatus.className = found.length ? "status ok" : "status";
    rxMatches.innerHTML = "";
    found.forEach((match, idx) => {
      const li = document.createElement("li");
      const groups = match.slice(1).map((g, i) => `group${i + 1}="${g ?? ""}"`).join(", ");
      li.textContent = `#${idx + 1} [${match.index}]: "${match[0]}"${groups ? " · " + groups : ""}`;
      rxMatches.appendChild(li);
    });
    void regex;
  }

  rxPattern.addEventListener("input", runRegex);
  rxText.addEventListener("input", runRegex);
  Object.values(flags).forEach((el) => el.addEventListener("change", runRegex));
  runRegex();
})();
