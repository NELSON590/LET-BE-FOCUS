// Interactive image editor — vanilla JS canvas
(function () {
  "use strict";

  // DOM refs
  const fileInput = document.getElementById("fileInput");
  const dropZone = document.getElementById("dropZone");
  const canvasWrap = document.getElementById("canvasWrap");
  const canvas = document.getElementById("canvas");
  const ctx = canvas.getContext("2d");

  const downloadBtn = document.getElementById("downloadBtn");
  const resetBtn = document.getElementById("resetBtn");
  const newImageBtn = document.getElementById("newImageBtn");

  const rotateLeft = document.getElementById("rotateLeft");
  const rotateRight = document.getElementById("rotateRight");
  const flipH = document.getElementById("flipH");
  const flipV = document.getElementById("flipV");

  const presetGrid = document.getElementById("presetGrid");

  // Slider config: id -> { unit, default }
  const sliders = {
    brightness: { unit: "%", def: 100 },
    contrast: { unit: "%", def: 100 },
    saturation: { unit: "%", def: 100 },
    grayscale: { unit: "%", def: 0 },
    sepia: { unit: "%", def: 0 },
    hue: { unit: "°", def: 0 },
    blur: { unit: "px", def: 0 },
  };

  // Editor state
  const state = {
    img: null,
    rotation: 0, // degrees, multiples of 90
    flipH: false,
    flipV: false,
    filters: {
      brightness: 100,
      contrast: 100,
      saturation: 100,
      grayscale: 0,
      sepia: 0,
      hue: 0,
      blur: 0,
    },
  };

  const presets = {
    original: { brightness: 100, contrast: 100, saturation: 100, grayscale: 0, sepia: 0, hue: 0, blur: 0 },
    vivid: { brightness: 105, contrast: 120, saturation: 150, grayscale: 0, sepia: 0, hue: 0, blur: 0 },
    bw: { brightness: 105, contrast: 110, saturation: 100, grayscale: 100, sepia: 0, hue: 0, blur: 0 },
    sepia: { brightness: 105, contrast: 95, saturation: 100, grayscale: 0, sepia: 70, hue: 0, blur: 0 },
    cool: { brightness: 100, contrast: 105, saturation: 110, grayscale: 0, sepia: 0, hue: 200, blur: 0 },
    warm: { brightness: 105, contrast: 100, saturation: 120, grayscale: 0, sepia: 30, hue: 20, blur: 0 },
  };

  // Build the CSS filter string from current filter state
  function buildFilter(f) {
    return [
      `brightness(${f.brightness}%)`,
      `contrast(${f.contrast}%)`,
      `saturate(${f.saturation}%)`,
      `grayscale(${f.grayscale}%)`,
      `sepia(${f.sepia}%)`,
      `hue-rotate(${f.hue}deg)`,
      `blur(${f.blur}px)`,
    ].join(" ");
  }

  // Render the image to the canvas with transforms + filters applied
  function render() {
    if (!state.img) return;
    const { img, rotation } = state;
    const swap = rotation % 180 !== 0;
    const w = img.naturalWidth;
    const h = img.naturalHeight;

    canvas.width = swap ? h : w;
    canvas.height = swap ? w : h;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.save();
    ctx.filter = buildFilter(state.filters);
    ctx.translate(canvas.width / 2, canvas.height / 2);
    ctx.rotate((rotation * Math.PI) / 180);
    ctx.scale(state.flipH ? -1 : 1, state.flipV ? -1 : 1);
    ctx.drawImage(img, -w / 2, -h / 2, w, h);
    ctx.restore();
  }

  // Load an image file into the editor
  function loadFile(file) {
    if (!file || !file.type.startsWith("image/")) {
      alert("Veuillez sélectionner un fichier image valide.");
      return;
    }
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => {
        state.img = img;
        state.rotation = 0;
        state.flipH = false;
        state.flipV = false;
        resetFilters(false);
        dropZone.hidden = true;
        canvasWrap.hidden = false;
        setEnabled(true);
        render();
      };
      img.onerror = () => alert("Impossible de charger cette image.");
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  }

  // Toggle enabled state of action buttons
  function setEnabled(on) {
    [downloadBtn, resetBtn, newImageBtn, rotateLeft, rotateRight, flipH, flipV].forEach((b) => {
      b.disabled = !on;
    });
  }

  // Reset sliders to defaults; optionally re-render
  function resetFilters(doRender = true) {
    Object.keys(sliders).forEach((id) => {
      const def = sliders[id].def;
      state.filters[id] = def;
      const input = document.getElementById(id);
      input.value = def;
      updateValLabel(id);
    });
    setActivePreset("original");
    if (doRender) render();
  }

  function updateValLabel(id) {
    const label = document.getElementById(id + "Val");
    if (label) label.textContent = state.filters[id] + sliders[id].unit;
  }

  function setActivePreset(name) {
    presetGrid.querySelectorAll(".preset").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.preset === name);
    });
  }

  // --- Event wiring ---

  fileInput.addEventListener("change", (e) => {
    if (e.target.files && e.target.files[0]) loadFile(e.target.files[0]);
  });

  // Drag & drop
  ["dragenter", "dragover"].forEach((evt) =>
    dropZone.addEventListener(evt, (e) => {
      e.preventDefault();
      dropZone.classList.add("dragover");
    })
  );
  ["dragleave", "drop"].forEach((evt) =>
    dropZone.addEventListener(evt, (e) => {
      e.preventDefault();
      dropZone.classList.remove("dragover");
    })
  );
  dropZone.addEventListener("drop", (e) => {
    const file = e.dataTransfer.files && e.dataTransfer.files[0];
    if (file) loadFile(file);
  });

  // Sliders
  Object.keys(sliders).forEach((id) => {
    const input = document.getElementById(id);
    input.addEventListener("input", () => {
      state.filters[id] = Number(input.value);
      updateValLabel(id);
      setActivePreset(""); // manual edit clears preset highlight
      render();
    });
  });

  // Presets
  presetGrid.addEventListener("click", (e) => {
    const btn = e.target.closest(".preset");
    if (!btn || !state.img) return;
    const p = presets[btn.dataset.preset];
    if (!p) return;
    Object.keys(p).forEach((id) => {
      state.filters[id] = p[id];
      const input = document.getElementById(id);
      if (input) input.value = p[id];
      updateValLabel(id);
    });
    setActivePreset(btn.dataset.preset);
    render();
  });

  // Transforms
  rotateLeft.addEventListener("click", () => {
    state.rotation = (state.rotation + 270) % 360;
    render();
  });
  rotateRight.addEventListener("click", () => {
    state.rotation = (state.rotation + 90) % 360;
    render();
  });
  flipH.addEventListener("click", () => {
    state.flipH = !state.flipH;
    render();
  });
  flipV.addEventListener("click", () => {
    state.flipV = !state.flipV;
    render();
  });

  // Reset
  resetBtn.addEventListener("click", () => {
    state.rotation = 0;
    state.flipH = false;
    state.flipV = false;
    resetFilters(true);
  });

  // Import another image
  newImageBtn.addEventListener("click", () => {
    state.img = null;
    setEnabled(false);
    canvasWrap.hidden = true;
    dropZone.hidden = false;
    fileInput.value = "";
  });

  // Download
  downloadBtn.addEventListener("click", () => {
    if (!state.img) return;
    canvas.toBlob((blob) => {
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "image-editee.png";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }, "image/png");
  });
})();
