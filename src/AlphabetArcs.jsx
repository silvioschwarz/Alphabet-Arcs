import { useEffect, useRef } from "react";
import * as d3 from "d3";
import "./styles/alphabet-arcs.css";

const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

const SCRABBLE_POINTS = {
  A: 1, B: 3, C: 4, D: 1, E: 1, F: 4, G: 2, H: 2, I: 1, J: 6,
  K: 4, L: 3, M: 3, N: 1, O: 2, P: 4, Q: 10, R: 1, S: 1, T: 1,
  U: 1, V: 6, W: 3, X: 8, Y: 10, Z: 3, Ä: 6, Ö: 8, Ü: 6,
};

const MEANINGS = {
  0: {
    title: "Der leere Ausgangspunkt",
    text: "Die Summe ist null. In dieser spielerischen Deutung steht das für einen offenen Raum voller Möglichkeiten.",
  },
  1: {
    title: "Unabhängigkeit & Initiative",
    text: "Die Eins symbolisiert Neuanfang, Eigenständigkeit und den Mut, einen eigenen Weg einzuschlagen.",
  },
  2: {
    title: "Harmonie & Zusammenarbeit",
    text: "Die Zwei steht symbolisch für Ausgleich, Einfühlungsvermögen und die Verbindung zwischen Menschen.",
  },
  3: {
    title: "Kreativität & Ausdruck",
    text: "Die Drei wird mit Fantasie, Kommunikation, Leichtigkeit und dem Wunsch verbunden, Ideen auszudrücken.",
  },
  4: {
    title: "Stabilität & Struktur",
    text: "Die Vier symbolisiert Ordnung, Ausdauer und den Aufbau eines verlässlichen Fundaments.",
  },
  5: {
    title: "Freiheit & Veränderung",
    text: "Die Fünf steht für Neugier, Bewegung, Abenteuer und die Bereitschaft, neue Erfahrungen zu machen.",
  },
  6: {
    title: "Fürsorge & Verantwortung",
    text: "Die Sechs wird mit Fürsorge, Gemeinschaft, Verantwortung und einem Sinn für Schönheit verbunden.",
  },
  7: {
    title: "Reflexion & Erkenntnis",
    text: "Die Sieben symbolisiert Nachdenken, Wissbegierde, Intuition und die Suche nach tieferem Verständnis.",
  },
  8: {
    title: "Gestaltung & Zielstrebigkeit",
    text: "Die Acht steht für Organisation, Entschlossenheit und die Fähigkeit, Ideen in konkrete Ziele zu verwandeln.",
  },
  9: {
    title: "Mitgefühl & Weitblick",
    text: "Die Neun symbolisiert Großzügigkeit, Mitgefühl und den Blick über die eigenen Interessen hinaus.",
  },
};

function normalizeName(name) {
  return name
    .toUpperCase()
    .replace(/Ä/g, "AE")
    .replace(/Ö/g, "OE")
    .replace(/Ü/g, "UE")
    .replace(/ẞ/g, "SS")
    .replace(/ß/g, "SS");
}

function getLetters(name) {
  return normalizeName(name).replace(/[^A-Z]/g, "");
}

function letterValue(letter) {
  return letter.charCodeAt(0) - 64;
}

function digitSum(number) {
  return String(number)
    .split("")
    .reduce((sum, digit) => sum + Number(digit), 0);
}

function getDigitalRoot(number) {
  const steps = [number];
  let current = number;
  while (current >= 10) {
    current = digitSum(current);
    steps.push(current);
  }
  return { value: current, steps };
}

function getPrimeFactors(number) {
  const factors = [];
  let n = number;
  for (let divisor = 2; divisor * divisor <= n; divisor++) {
    while (n % divisor === 0) {
      factors.push(divisor);
      n /= divisor;
    }
  }
  if (n > 1) factors.push(n);
  return factors;
}

