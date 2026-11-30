// EMBERVEIL — input.js: keyboard + mouse, buffer input sekali-tekan.
export class Input {
  constructor(canvas) {
    this.keys = new Set();
    this.pressed = new Set(); // tombol yang baru ditekan sejak frame lalu (sekali pakai)
    this.mouseX = 0; this.mouseY = 0; // posisi mouse dalam koordinat canvas
    this.clickQueue = [];    // klik {x, y} yang belum diproses
    this.canvas = canvas;
    this._onKeyDown = (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
      if (!e.repeat) this.pressed.add(e.key.length === 1 ? e.key.toLowerCase() : e.key);
      this.keys.add(e.key.length === 1 ? e.key.toLowerCase() : e.key);
    };
    this._onKeyUp = (e) => this.keys.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key);
    this._onMouse = (e) => {
      const r = canvas.getBoundingClientRect();
      this.mouseX = (e.clientX - r.left) * (canvas.width / r.width);
      this.mouseY = (e.clientY - r.top) * (canvas.height / r.height);
    };
    this._onClick = (e) => { this._onMouse(e); this.clickQueue.push({ x: this.mouseX, y: this.mouseY }); };
    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    canvas.addEventListener('mousemove', this._onMouse);
    canvas.addEventListener('mousedown', this._onClick);
  }
  down(k) { return this.keys.has(k); }
  // true sekali saja pada frame tombol ditekan; konsumsi di akhir frame.
  hit(k) { return this.pressed.has(k); }
  // Hapus tombol sekali-tekan dari buffer (dipanggil step pertama yang memakainya,
  // supaya fixed-step ganda dalam satu frame tidak memicu aksi yang sama 2x).
  consume(...ks) { for (const k of ks) this.pressed.delete(k); }
  axis() {
    let x = 0, y = 0;
    if (this.down('a') || this.down('ArrowLeft')) x -= 1;
    if (this.down('d') || this.down('ArrowRight')) x += 1;
    if (this.down('w') || this.down('ArrowUp')) y -= 1;
    if (this.down('s') || this.down('ArrowDown')) y += 1;
    if (x && y) { x *= Math.SQRT1_2; y *= Math.SQRT1_2; }
    return { x, y };
  }
  endFrame() { this.pressed.clear(); }
}
