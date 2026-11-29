// Ordered-dither flower field.
// Draws a low-resolution field of flowers onto every <canvas class="field">,
// thresholded against an 8x8 Bayer matrix (the same trick old consoles used
// to fake gradients with a tiny palette). The hero canvas grows its flowers
// once on load, and clicking it plants a new one.
(function () {
  "use strict";

  var BAYER = [
    0, 32, 8, 40, 2, 34, 10, 42,
    48, 16, 56, 24, 50, 18, 58, 26,
    12, 44, 4, 36, 14, 46, 6, 38,
    60, 28, 52, 20, 62, 30, 54, 22,
    3, 35, 11, 43, 1, 33, 9, 41,
    51, 19, 59, 27, 49, 17, 57, 25,
    15, 47, 7, 39, 13, 45, 5, 37,
    63, 31, 55, 23, 61, 29, 53, 21
  ];

  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function hexToRgb(hex) {
    hex = hex.trim().replace("#", "");
    if (hex.length === 3) hex = hex.replace(/./g, "$&$&");
    var n = parseInt(hex, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }

  function palette() {
    var css = getComputedStyle(document.documentElement);
    function v(name, fallback) { return hexToRgb(css.getPropertyValue(name) || fallback); }
    // index: 0 background, 1 ink, 2 bloom, 3 pollen
    return [v("--paper-2", "#e2e5ec"), v("--ink", "#1d2033"), v("--bloom", "#d6336c"), v("--pollen", "#f2b33d")];
  }

  // Small seeded PRNG so each project's thumbnail is stable between visits.
  function rng(seedStr) {
    var h = 1779033703 ^ seedStr.length;
    for (var i = 0; i < seedStr.length; i++) {
      h = Math.imul(h ^ seedStr.charCodeAt(i), 3432918353);
      h = (h << 13) | (h >>> 19);
    }
    return function () {
      h = Math.imul(h ^ (h >>> 16), 2246822507);
      h = Math.imul(h ^ (h >>> 13), 3266489909);
      h ^= h >>> 16;
      return (h >>> 0) / 4294967296;
    };
  }

  function ease(t) { t = Math.min(1, Math.max(0, t)); return 1 - Math.pow(1 - t, 3); }

  function Field(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.hero = canvas.classList.contains("field--hero");
    this.cell = this.hero ? 4 : 3;
    this.rand = rng(canvas.getAttribute("data-seed") || "field");
    this.hill = [this.rand() * 6.28, this.rand() * 6.28, 1.5 + this.rand() * 2, 4 + this.rand() * 3];
    this.flowers = [];
    this.start = performance.now();
    this.running = false;
    this.resize();
    this.seedFlowers();
  }

  Field.prototype.horizon = function (x) {
    // x in 0..1, returns ground height as a fraction of canvas height
    var h = this.hill;
    return 0.72 + 0.05 * Math.sin(x * h[2] + h[0]) + 0.025 * Math.sin(x * h[3] + h[1]);
  };

  Field.prototype.resize = function () {
    var r = this.canvas.getBoundingClientRect();
    var w = Math.max(16, Math.round(r.width / this.cell));
    var h = Math.max(10, Math.round(r.height / this.cell));
    if (w === this.w && h === this.h) return false;
    this.w = w; this.h = h;
    this.canvas.width = w; this.canvas.height = h;
    this.img = this.ctx.createImageData(w, h);
    this.buf = new Uint8Array(w * h);
    return true;
  };

  Field.prototype.makeFlower = function (x, headY, delay) {
    var r = this.rand;
    return {
      x: x,                                   // 0..1
      head: headY,                            // 0..1, where the flower head ends up
      size: 0.045 + r() * 0.05,               // radius as a fraction of height
      petals: 5 + Math.floor(r() * 3),
      turn: r() * Math.PI,
      lean: (r() - 0.5) * 0.04,
      born: delay
    };
  };

  Field.prototype.seedFlowers = function () {
    var cssW = this.w * this.cell;
    var count = this.hero ? Math.max(5, Math.min(14, Math.round(cssW / 95))) : 4;
    var now = performance.now();
    for (var i = 0; i < count; i++) {
      var x = 0.05 + 0.9 * (i + 0.2 + this.rand() * 0.6) / count;
      var ground = this.horizon(x);
      var head = ground - (0.18 + this.rand() * 0.38);
      var delay = this.hero && !reduceMotion ? now + 150 + i * 110 + this.rand() * 250 : -1e9;
      this.flowers.push(this.makeFlower(x, Math.max(0.12, head), delay));
    }
    this.flowers.sort(function (a, b) { return a.size - b.size; });
  };

  Field.prototype.plant = function (fx, fy) {
    var ground = this.horizon(fx);
    var head = Math.min(fy, ground - 0.08);
    var f = this.makeFlower(fx, Math.max(0.08, head), reduceMotion ? -1e9 : performance.now());
    f.size = 0.06 + this.rand() * 0.04;
    this.flowers.push(f);
    this.play();
  };

  Field.prototype.draw = function (now) {
    var w = this.w, h = this.h, buf = this.buf;
    var x, y, i, t;
    var growing = false;

    // Ground and a faint haze above the horizon.
    for (x = 0; x < w; x++) {
      var g = this.horizon(x / w) * h;
      for (y = 0; y < h; y++) {
        t = (BAYER[(y & 7) * 8 + (x & 7)] + 0.5) / 64;
        var d;
        if (y >= g) d = 0.55 + 0.6 * ((y - g) / (h - g + 1));
        else d = Math.max(0, 0.22 - (g - y) / (h * 0.9)) ;
        buf[y * w + x] = d > t ? 1 : 0;
      }
    }

    // Flowers: a stem, a dithered petal rosette, a pollen centre.
    for (var k = 0; k < this.flowers.length; k++) {
      var f = this.flowers[k];
      var age = (now - f.born) / 1400;
      if (age < 1.6) growing = true;
      var stemGrow = ease(age);
      var headGrow = ease((age - 0.35) / 0.9);
      if (stemGrow <= 0) continue;

      var baseX = f.x * w;
      var baseY = this.horizon(f.x) * h + 2;
      var topY = baseY - (baseY - f.head * h) * stemGrow;
      var topX = baseX + f.lean * h * stemGrow;

      for (y = Math.floor(topY); y < baseY && y < h; y++) {
        if (y < 0) continue;
        var s = (y - topY) / Math.max(1, baseY - topY);
        var sx = Math.round(topX + (baseX - topX) * s);
        if (sx >= 0 && sx < w) buf[y * w + sx] = 1;
      }

      if (headGrow <= 0) continue;
      var R = f.size * h * headGrow;
      var x0 = Math.max(0, Math.floor(topX - R)), x1 = Math.min(w - 1, Math.ceil(topX + R));
      var y0 = Math.max(0, Math.floor(topY - R)), y1 = Math.min(h - 1, Math.ceil(topY + R));
      for (y = y0; y <= y1; y++) {
        for (x = x0; x <= x1; x++) {
          var dx = x - topX, dy = y - topY;
          var dist = Math.sqrt(dx * dx + dy * dy);
          var ang = Math.atan2(dy, dx);
          var edge = R * (0.62 + 0.38 * Math.abs(Math.cos(f.petals * 0.5 * (ang - f.turn))));
          if (dist > edge) continue;
          t = (BAYER[(y & 7) * 8 + (x & 7)] + 0.5) / 64;
          i = y * w + x;
          if (dist < R * 0.3) {
            buf[i] = (0.95 - dist / (R * 0.6)) > t ? 3 : 2;
          } else {
            buf[i] = (1.05 - 0.55 * dist / edge) > t ? 2 : buf[i];
          }
        }
      }
    }

    var pal = this.pal || (this.pal = palette());
    var data = this.img.data;
    for (i = 0; i < buf.length; i++) {
      var c = pal[buf[i]], o = i * 4;
      data[o] = c[0]; data[o + 1] = c[1]; data[o + 2] = c[2]; data[o + 3] = 255;
    }
    this.ctx.putImageData(this.img, 0, 0);
    return growing;
  };

  Field.prototype.play = function () {
    if (this.running) return;
    this.running = true;
    var self = this;
    function frame(now) {
      var more = self.draw(now);
      if (more) requestAnimationFrame(frame);
      else self.running = false;
    }
    requestAnimationFrame(frame);
  };

  function init() {
    var canvases = document.querySelectorAll("canvas.field");
    var fields = [];
    for (var i = 0; i < canvases.length; i++) {
      var field = new Field(canvases[i]);
      fields.push(field);
      if (field.hero) {
        field.play();
        (function (f) {
          f.canvas.parentNode.addEventListener("click", function (e) {
            var r = f.canvas.getBoundingClientRect();
            f.plant((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
          });
        })(field);
      } else {
        field.draw(performance.now());
      }
    }

    if ("ResizeObserver" in window) {
      var ro = new ResizeObserver(function () {
        fields.forEach(function (f) { if (f.resize()) f.draw(performance.now()); });
      });
      fields.forEach(function (f) { ro.observe(f.canvas); });
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
