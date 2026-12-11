(() => {
    "use strict";

    // DOM Elements
    const uploadPanel = document.getElementById("upload-panel");
    const uploadArea = document.getElementById("upload-area");
    const fileInput = document.getElementById("file-input");
    const studioWorkspace = document.getElementById("studio-workspace");
    const imageMetaBadge = document.getElementById("image-meta-badge");
    const changeImageBtn = document.getElementById("change-image-btn");
    const screenEyedropperBtn = document.getElementById("screen-eyedropper-btn");

    const canvasStage = document.getElementById("canvas-stage");
    const imageCanvas = document.getElementById("image-canvas");
    const ctx = imageCanvas.getContext("2d", { willReadFrequently: true });
    const pickMarker = document.getElementById("pick-marker");
    const loupe = document.getElementById("loupe");
    const loupeCanvas = document.getElementById("loupe-canvas");
    const loupeCtx = loupeCanvas.getContext("2d");
    const loupeReadout = document.getElementById("loupe-readout");
    const coordsReadout = document.getElementById("coords-readout");

    const swatchPreview = document.getElementById("swatch-preview");
    const swatchName = document.getElementById("swatch-name");
    const swatchHexMain = document.getElementById("swatch-hex-main");
    const wcagWhite = document.getElementById("wcag-white");
    const wcagBlack = document.getElementById("wcag-black");

    const valHex = document.getElementById("val-hex");
    const valRgb = document.getElementById("val-rgb");
    const valRgba = document.getElementById("val-rgba");
    const valHsl = document.getElementById("val-hsl");
    const valHsv = document.getElementById("val-hsv");
    const valOklch = document.getElementById("val-oklch");
    const valCmyk = document.getElementById("val-cmyk");
    const valCss = document.getElementById("val-css");

    const imageUrlInput = document.getElementById("image-url-input");
    const loadUrlBtn = document.getElementById("load-url-btn");
    const zoomOutBtn = document.getElementById("zoom-out-btn");
    const zoomInBtn = document.getElementById("zoom-in-btn");
    const zoomResetBtn = document.getElementById("zoom-reset-btn");
    const panToggleBtn = document.getElementById("pan-toggle-btn");
    const zoomReadout = document.getElementById("zoom-readout");

    const saveSwatchBtn = document.getElementById("save-swatch-btn");
    const copyAllFormatsBtn = document.getElementById("copy-all-formats-btn");
    const paletteStrip = document.getElementById("palette-strip");
    const shadeScale = document.getElementById("shade-scale");
    const harmonyGroups = document.getElementById("harmony-groups");
    const pickedSection = document.getElementById("picked-section");
    const pickedList = document.getElementById("picked-list");
    const copyPickedCssBtn = document.getElementById("copy-picked-css-btn");
    const clearPickedBtn = document.getElementById("clear-picked-btn");
    const toastEl = document.getElementById("toast");

    // Application State
    let pixelData = null;
    let imgWidth = 0;
    let imgHeight = 0;
    let currentFileName = "sample.png";
    let sampleRadius = 0; // 0 = 1x1, 1 = 3x3, 2 = 5x5
    let paletteCount = 6;
    let currentColor = { r: 16, g: 185, b: 129, a: 255 };
    let dominantPalette = [];
    let pickedColors = [];
    let toastTimer = null;

    // Zoom & Pan State
    let zoomScale = 1;
    let panX = 0;
    let panY = 0;
    let isPanMode = false;
    let spacePressed = false;
    let isDraggingPan = false;
    let dragStartX = 0;
    let dragStartY = 0;

    // Curated Color Dictionary for Nearest Color Name
    const COLOR_NAMES = [
        ["Black", 0, 0, 0], ["Charcoal", 36, 39, 44], ["Slate", 71, 85, 105],
        ["Ash Gray", 148, 163, 184], ["Silver", 203, 213, 225], ["Off White", 248, 250, 252],
        ["White", 255, 255, 255], ["Crimson", 220, 38, 38], ["Coral Red", 239, 68, 68],
        ["Salmon", 250, 128, 114], ["Rose", 244, 63, 94], ["Blush", 251, 182, 206],
        ["Magenta", 217, 70, 239], ["Plum", 147, 51, 234], ["Violet", 124, 58, 237],
        ["Indigo", 79, 70, 229], ["Royal Blue", 37, 99, 235], ["Sky Blue", 56, 189, 248],
        ["Cerulean", 14, 165, 233], ["Navy", 30, 58, 138], ["Midnight Blue", 23, 37, 84],
        ["Cyan", 6, 182, 212], ["Teal", 13, 148, 136], ["Deep Teal", 17, 94, 89],
        ["Emerald", 16, 185, 129], ["Mint", 110, 231, 183], ["Forest Green", 22, 101, 52],
        ["Sage", 132, 169, 140], ["Lime", 132, 204, 22], ["Olive", 101, 116, 58],
        ["Chartreuse", 190, 242, 100], ["Amber", 245, 158, 11], ["Gold", 234, 179, 8],
        ["Mustard", 202, 138, 4], ["Cream", 254, 243, 199], ["Warm Sand", 214, 195, 165],
        ["Tangerine", 249, 115, 22], ["Terracotta", 194, 65, 12], ["Rust", 154, 52, 18],
        ["Sienna", 136, 68, 42], ["Chocolate", 92, 51, 23], ["Espresso", 54, 34, 24],
        ["Peach", 253, 186, 116], ["Lavender", 196, 181, 253], ["Periwinkle", 129, 140, 248],
        ["Turquoise", 45, 212, 191], ["Pine", 20, 83, 45], ["Burgundy", 127, 29, 29]
    ];

    // Show Screen EyeDropper if supported (Chromium)
    if ("EyeDropper" in window && screenEyedropperBtn) {
        screenEyedropperBtn.hidden = false;
    }

    // --- Color Conversion Helpers ---
    function clamp(v, min, max) {
        return Math.max(min, Math.min(max, v));
    }

    function toHexByte(n) {
        return clamp(Math.round(n), 0, 255).toString(16).padStart(2, "0").toUpperCase();
    }

    function rgbToHex(r, g, b) {
        return `#${toHexByte(r)}${toHexByte(g)}${toHexByte(b)}`;
    }

    function hexToRgb(hex) {
        const clean = hex.replace("#", "");
        return {
            r: parseInt(clean.slice(0, 2), 16),
            g: parseInt(clean.slice(2, 4), 16),
            b: parseInt(clean.slice(4, 6), 16)
        };
    }

    function rgbToHsl(r, g, b) {
        const rn = r / 255;
        const gn = g / 255;
        const bn = b / 255;
        const max = Math.max(rn, gn, bn);
        const min = Math.min(rn, gn, bn);
        const d = max - min;
        let h = 0;
        const l = (max + min) / 2;
        const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));

        if (d !== 0) {
            if (max === rn) h = ((gn - bn) / d) % 6;
            else if (max === gn) h = (bn - rn) / d + 2;
            else h = (rn - gn) / d + 4;
            h *= 60;
            if (h < 0) h += 360;
        }
        return {
            h: Math.round(h),
            s: Math.round(s * 100),
            l: Math.round(l * 100)
        };
    }

    function rgbToHsv(r, g, b) {
        const rn = r / 255;
        const gn = g / 255;
        const bn = b / 255;
        const max = Math.max(rn, gn, bn);
        const min = Math.min(rn, gn, bn);
        const d = max - min;
        let h = 0;
        const s = max === 0 ? 0 : d / max;
        const v = max;

        if (d !== 0) {
            if (max === rn) h = ((gn - bn) / d) % 6;
            else if (max === gn) h = (bn - rn) / d + 2;
            else h = (rn - gn) / d + 4;
            h *= 60;
            if (h < 0) h += 360;
        }
        return {
            h: Math.round(h),
            s: Math.round(s * 100),
            v: Math.round(v * 100)
        };
    }

    function hslToRgb(h, s, l) {
        const sn = clamp(s, 0, 100) / 100;
        const ln = clamp(l, 0, 100) / 100;
        const c = (1 - Math.abs(2 * ln - 1)) * sn;
        const hh = (((h % 360) + 360) % 360) / 60;
        const x = c * (1 - Math.abs((hh % 2) - 1));
        let r1 = 0, g1 = 0, b1 = 0;

        if (hh < 1) [r1, g1, b1] = [c, x, 0];
        else if (hh < 2) [r1, g1, b1] = [x, c, 0];
        else if (hh < 3) [r1, g1, b1] = [0, c, x];
        else if (hh < 4) [r1, g1, b1] = [0, x, c];
        else if (hh < 5) [r1, g1, b1] = [x, 0, c];
        else [r1, g1, b1] = [c, 0, x];

        const m = ln - c / 2;
        return {
            r: Math.round((r1 + m) * 255),
            g: Math.round((g1 + m) * 255),
            b: Math.round((b1 + m) * 255)
        };
    }

    function srgbToLinear(c) {
        const v = c / 255;
        return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    }

    function rgbToOklch(r, g, b) {
        const lr = srgbToLinear(r);
        const lg = srgbToLinear(g);
        const lb = srgbToLinear(b);

        const l = Math.cbrt(0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb);
        const m = Math.cbrt(0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb);
        const s = Math.cbrt(0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb);

        const L = 0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s;
        const A = 1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s;
        const B = 0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s;

        const C = Math.sqrt(A * A + B * B);
        let H = (Math.atan2(B, A) * 180) / Math.PI;
        if (H < 0) H += 360;

        return {
            l: (L * 100).toFixed(1),
            c: C.toFixed(3),
            h: C < 0.0005 ? "0" : H.toFixed(1)
        };
    }

    function rgbToCmyk(r, g, b) {
        const rn = r / 255;
        const gn = g / 255;
        const bn = b / 255;
        const k = 1 - Math.max(rn, gn, bn);
        if (k === 1) return { c: 0, m: 0, y: 0, k: 100 };
        return {
            c: Math.round(((1 - rn - k) / (1 - k)) * 100),
            m: Math.round(((1 - gn - k) / (1 - k)) * 100),
            y: Math.round(((1 - bn - k) / (1 - k)) * 100),
            k: Math.round(k * 100)
        };
    }

    function relativeLuminance(r, g, b) {
        return 0.2126 * srgbToLinear(r) + 0.7152 * srgbToLinear(g) + 0.0722 * srgbToLinear(b);
    }

    function contrastRatio(lum1, lum2) {
        const lighter = Math.max(lum1, lum2);
        const darker = Math.min(lum1, lum2);
        return (lighter + 0.05) / (darker + 0.05);
    }

    function nearestColorName(r, g, b) {
        let bestName = "Custom";
        let bestDist = Infinity;
        for (const [name, cr, cg, cb] of COLOR_NAMES) {
            const dr = r - cr;
            const dg = g - cg;
            const db = b - cb;
            const dist = dr * dr * 0.299 + dg * dg * 0.587 + db * db * 0.114;
            if (dist < bestDist) {
                bestDist = dist;
                bestName = name;
            }
        }
        return bestName;
    }

    // --- Toast & Clipboard ---
    function showToast(message) {
        toastEl.textContent = message;
        toastEl.classList.add("show");
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => {
            toastEl.classList.remove("show");
        }, 1800);
    }

    async function copyText(text, label = "Copied") {
        try {
            await navigator.clipboard.writeText(text);
            showToast(`${label}: ${text.length > 36 ? text.slice(0, 33) + "..." : text}`);
        } catch {
            const ta = document.createElement("textarea");
            ta.value = text;
            document.body.appendChild(ta);
            ta.select();
            document.execCommand("copy");
            document.body.removeChild(ta);
            showToast(`${label} to clipboard`);
        }
    }

    // --- Update Inspector UI ---
    function updateInspector(r, g, b, a = 255) {
        currentColor = { r, g, b, a };
        const hex = rgbToHex(r, g, b);
        const hsl = rgbToHsl(r, g, b);
        const hsv = rgbToHsv(r, g, b);
        const oklch = rgbToOklch(r, g, b);
        const cmyk = rgbToCmyk(r, g, b);
        const alphaFloat = (a / 255).toFixed(2);
        const lum = relativeLuminance(r, g, b);

        const ratioWhite = contrastRatio(lum, 1.0);
        const ratioBlack = contrastRatio(lum, 0.0);

        swatchPreview.style.backgroundColor = hex;
        swatchPreview.style.color = ratioWhite >= ratioBlack ? "#FFFFFF" : "#111827";
        swatchName.textContent = nearestColorName(r, g, b);
        swatchHexMain.textContent = hex;

        const badge = (ratio) => (ratio >= 7 ? "AAA" : ratio >= 4.5 ? "AA" : "Low");
        wcagWhite.textContent = `vs White: ${ratioWhite.toFixed(2)} (${badge(ratioWhite)})`;
        wcagWhite.classList.toggle("pass", ratioWhite >= 4.5);

        wcagBlack.textContent = `vs Black: ${ratioBlack.toFixed(2)} (${badge(ratioBlack)})`;
        wcagBlack.classList.toggle("pass", ratioBlack >= 4.5);

        valHex.textContent = hex;
        valRgb.textContent = `rgb(${r}, ${g}, ${b})`;
        valRgba.textContent = `rgba(${r}, ${g}, ${b}, ${alphaFloat})`;
        valHsl.textContent = `hsl(${hsl.h}, ${hsl.s}%, ${hsl.l}%)`;
        valHsv.textContent = `hsv(${hsv.h}, ${hsv.s}%, ${hsv.v}%)`;
        valOklch.textContent = `oklch(${oklch.l}% ${oklch.c} ${oklch.h})`;
        valCmyk.textContent = `cmyk(${cmyk.c}%, ${cmyk.m}%, ${cmyk.y}%, ${cmyk.k}%)`;
        valCss.textContent = `--color-picked: ${hex};`;

        renderShadesAndHarmonies(r, g, b);
    }

    // --- Shades (50-950) & Color Harmonies ---
    function renderShadesAndHarmonies(r, g, b) {
        const hsl = rgbToHsl(r, g, b);
        const steps = [
            { label: "50", l: 96 },
            { label: "100", l: 91 },
            { label: "200", l: 82 },
            { label: "300", l: 71 },
            { label: "400", l: 58 },
            { label: "500", l: 47 },
            { label: "600", l: 38 },
            { label: "700", l: 30 },
            { label: "800", l: 22 },
            { label: "900", l: 15 },
            { label: "950", l: 9 }
        ];

        shadeScale.innerHTML = "";
        for (const step of steps) {
            const sRgb = hslToRgb(hsl.h, Math.max(hsl.s, 14), step.l);
            const sHex = rgbToHex(sRgb.r, sRgb.g, sRgb.b);
            const textColor = step.l > 55 ? "#1b2b26" : "#f9fbfa";

            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "shade-chip";
            btn.style.backgroundColor = sHex;
            btn.style.color = textColor;
            btn.title = `${step.label}: ${sHex} (Click to copy & inspect)`;
            btn.innerHTML = `<span>${step.label}</span>`;
            btn.addEventListener("click", () => {
                updateInspector(sRgb.r, sRgb.g, sRgb.b);
                copyText(sHex, `Shade ${step.label}`);
            });
            shadeScale.appendChild(btn);
        }

        const harmonies = [
            { title: "Complementary", offsets: [0, 180] },
            { title: "Analogous", offsets: [-30, 0, 30] },
            { title: "Triadic", offsets: [0, 120, 240] },
            { title: "Split-Complementary", offsets: [0, 150, 210] }
        ];

        harmonyGroups.innerHTML = "";
        for (const group of harmonies) {
            const box = document.createElement("div");
            box.className = "harmony-box";

            const title = document.createElement("div");
            title.className = "harmony-box-title";
            title.textContent = group.title;
            box.appendChild(title);

            const row = document.createElement("div");
            row.className = "harmony-swatches";

            for (const offset of group.offsets) {
                const hRgb = hslToRgb((hsl.h + offset + 360) % 360, hsl.s, hsl.l);
                const hHex = rgbToHex(hRgb.r, hRgb.g, hRgb.b);
                const dot = document.createElement("button");
                dot.type = "button";
                dot.className = "harmony-dot";
                dot.style.backgroundColor = hHex;
                dot.title = `${hHex} (Click to inspect & copy)`;
                dot.addEventListener("click", () => {
                    updateInspector(hRgb.r, hRgb.g, hRgb.b);
                    copyText(hHex, group.title);
                });
                row.appendChild(dot);
            }
            box.appendChild(row);
            harmonyGroups.appendChild(box);
        }
    }

    // --- K-Means Dominant Palette Extraction (100% Client-Side) ---
    function extractDominantPalette(k) {
        if (!pixelData || imgWidth === 0 || imgHeight === 0) return;

        // Downsample to at most ~10,000 pixels for instant clustering
        const totalPixels = imgWidth * imgHeight;
        const step = Math.max(1, Math.floor(Math.sqrt(totalPixels / 10000)));
        const samples = [];

        for (let y = 0; y < imgHeight; y += step) {
            for (let x = 0; x < imgWidth; x += step) {
                const idx = (y * imgWidth + x) * 4;
                if (pixelData[idx + 3] < 128) continue; // skip transparent pixels
                samples.push([pixelData[idx], pixelData[idx + 1], pixelData[idx + 2]]);
            }
        }

        if (samples.length === 0) {
            dominantPalette = [{ r: 16, g: 185, b: 129, pct: 100 }];
            renderPalette();
            return;
        }

        // Deterministic Farthest-Point Initialization
        const centroids = [samples[Math.floor(samples.length / 2)].slice()];
        while (centroids.length < k && centroids.length < samples.length) {
            let farthest = samples[0];
            let maxMinDist = -1;
            const stride = Math.max(1, Math.floor(samples.length / 400));
            for (let i = 0; i < samples.length; i += stride) {
                const p = samples[i];
                let minDist = Infinity;
                for (const c of centroids) {
                    const dr = p[0] - c[0];
                    const dg = p[1] - c[1];
                    const db = p[2] - c[2];
                    const d = dr * dr + dg * dg + db * db;
                    if (d < minDist) minDist = d;
                }
                if (minDist > maxMinDist) {
                    maxMinDist = minDist;
                    farthest = p;
                }
            }
            centroids.push(farthest.slice());
        }

        const counts = new Array(centroids.length).fill(0);

        // 8 iterations of K-Means
        for (let iter = 0; iter < 8; iter++) {
            const sums = centroids.map(() => [0, 0, 0]);
            counts.fill(0);

            for (let i = 0; i < samples.length; i++) {
                const p = samples[i];
                let best = 0;
                let bestDist = Infinity;
                for (let j = 0; j < centroids.length; j++) {
                    const c = centroids[j];
                    const dr = p[0] - c[0];
                    const dg = p[1] - c[1];
                    const db = p[2] - c[2];
                    const d = dr * dr + dg * dg + db * db;
                    if (d < bestDist) {
                        bestDist = d;
                        best = j;
                    }
                }
                sums[best][0] += p[0];
                sums[best][1] += p[1];
                sums[best][2] += p[2];
                counts[best]++;
            }

            for (let j = 0; j < centroids.length; j++) {
                if (counts[j] > 0) {
                    centroids[j][0] = Math.round(sums[j][0] / counts[j]);
                    centroids[j][1] = Math.round(sums[j][1] / counts[j]);
                    centroids[j][2] = Math.round(sums[j][2] / counts[j]);
                }
            }
        }

        dominantPalette = centroids
            .map((c, idx) => ({
                r: c[0],
                g: c[1],
                b: c[2],
                pct: Math.round((counts[idx] / samples.length) * 100)
            }))
            .filter((item) => item.pct > 0)
            .sort((a, b) => b.pct - a.pct);

        renderPalette();
    }

    function renderPalette() {
        paletteStrip.innerHTML = "";
        dominantPalette.forEach((col, index) => {
            const hex = rgbToHex(col.r, col.g, col.b);
            const card = document.createElement("div");
            card.className = "palette-card";
            card.tabIndex = 0;
            card.title = `${nearestColorName(col.r, col.g, col.b)} (${hex}) — Click to inspect & copy`;

            card.innerHTML = `
                <div class="palette-color-block" style="background-color: ${hex};"></div>
                <div class="palette-card-meta">
                    <span class="palette-hex">${hex}</span>
                    <span class="palette-pct">${col.pct}%</span>
                </div>
            `;

            const selectCard = () => {
                document.querySelectorAll(".palette-card.active").forEach((el) => el.classList.remove("active"));
                card.classList.add("active");
                updateInspector(col.r, col.g, col.b);
                copyText(hex, `Palette #${index + 1}`);
            };

            card.addEventListener("click", selectCard);
            card.addEventListener("keydown", (e) => {
                if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    selectCard();
                }
            });

            paletteStrip.appendChild(card);
        });
    }

    // --- Picked Swatches History ---
    function addPickedSwatch(r, g, b) {
        const hex = rgbToHex(r, g, b);
        if (!pickedColors.some((c) => c.hex === hex)) {
            pickedColors.unshift({ r, g, b, hex });
            if (pickedColors.length > 24) pickedColors.pop();
            renderPickedList();
        }
    }

    function renderPickedList() {
        if (pickedColors.length === 0) {
            pickedSection.hidden = true;
            return;
        }
        pickedSection.hidden = false;
        pickedList.innerHTML = "";

        pickedColors.forEach((item, idx) => {
            const chip = document.createElement("div");
            chip.className = "picked-chip";
            chip.innerHTML = `
                <span class="picked-dot" style="background-color: ${item.hex};"></span>
                <span class="picked-code">${item.hex}</span>
                <button type="button" class="picked-remove" aria-label="Remove ${item.hex}">&times;</button>
            `;

            chip.addEventListener("click", (e) => {
                if (e.target.classList.contains("picked-remove")) {
                    pickedColors.splice(idx, 1);
                    renderPickedList();
                    return;
                }
                updateInspector(item.r, item.g, item.b);
                copyText(item.hex, "Swatch");
            });

            pickedList.appendChild(chip);
        });
    }

    // --- Pixel Reading & Magnifier Loupe ---
    function getSampledColor(x, y) {
        if (!pixelData) return { r: 0, g: 0, b: 0, a: 255 };
        let rSum = 0, gSum = 0, bSum = 0, aSum = 0, count = 0;

        for (let dy = -sampleRadius; dy <= sampleRadius; dy++) {
            for (let dx = -sampleRadius; dx <= sampleRadius; dx++) {
                const px = clamp(x + dx, 0, imgWidth - 1);
                const py = clamp(y + dy, 0, imgHeight - 1);
                const idx = (py * imgWidth + px) * 4;
                rSum += pixelData[idx];
                gSum += pixelData[idx + 1];
                bSum += pixelData[idx + 2];
                aSum += pixelData[idx + 3];
                count++;
            }
        }

        return {
            r: Math.round(rSum / count),
            g: Math.round(gSum / count),
            b: Math.round(bSum / count),
            a: Math.round(aSum / count)
        };
    }

    function applyZoomTransform() {
        imageCanvas.style.transform = `translate(${panX}px, ${panY}px) scale(${zoomScale})`;
        zoomReadout.textContent = `${Math.round(zoomScale * 100)}%`;
        pickMarker.hidden = true;
    }

    function setZoom(nextScale) {
        zoomScale = clamp(nextScale, 1, 8);
        if (zoomScale === 1) {
            panX = 0;
            panY = 0;
        }
        applyZoomTransform();
    }

    function drawLoupe(cx, cy, hex) {
        const grid = 11; // 11x11 pixels
        const half = Math.floor(grid / 2);
        const size = loupeCanvas.width;
        const cell = size / grid;

        loupeCtx.clearRect(0, 0, size, size);
        loupeCtx.imageSmoothingEnabled = false;

        for (let dy = -half; dy <= half; dy++) {
            for (let dx = -half; dx <= half; dx++) {
                const px = cx + dx;
                const py = cy + dy;
                if (px >= 0 && px < imgWidth && py >= 0 && py < imgHeight) {
                    const idx = (py * imgWidth + px) * 4;
                    loupeCtx.fillStyle = `rgb(${pixelData[idx]}, ${pixelData[idx + 1]}, ${pixelData[idx + 2]})`;
                } else {
                    loupeCtx.fillStyle = "#1b2b26";
                }
                loupeCtx.fillRect((dx + half) * cell, (dy + half) * cell, Math.ceil(cell), Math.ceil(cell));
            }
        }

        // Subtle pixel grid lines
        loupeCtx.strokeStyle = "rgba(255,255,255,0.16)";
        loupeCtx.lineWidth = 1;
        for (let i = 1; i < grid; i++) {
            const pos = Math.round(i * cell) + 0.5;
            loupeCtx.beginPath();
            loupeCtx.moveTo(pos, 0);
            loupeCtx.lineTo(pos, size);
            loupeCtx.stroke();
            loupeCtx.beginPath();
            loupeCtx.moveTo(0, pos);
            loupeCtx.lineTo(size, pos);
            loupeCtx.stroke();
        }

        // Center pixel highlight
        const centerPos = half * cell;
        loupeCtx.strokeStyle = "#ffffff";
        loupeCtx.lineWidth = 2;
        loupeCtx.strokeRect(centerPos, centerPos, cell, cell);
        loupeCtx.strokeStyle = "#1b2b26";
        loupeCtx.lineWidth = 1;
        loupeCtx.strokeRect(centerPos - 1, centerPos - 1, cell + 2, cell + 2);

        loupeReadout.textContent = hex;
    }

    function pointerToCanvasCoords(clientX, clientY) {
        const rect = imageCanvas.getBoundingClientRect();
        if (rect.width === 0 || rect.height === 0) return null;
        if (clientX < rect.left || clientX > rect.right || clientY < rect.top || clientY > rect.bottom) {
            return null;
        }
        const scaleX = imgWidth / rect.width;
        const scaleY = imgHeight / rect.height;
        const x = clamp(Math.floor((clientX - rect.left) * scaleX), 0, imgWidth - 1);
        const y = clamp(Math.floor((clientY - rect.top) * scaleY), 0, imgHeight - 1);

        const stageRect = canvasStage.getBoundingClientRect();
        return {
            x,
            y,
            stageX: clientX - stageRect.left,
            stageY: clientY - stageRect.top
        };
    }

    function handlePointerMove(clientX, clientY) {
        const pos = pointerToCanvasCoords(clientX, clientY);
        if (!pos) {
            loupe.hidden = true;
            return;
        }
        const col = getSampledColor(pos.x, pos.y);
        const hex = rgbToHex(col.r, col.g, col.b);

        coordsReadout.textContent = `X: ${pos.x}, Y: ${pos.y}`;
        loupe.hidden = false;
        loupe.style.left = `${pos.stageX}px`;
        loupe.style.top = `${pos.stageY}px`;
        drawLoupe(pos.x, pos.y, hex);
    }

    function handlePointerPick(clientX, clientY) {
        const pos = pointerToCanvasCoords(clientX, clientY);
        if (!pos) return;
        const col = getSampledColor(pos.x, pos.y);
        const hex = rgbToHex(col.r, col.g, col.b);

        pickMarker.hidden = false;
        pickMarker.style.left = `${pos.stageX}px`;
        pickMarker.style.top = `${pos.stageY}px`;
        pickMarker.style.backgroundColor = hex;

        updateInspector(col.r, col.g, col.b, col.a);
        addPickedSwatch(col.r, col.g, col.b);
    }

    canvasStage.addEventListener("pointermove", (e) => {
        if (isDraggingPan) {
            panX += e.clientX - dragStartX;
            panY += e.clientY - dragStartY;
            dragStartX = e.clientX;
            dragStartY = e.clientY;
            applyZoomTransform();
            return;
        }
        if (isPanMode || spacePressed) {
            loupe.hidden = true;
            return;
        }
        handlePointerMove(e.clientX, e.clientY);
        if (e.buttons === 1) {
            handlePointerPick(e.clientX, e.clientY);
        }
    });

    canvasStage.addEventListener("pointerleave", () => {
        loupe.hidden = true;
        isDraggingPan = false;
    });

    canvasStage.addEventListener("pointerup", () => {
        isDraggingPan = false;
    });

    canvasStage.addEventListener("pointerdown", (e) => {
        if (isPanMode || spacePressed || e.button === 1) {
            e.preventDefault();
            isDraggingPan = true;
            dragStartX = e.clientX;
            dragStartY = e.clientY;
            loupe.hidden = true;
            return;
        }
        handlePointerMove(e.clientX, e.clientY);
        handlePointerPick(e.clientX, e.clientY);
    });

    canvasStage.addEventListener("wheel", (e) => {
        e.preventDefault();
        const factor = e.deltaY < 0 ? 1.2 : 1 / 1.2;
        setZoom(zoomScale * factor);
    }, { passive: false });

    zoomInBtn.addEventListener("click", () => setZoom(zoomScale * 1.25));
    zoomOutBtn.addEventListener("click", () => setZoom(zoomScale / 1.25));
    zoomResetBtn.addEventListener("click", () => setZoom(1));
    panToggleBtn.addEventListener("click", () => {
        isPanMode = !isPanMode;
        panToggleBtn.classList.toggle("active", isPanMode);
        canvasStage.classList.toggle("pan-mode", isPanMode);
        if (isPanMode) loupe.hidden = true;
    });

    window.addEventListener("keydown", (e) => {
        if (e.code === "Space" && !studioWorkspace.hidden && document.activeElement.tagName !== "INPUT") {
            spacePressed = true;
            canvasStage.classList.add("pan-mode");
            loupe.hidden = true;
        }
    });

    window.addEventListener("keyup", (e) => {
        if (e.code === "Space") {
            spacePressed = false;
            isDraggingPan = false;
            if (!isPanMode) canvasStage.classList.remove("pan-mode");
        }
    });

    // --- Image Loading (File, Drop, Paste, Direct CORS URL, Built-in Samples) ---
    function loadImageSource(src, name = "image.png", isRemoteUrl = false) {
        const img = new Image();
        if (isRemoteUrl) {
            img.crossOrigin = "anonymous";
        }
        img.onload = () => {
            const maxDim = 2000;
            let w = img.naturalWidth || img.width;
            let h = img.naturalHeight || img.height;
            if (w > maxDim || h > maxDim) {
                const ratio = Math.min(maxDim / w, maxDim / h);
                w = Math.round(w * ratio);
                h = Math.round(h * ratio);
            }

            imgWidth = w;
            imgHeight = h;
            imageCanvas.width = w;
            imageCanvas.height = h;
            ctx.clearRect(0, 0, w, h);
            ctx.drawImage(img, 0, 0, w, h);

            try {
                pixelData = ctx.getImageData(0, 0, w, h).data;
            } catch {
                showToast("Remote host blocks CORS pixel access. Copy/paste image instead.");
                return;
            }

            currentFileName = name;
            imageMetaBadge.textContent = `${name} • ${img.naturalWidth || w} × ${img.naturalHeight || h}`;

            setZoom(1);
            uploadPanel.hidden = true;
            studioWorkspace.hidden = false;
            pickMarker.hidden = true;

            extractDominantPalette(paletteCount);
            if (dominantPalette.length > 0) {
                const top = dominantPalette[0];
                updateInspector(top.r, top.g, top.b);
            }
        };
        img.onerror = () => {
            showToast(isRemoteUrl ? "Could not load URL (blocked by CORS or invalid image)" : "Could not decode image file");
        };
        img.src = src;
    }

    function handleFile(file) {
        if (!file || !file.type.startsWith("image/")) {
            showToast("Please select a valid image file");
            return;
        }
        const reader = new FileReader();
        reader.onload = (e) => loadImageSource(e.target.result, file.name);
        reader.readAsDataURL(file);
    }

    // Built-in Client-Side Sample Generator
    function loadSample(type) {
        const off = document.createElement("canvas");
        off.width = 960;
        off.height = 640;
        const octx = off.getContext("2d");

        if (type === "sunset") {
            const sky = octx.createLinearGradient(0, 0, 0, 640);
            sky.addColorStop(0, "#1e1b4b");
            sky.addColorStop(0.38, "#9d174d");
            sky.addColorStop(0.68, "#ea580c");
            sky.addColorStop(1, "#fde047");
            octx.fillStyle = sky;
            octx.fillRect(0, 0, 960, 640);

            octx.fillStyle = "#fef08a";
            octx.beginPath();
            octx.arc(480, 390, 95, 0, Math.PI * 2);
            octx.fill();

            octx.fillStyle = "#2e1065";
            octx.beginPath();
            octx.moveTo(0, 500);
            octx.lineTo(240, 410);
            octx.lineTo(480, 480);
            octx.lineTo(740, 390);
            octx.lineTo(960, 490);
            octx.lineTo(960, 640);
            octx.lineTo(0, 640);
            octx.closePath();
            octx.fill();
            loadImageSource(off.toDataURL("image/png"), "sunset-gradient.png");
        } else if (type === "botanical") {
            octx.fillStyle = "#f4f1ea";
            octx.fillRect(0, 0, 960, 640);

            octx.fillStyle = "#1b4332";
            octx.beginPath();
            octx.ellipse(340, 320, 180, 240, -0.35, 0, Math.PI * 2);
            octx.fill();

            octx.fillStyle = "#2d6a4f";
            octx.beginPath();
            octx.ellipse(540, 290, 160, 210, 0.4, 0, Math.PI * 2);
            octx.fill();

            octx.fillStyle = "#52b788";
            octx.beginPath();
            octx.ellipse(450, 420, 130, 160, 0.1, 0, Math.PI * 2);
            octx.fill();

            octx.fillStyle = "#d97706";
            octx.beginPath();
            octx.arc(690, 460, 72, 0, Math.PI * 2);
            octx.fill();

            octx.fillStyle = "#b45309";
            octx.fillRect(620, 510, 140, 90);
            loadImageSource(off.toDataURL("image/png"), "botanical-studio.png");
        } else {
            octx.fillStyle = "#f8f5ee";
            octx.fillRect(0, 0, 960, 640);

            octx.fillStyle = "#0f766e";
            octx.fillRect(80, 80, 320, 480);

            octx.fillStyle = "#e11d48";
            octx.beginPath();
            octx.arc(580, 240, 140, 0, Math.PI * 2);
            octx.fill();

            octx.fillStyle = "#eab308";
            octx.beginPath();
            octx.moveTo(460, 560);
            octx.lineTo(860, 560);
            octx.lineTo(660, 260);
            octx.closePath();
            octx.fill();

            octx.fillStyle = "#1e293b";
            octx.fillRect(240, 280, 260, 90);
            loadImageSource(off.toDataURL("image/png"), "bauhaus-geometry.png");
        }
    }

    // Upload Events
    uploadArea.addEventListener("click", (e) => {
        if (e.target.closest(".sample-btn") || e.target.closest("#url-import-bar")) return;
        fileInput.click();
    });

    function triggerUrlLoad() {
        const url = imageUrlInput.value.trim();
        if (!url) {
            showToast("Enter a direct image URL");
            return;
        }
        const fileName = url.split("/").pop()?.split("?")[0] || "remote-image.png";
        loadImageSource(url, fileName, true);
    }

    loadUrlBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        triggerUrlLoad();
    });

    imageUrlInput.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
            e.preventDefault();
            triggerUrlLoad();
        }
    });

    uploadArea.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            fileInput.click();
        }
    });

    fileInput.addEventListener("change", (e) => {
        if (e.target.files[0]) handleFile(e.target.files[0]);
        fileInput.value = "";
    });

    uploadArea.addEventListener("dragover", (e) => {
        e.preventDefault();
        uploadArea.classList.add("drag-over");
    });

    uploadArea.addEventListener("dragleave", () => {
        uploadArea.classList.remove("drag-over");
    });

    uploadArea.addEventListener("drop", (e) => {
        e.preventDefault();
        uploadArea.classList.remove("drag-over");
        if (e.dataTransfer.files[0]) handleFile(e.dataTransfer.files[0]);
    });

    // Global Paste Support (Ctrl+V)
    window.addEventListener("paste", (e) => {
        const items = e.clipboardData?.items;
        if (!items) return;
        for (const item of items) {
            if (item.type.startsWith("image/")) {
                const file = item.getAsFile();
                if (file) handleFile(file);
                break;
            }
        }
    });

    document.querySelectorAll(".sample-btn").forEach((btn) => {
        btn.addEventListener("click", (e) => {
            e.stopPropagation();
            loadSample(btn.dataset.sample);
        });
    });

    changeImageBtn.addEventListener("click", () => {
        studioWorkspace.hidden = true;
        uploadPanel.hidden = false;
        pixelData = null;
    });

    // Sample Radius Toggle
    document.querySelectorAll("[data-radius]").forEach((btn) => {
        btn.addEventListener("click", () => {
            document.querySelectorAll("[data-radius]").forEach((b) => b.classList.remove("active"));
            btn.classList.add("active");
            sampleRadius = parseInt(btn.dataset.radius, 10);
        });
    });

    // Palette Count Toggle
    document.querySelectorAll(".palette-count-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
            document.querySelectorAll(".palette-count-btn").forEach((b) => b.classList.remove("active"));
            btn.classList.add("active");
            paletteCount = parseInt(btn.dataset.count, 10);
            extractDominantPalette(paletteCount);
        });
    });

    // Native Screen EyeDropper
    screenEyedropperBtn.addEventListener("click", async () => {
        if (!("EyeDropper" in window)) return;
        try {
            const eyeDropper = new window.EyeDropper();
            const result = await eyeDropper.open();
            const rgb = hexToRgb(result.sRGBHex);
            updateInspector(rgb.r, rgb.g, rgb.b);
            addPickedSwatch(rgb.r, rgb.g, rgb.b);
            copyText(result.sRGBHex.toUpperCase(), "Screen Color");
        } catch {
            // User cancelled eyedropper
        }
    });

    // Copy Format Buttons
    document.querySelectorAll(".copy-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
            const target = document.getElementById(btn.dataset.copyTarget);
            if (target) copyText(target.textContent, "Copied");
        });
    });

    saveSwatchBtn.addEventListener("click", () => {
        addPickedSwatch(currentColor.r, currentColor.g, currentColor.b);
        showToast(`Saved ${rgbToHex(currentColor.r, currentColor.g, currentColor.b)}`);
    });

    copyAllFormatsBtn.addEventListener("click", () => {
        const text = [
            `HEX: ${valHex.textContent}`,
            `RGB: ${valRgb.textContent}`,
            `RGBA: ${valRgba.textContent}`,
            `HSL: ${valHsl.textContent}`,
            `HSV: ${valHsv.textContent}`,
            `OKLCH: ${valOklch.textContent}`,
            `CMYK: ${valCmyk.textContent}`
        ].join("\n");
        copyText(text, "All Formats");
    });

    // --- Palette Exports (100% Browser) ---
    document.getElementById("export-css-btn").addEventListener("click", () => {
        const lines = dominantPalette.map((c, i) => `  --palette-${i + 1}: ${rgbToHex(c.r, c.g, c.b)};`);
        copyText(`:root {\n${lines.join("\n")}\n}`, "CSS Variables");
    });

    document.getElementById("export-tw-btn").addEventListener("click", () => {
        const entries = dominantPalette.map((c, i) => `  "brand-${i + 1}": "${rgbToHex(c.r, c.g, c.b)}",`);
        copyText(`colors: {\n${entries.join("\n")}\n}`, "Tailwind Config");
    });

    document.getElementById("export-json-btn").addEventListener("click", () => {
        const data = dominantPalette.map((c) => ({
            name: nearestColorName(c.r, c.g, c.b),
            hex: rgbToHex(c.r, c.g, c.b),
            rgb: `rgb(${c.r}, ${c.g}, ${c.b})`,
            percentage: c.pct
        }));
        copyText(JSON.stringify(data, null, 2), "JSON Palette");
    });

    document.getElementById("export-svg-btn").addEventListener("click", () => {
        const w = dominantPalette.length * 140;
        const rects = dominantPalette.map((c, i) => {
            const hex = rgbToHex(c.r, c.g, c.b);
            return `<g transform="translate(${i * 140},0)">
  <rect width="140" height="160" fill="${hex}"/>
  <rect y="160" width="140" height="50" fill="#ffffff"/>
  <text x="14" y="190" font-family="monospace" font-size="14" fill="#1b2b26">${hex}</text>
</g>`;
        }).join("\n");

        const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="210" viewBox="0 0 ${w} 210">${rects}</svg>`;
        const blob = new Blob([svg], { type: "image/svg+xml" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `palette-${currentFileName.replace(/\.[^.]+$/, "")}.svg`;
        a.click();
        URL.revokeObjectURL(url);
        showToast("Downloaded SVG palette");
    });

    document.getElementById("export-png-btn").addEventListener("click", () => {
        const pad = 48;
        const width = 1200;
        const height = 560;
        const out = document.createElement("canvas");
        out.width = width;
        out.height = height;
        const octx = out.getContext("2d");

        octx.fillStyle = "#f9f7f2";
        octx.fillRect(0, 0, width, height);

        octx.fillStyle = "#1b2b26";
        octx.font = "bold 30px sans-serif";
        octx.fillText("Color Palette", pad, 64);

        octx.fillStyle = "#5f706a";
        octx.font = "16px monospace";
        octx.fillText(`${currentFileName} • Extracted 100% locally`, pad, 94);

        const gap = 16;
        const availW = width - pad * 2 - gap * (dominantPalette.length - 1);
        const cardW = availW / dominantPalette.length;
        const cardY = 130;
        const cardH = 360;

        dominantPalette.forEach((c, i) => {
            const x = pad + i * (cardW + gap);
            const hex = rgbToHex(c.r, c.g, c.b);

            octx.fillStyle = "#ffffff";
            octx.fillRect(x, cardY, cardW, cardH);

            octx.fillStyle = hex;
            octx.fillRect(x, cardY, cardW, cardH - 76);

            octx.fillStyle = "#1b2b26";
            octx.font = "bold 18px monospace";
            octx.fillText(hex, x + 12, cardY + cardH - 42);

            octx.fillStyle = "#5f706a";
            octx.font = "13px sans-serif";
            octx.fillText(nearestColorName(c.r, c.g, c.b), x + 12, cardY + cardH - 18);
        });

        out.toBlob((blob) => {
            if (!blob) return;
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            a.download = `palette-${currentFileName.replace(/\.[^.]+$/, "")}.png`;
            a.click();
            URL.revokeObjectURL(url);
            showToast("Downloaded PNG palette card");
        }, "image/png");
    });

    copyPickedCssBtn.addEventListener("click", () => {
        const lines = pickedColors.map((c, i) => `  --swatch-${i + 1}: ${c.hex};`);
        copyText(`:root {\n${lines.join("\n")}\n}`, "Picked CSS");
    });

    clearPickedBtn.addEventListener("click", () => {
        pickedColors = [];
        renderPickedList();
    });

    // Accordion FAQ Interaction
    document.querySelectorAll(".accordion-header").forEach((header) => {
        header.addEventListener("click", () => {
            const content = header.nextElementSibling;
            const isActive = header.classList.toggle("active");
            if (isActive) {
                content.style.maxHeight = `${content.scrollHeight}px`;
            } else {
                content.style.maxHeight = null;
            }
        });
    });
})();