function getScrabbleScore(rawName) {
  let score = 0;
  for (const char of rawName.toUpperCase()) {
    if (SCRABBLE_POINTS[char] !== undefined) {
      score += SCRABBLE_POINTS[char];
    } else if (char === "ß" || char === "ẞ") {
      score += 2 * SCRABBLE_POINTS.S;
    } else if (ALPHABET.includes(char)) {
      score += SCRABBLE_POINTS[char] || 0;
    }
  }
  return score;
}

export default function AlphabetArcsRoute() {
  const appRef = useRef(null);

  useEffect(() => {
    const appEl = appRef.current;
    if (!appEl) return;

    window.d3 = d3;

    const input = appEl.querySelector("#nameInput");
    const themeToggle = appEl.querySelector("#themeToggle");
    const visualizationToggle = appEl.querySelector("#visualizationToggle");
    const btnSVG = appEl.querySelector("#downloadSVG");
    const btnPNG = appEl.querySelector("#downloadPNG");
    const btnJPG = appEl.querySelector("#downloadJPG");

    let visualizationMode = "linear";
    let visualizationRun = 0;
    let isDisposed = false;

    async function animatePath(path, runId) {
      if (isDisposed || runId !== visualizationRun) return;
      const node = path.node();
      if (!node) return;

      const length = node.getTotalLength();
      path
        .attr("stroke-dasharray", `${length} ${length}`)
        .attr("stroke-dashoffset", length);

      try {
        await path
          .transition()
          .duration(1800)
          .ease(d3.easeCubicInOut)
          .attr("stroke-dashoffset", 0)
          .end();
      } catch {
        return;
      }

      if (!isDisposed && runId === visualizationRun) {
        path.attr("stroke-dasharray", null).attr("stroke-dashoffset", null);
      }
    }

    function renderLinearVisualization({ container, letters, runId, accent, muted, line, textColor }) {
      const width = Math.max(container.clientWidth || 700, 320);
      const height = 220;
      const left = 12;
      const right = width - 12;
      const baseline = 150;
      const labelFontSize = Math.max(10, Math.min(19, width / 55));
      const nameFontSize = Math.max(13, Math.min(18, width / 60));

      const svg = d3
        .select(container)
        .append("svg")
        .attr("viewBox", `0 0 ${width} ${height}`)
        .attr("width", "100%")
        .attr("role", "img")
        .attr("aria-label", "Alphabetlinie mit nacheinander animierten Verbindungen der Buchstaben");

      const x = d3.scalePoint().domain([...ALPHABET]).range([left, right]);

      svg
        .append("line")
        .attr("x1", left)
        .attr("x2", right)
        .attr("y1", baseline)
        .attr("y2", baseline)
        .attr("stroke", line)
        .attr("stroke-width", 1.5);

      const usedLetters = new Set(letters);

      svg
        .selectAll(".letter-dot")
        .data([...ALPHABET])
        .join("circle")
        .attr("class", "letter-dot")
        .attr("cx", (letter) => x(letter))
        .attr("cy", baseline)
        .attr("r", (letter) => (usedLetters.has(letter) ? 4 : 2))
        .attr("fill", (letter) => (usedLetters.has(letter) ? accent : line));

      svg
        .selectAll(".letter-label")
        .data([...ALPHABET])
        .join("text")
        .attr("class", "letter-label")
        .attr("x", (letter) => x(letter))
        .attr("y", baseline + 28)
        .attr("text-anchor", "middle")
        .attr("font-size", labelFontSize)
        .attr("font-weight", (letter) => (usedLetters.has(letter) ? 750 : 400))
        .attr("fill", (letter) => (usedLetters.has(letter) ? accent : muted))
        .text((letter) => letter);

      svg
        .append("text")
        .attr("x", width / 2)
        .attr("y", 24)
        .attr("text-anchor", "middle")
        .attr("font-size", nameFontSize)
        .attr("font-weight", 700)
        .attr("fill", textColor)
        .text(letters || "Gib einen Namen ein");

      const paths = svg.append("g");

      (async () => {
        for (let i = 1; i < letters.length; i++) {
          if (isDisposed || runId !== visualizationRun) return;

          const x1 = x(letters[i - 1]);
          const x2 = x(letters[i]);
          const arcHeight = Math.min(35 + i * (height / letters.length), height);
          const middleX = (x1 + x2) / 2;
          const controlY = baseline - arcHeight;

          const pathData =
            x1 === x2
              ? `M ${x1} ${baseline} C ${x1 - 22} ${baseline - arcHeight}, ${x1 + 22} ${baseline - arcHeight}, ${x1} ${baseline}`
              : `M ${x1} ${baseline} Q ${middleX} ${controlY} ${x2} ${baseline}`;

          const path = paths
            .append("path")
            .attr("d", pathData)
            .attr("fill", "none")
            .attr("stroke", accent)
            .attr("stroke-width", 3)
            .attr("stroke-linecap", "round")
            .attr("opacity", 0.9);

          await animatePath(path, runId);
        }
      })();
    }

    function renderCircularVisualization({ container, letters, runId, accent, muted, line, textColor }) {
      const width = 300;
      const height = width;
      const cx = width / 2;
      const cy = height / 2;
      const radius = width / 2 - 34;
      const labelRadius = radius + 15;

      const pointByLetter = new Map();
      ALPHABET.split("").forEach((letter, index) => {
        const angle = -Math.PI / 2 + (index / ALPHABET.length) * Math.PI * 2;
        pointByLetter.set(letter, {
          x: cx + Math.cos(angle) * radius,
          y: cy + Math.sin(angle) * radius,
          labelX: cx + Math.cos(angle) * labelRadius,
          labelY: cy + Math.sin(angle) * labelRadius,
        });
      });

      const svg = d3
        .select(container)
        .append("svg")
        .attr("viewBox", `0 0 ${width} ${height}`)
        .attr("width", "100%")
        .attr("role", "img")
        .attr("aria-label", "Kreisförmiges Alphabetdiagramm mit nacheinander animierten Verbindungen der Buchstaben");

      svg
        .append("circle")
        .attr("cx", cx)
        .attr("cy", cy)
        .attr("r", radius)
        .attr("fill", "none")
        .attr("stroke", line)
        .attr("stroke-width", 1.5);

      svg
        .append("text")
        .attr("x", cx)
        .attr("y", cy - 8)
        .attr("text-anchor", "middle")
        .attr("font-size", 18)
        .attr("font-weight", 700)
        .attr("fill", textColor)
        .text(letters || "Dein Name");

      svg
        .append("text")
        .attr("x", cx)
        .attr("y", cy + 17)
        .attr("text-anchor", "middle")
        .attr("font-size", 12)
        .attr("fill", muted)
        .text(
          letters
            ? `${Math.max(0, letters.length - 1)} Verbindungen`
            : "Gib einen Namen ein",
        );

      const usedLetters = new Set(letters);

      svg
        .selectAll(".circle-letter-dot")
        .data([...ALPHABET])
        .join("circle")
        .attr("class", "circle-letter-dot")
        .attr("cx", (letter) => pointByLetter.get(letter).x)
        .attr("cy", (letter) => pointByLetter.get(letter).y)
        .attr("r", (letter) => (usedLetters.has(letter) ? 4.5 : 2.5))
        .attr("fill", (letter) => (usedLetters.has(letter) ? accent : line));

      svg
        .selectAll(".circle-letter-label")
        .data([...ALPHABET])
        .join("text")
        .attr("class", "circle-letter-label")
        .attr("x", (letter) => pointByLetter.get(letter).labelX)
        .attr("y", (letter) => pointByLetter.get(letter).labelY)
        .attr("text-anchor", "middle")
        .attr("dominant-baseline", "central")
        .attr("font-size", 15)
        .attr("font-weight", (letter) => (usedLetters.has(letter) ? 750 : 400))
        .attr("fill", (letter) => (usedLetters.has(letter) ? accent : muted))
        .text((letter) => letter);

      const chords = svg.append("g").attr("class", "sequence-chords");

      (async () => {
        for (let i = 1; i < letters.length; i++) {
          if (isDisposed || runId !== visualizationRun) return;

          const previous = pointByLetter.get(letters[i - 1]);
          const current = pointByLetter.get(letters[i]);
          const pathData = `M ${previous.x} ${previous.y} Q ${cx} ${cy} ${current.x} ${current.y}`;

          const path = chords
            .append("path")
            .attr("d", pathData)
            .attr("fill", "none")
            .attr("stroke", accent)
            .attr("stroke-width", 2.8)
            .attr("stroke-linecap", "round")
            .attr("opacity", 0.82);

          await animatePath(path, runId);
        }
      })();
    }

    function renderVisualization(letters) {
      const container = appEl.querySelector("#visualization");
      if (!container) return;

      container.classList.toggle("circular-mode", visualizationMode === "circle");
      const runId = ++visualizationRun;
      container.replaceChildren();

      const css = getComputedStyle(appEl);
      const accent = css.getPropertyValue("--accent").trim() || "#7863e9";
      const muted = css.getPropertyValue("--muted").trim() || "#827c98";
      const line = css.getPropertyValue("--line").trim() || "#ded8eb";
      const textColor = css.getPropertyValue("--text").trim() || "#29243b";

      const params = { container, letters, runId, accent, muted, line, textColor };
      if (visualizationMode === "circle") {
        renderCircularVisualization(params);
      } else {
        renderLinearVisualization(params);
      }

      if (visualizationToggle) {
        visualizationToggle.textContent =
          visualizationMode === "linear"
            ? "Kreisdiagramm anzeigen"
            : "Alphabetlinie anzeigen";
        visualizationToggle.setAttribute("aria-pressed", String(visualizationMode === "circle"));
      }
    }

    function updateNumerology(sum, root) {
      const meaning = MEANINGS[root.value];
      appEl.querySelector("#numberOrb").textContent = root.value;
      appEl.querySelector("#meaningTitle").textContent = meaning.title;
      appEl.querySelector("#meaningText").textContent = meaning.text;

      const steps = appEl.querySelector("#numberSteps");
      steps.replaceChildren();

      root.steps.forEach((number, index) => {
        if (index > 0) {
          const arrow = document.createElement("span");
          arrow.className = "arrow";
          arrow.textContent = "→";
          steps.appendChild(arrow);
        }
        const chip = document.createElement("span");
        chip.className = "step";
        chip.textContent = number;
        steps.appendChild(chip);
      });

      if (root.steps.length === 1 && sum === 0) {
        const note = document.createElement("span");
        note.className = "step";
        note.textContent = "Keine Buchstabenwerte";
        steps.appendChild(note);
      }
    }

    function update() {
      const rawName = input.value;
      const letters = getLetters(rawName);
      const values = [...letters].map(letterValue);
      const sum = values.reduce((total, value) => total + value, 0);
      const root = getDigitalRoot(sum);
      const factors = getPrimeFactors(sum);
      const distinctFactors = [...new Set(factors)];

      appEl.querySelector("#sumValue").textContent = sum;
      appEl.querySelector("#sumDetail").textContent = values.length
        ? values.join(" + ")
        : "Noch keine Buchstaben";

      appEl.querySelector("#rootValue").textContent = root.value;
      appEl.querySelector("#rootDetail").textContent =
        root.steps.length > 1 ? root.steps.join(" → ") : "Keine weitere Reduktion nötig";

      appEl.querySelector("#scrabbleValue").textContent = getScrabbleScore(rawName);
      appEl.querySelector("#scrabbleDetail").textContent = "Summe im deutschen Scrabble";

      appEl.querySelector("#primeValue").textContent = distinctFactors.length
        ? distinctFactors.join(", ")
        : "Keine";
      appEl.querySelector("#factorDetail").textContent =
        sum < 2
          ? "Für Werte unter 2 gibt es keine Primfaktorzerlegung."
          : `${sum} = ${factors.join(" × ")}`;

      appEl.querySelector("#letterDetails").textContent = letters
        ? [...letters].map((letter) => `${letter} = ${letterValue(letter)}`).join(" · ")
        : "Gib einen Namen ein, um die Buchstabenwerte zu sehen.";

      updateNumerology(sum, root);
      renderVisualization(letters);
    }

    function applyTheme(dark) {
      appEl.classList.toggle("dark", dark);
      themeToggle.textContent = dark ? "☀️ Light Mode" : "🌙 Dark Mode";
      try {
        localStorage.setItem("alphabet-arcs-theme", dark ? "dark" : "light");
      } catch {console.error();
      }
      renderVisualization(getLetters(input.value));
    }

    function getDownloadFilename(extension) {
      const name = input.value.trim();
      const safeName = name;//.replace(/[<>:"/\\|?*\x00-\x1F]/g, "").trim();
      return `${safeName ? "alphabet-arcs_" + safeName : "alphabet-arcs"}.${extension}`;
    }

    function downloadBlob(blob, filename) {
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }

    function downloadSVG() {
      const svg = appEl.querySelector("#visualization svg");
      if (!svg) return;
      const clone = svg.cloneNode(true);
      clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
      const svgString = new XMLSerializer().serializeToString(clone);
      downloadBlob(
        new Blob([svgString], { type: "image/svg+xml;charset=utf-8" }),
        getDownloadFilename("svg"),
      );
    }

    function downloadRaster(format) {
      const svg = appEl.querySelector("#visualization svg");
      if (!svg) return;
      const clone = svg.cloneNode(true);
      clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");

      const viewBox = clone.viewBox.baseVal;
      const width = viewBox.width || 600;
      const height = viewBox.height || 400;
      const scale = 2;

      clone.setAttribute("width", width * scale);
      clone.setAttribute("height", height * scale);

      const svgString = new XMLSerializer().serializeToString(clone);
      const url = URL.createObjectURL(
        new Blob([svgString], { type: "image/svg+xml;charset=utf-8" }),
      );
      const image = new Image();

      image.onload = () => {
        const canvas = document.createElement("canvas");
        canvas.width = width * scale;
        canvas.height = height * scale;
        const ctx = canvas.getContext("2d");

        if (format === "jpg") {
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(0, 0, canvas.width, canvas.height);
        }

        ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
        URL.revokeObjectURL(url);

        canvas.toBlob(
          (blob) => {
            if (blob) downloadBlob(blob, getDownloadFilename(format));
          },
          format === "jpg" ? "image/jpeg" : "image/png",
          0.95,
        );
      };

      image.onerror = () => URL.revokeObjectURL(url);
      image.src = url;
    }

    const handleThemeClick = () => applyTheme(!appEl.classList.contains("dark"));
    const handleVizToggle = () => {
      visualizationMode = visualizationMode === "linear" ? "circle" : "linear";
      const isCircular = visualizationMode === "circle";
      appEl.querySelector("#visualization")?.classList.toggle("circular-mode", isCircular);
      appEl.querySelector(".metrics")?.classList.toggle("metrics-hidden", isCircular);
      appEl.querySelector(".letterdetails")?.classList.toggle("letterdetails-hidden", isCircular);
      renderVisualization(getLetters(input.value));
    };
    const handleFocus = () => {
      input.value = "";
    };
    const handleDownloadPNG = () => downloadRaster("png");
    const handleDownloadJPG = () => downloadRaster("jpg");

    themeToggle.addEventListener("click", handleThemeClick);
    visualizationToggle?.addEventListener("click", handleVizToggle);
    input.addEventListener("focus", handleFocus);
    input.addEventListener("input", update);
    btnSVG.addEventListener("click", downloadSVG);
    btnPNG.addEventListener("click", handleDownloadPNG);
    btnJPG.addEventListener("click", handleDownloadJPG);

    let savedTheme = "light";
    try {
      savedTheme = localStorage.getItem("alphabet-arcs-theme") || "light";
    } catch {console.error();
    }
    appEl.classList.toggle("dark", savedTheme === "dark");
    themeToggle.textContent = savedTheme === "dark" ? "☀️ Light Mode" : "🌙 Dark Mode";

    update();

    return () => {
      isDisposed = true;
      visualizationRun++;
      themeToggle.removeEventListener("click", handleThemeClick);
      visualizationToggle?.removeEventListener("click", handleVizToggle);
      input.removeEventListener("focus", handleFocus);
      input.removeEventListener("input", update);
      btnSVG.removeEventListener("click", downloadSVG);
      btnPNG.removeEventListener("click", handleDownloadPNG);
      btnJPG.removeEventListener("click", handleDownloadJPG);
    };
  }, []);

  return (
    <div ref={appRef} className="alphabet-arcs-app">
      <div className="aa-inner">
        <div className="aa-header">
          <button className="theme-toggle" id="themeToggle" type="button">
            🌙 Dark Mode
          </button>
          <h1>
            Alphabet <span className="gradient-text">Arcs</span>
          </h1>
        </div>

        <section className="card input-card">
          <label htmlFor="nameInput"></label>
          <input
            id="nameInput"
            type="text"
            defaultValue="ALICE"
            placeholder="Deinen Namen eingeben …"
            autoComplete="off"
            spellCheck="false"
          />
        </section>

        <section className="card visual-card">
          <div className="visual-controls">
            <button id="visualizationToggle" type="button">
              Kreisdiagramm anzeigen
            </button>
            <div className="download-buttons">
              <button id="downloadSVG" type="button">SVG</button>
              <button id="downloadPNG" type="button">PNG</button>
              <button id="downloadJPG" type="button">JPG</button>
            </div>
          </div>
          <div id="visualization"></div>
        </section>

        <section className="metrics">
          <article className="card metric">
            <div className="metric-label">01 · Quersumme</div>
            <div className="metric-value" id="sumValue">30</div>
            <div className="metric-detail" id="sumDetail"></div>
          </article>
          <article className="card metric">
            <div className="metric-label">02 · Iterative Quersumme</div>
            <div className="metric-value" id="rootValue">3</div>
            <div className="metric-detail" id="rootDetail"></div>
          </article>
          <article className="card metric">
            <div className="metric-label">03 · Scrabble</div>
            <div className="metric-value" id="scrabbleValue">10</div>
            <div className="metric-detail" id="scrabbleDetail">
              Deutsche Scrabble-Buchstabenwerte
            </div>
          </article>
          <article className="card metric">
            <div className="metric-label">04 · Primteiler</div>
            <div className="metric-value" id="primeValue">2, 3, 5</div>
            <div className="metric-detail" id="factorDetail"></div>
          </article>
        </section>

        <section className="card numerology-card">
          <div className="eyebrow">✧ Numerologische Perspektive</div>
          <div className="numerology-top">
            <div className="number-orb" id="numberOrb">3</div>
            <div>
              <div className="numerology-name" id="meaningTitle">Kreativität & Ausdruck</div>
              <div className="numerology-copy" id="meaningText">
                Deine Zahl steht in dieser symbolischen Deutung für
                Kommunikation, Fantasie und Lebensfreude.
              </div>
            </div>
          </div>
          <div className="metric-label">Dein Rechenweg</div>
          <div className="steps" id="numberSteps"></div>
          <p className="hint">
            Hinweis: Numerologie ist ein kulturelles Deutungssystem und
            wissenschaftlich nicht als Methode zur Persönlichkeitsbestimmung belegt.
            Die Namenszahl ist keine astrologische oder aus dem Geburtsdatum
            berechnete Lebenszahl.
          </p>
        </section>

        <section className="card letterdetails">
          <h2 className="section-heading">Buchstaben im Detail</h2>
          <div className="letter-details" id="letterDetails"></div>
        </section>
      </div>
    </div>
  );
}
