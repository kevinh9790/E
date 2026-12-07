import Phaser from 'phaser';

const W = 640;
const H = 384;
const TILE = 16;
const ROOM = {
  entrance: { name: '神殿入口', type: 'safe', exits: { right: 'bats' }, objective: '循著苔痕，穿過神殿入口。' },
  bats: { name: '根廊', type: 'bats', exits: { left: 'entrance', right: 'puzzle' }, objective: '觀察蝙蝠俯衝的前兆，清出前方道路。' },
  puzzle: { name: '感應板大廳', type: 'puzzle', exits: { left: 'bats', right: 'baba', bottom: 'heart' }, objective: '越過石橋，抓住石塊推拉到感應板，打開東側石門。' },
  heart: { name: '祭壇側室', type: 'heart', exits: { top: 'puzzle' }, objective: '打開祭壇寶箱，找到心之碎片。' },
  baba: { name: '活根庭院', type: 'baba', exits: { left: 'puzzle', right: 'key' }, objective: '避開藤蔓正面，趁它收回時反擊。' },
  key: { name: '守門廊', type: 'stalfos', exits: { left: 'baba', right: 'boss' }, objective: '格擋骷髏戰士，取得頭目鑰匙。' },
  boss: { name: '森林核心室', type: 'boss', exits: { left: 'key', right: 'ending' }, objective: '讀懂守護者的攻擊，在核心暴露時揮劍。' },
};

const ENEMY_DATA = {
  bat: { hp: 2, color: 0x7163a9, speed: 59, label: '蝙蝠' },
  baba: { hp: 2, color: 0x67a661, speed: 33, label: '德庫樹藤怪' },
  stalfos: { hp: 2, color: 0xcbbd91, speed: 43, label: '骷髏戰士' },
};

class SoundBox {
  constructor() { this.context = null; this.musicTimer = null; this.note = 0; this.mode = 'explore'; this.ambientSource = null; }
  resume() {
    if (!this.context) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return;
      this.context = new AudioContext();
      this.startAmbient();
    }
    if (this.context.state === 'suspended') this.context.resume();
    if (!this.musicTimer) this.startMusic();
  }
  tone(freq, duration = 0.09, type = 'triangle', volume = 0.035, delay = 0) {
    if (!this.context) return;
    const now = this.context.currentTime + delay;
    const osc = this.context.createOscillator();
    const gain = this.context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain); gain.connect(this.context.destination);
    osc.start(now); osc.stop(now + duration + 0.02);
  }
  startAmbient() {
    const length = this.context.sampleRate * 2;
    const buffer = this.context.createBuffer(1, length, this.context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * .28;
    const source = this.context.createBufferSource();
    const filter = this.context.createBiquadFilter();
    const gain = this.context.createGain();
    source.buffer = buffer; source.loop = true;
    filter.type = 'lowpass'; filter.frequency.value = 420;
    gain.gain.value = .012;
    source.connect(filter); filter.connect(gain); gain.connect(this.context.destination);
    source.start(); this.ambientSource = source;
  }
  play(kind) {
    this.resume();
    const notes = {
      sword: [[420, .07, 'square', .022], [620, .08, 'triangle', .025, .035]],
      hit: [[185, .11, 'sawtooth', .035], [290, .08, 'square', .018, .05]],
      block: [[260, .12, 'triangle', .045], [520, .08, 'sine', .025, .035]],
      push: [[110, .12, 'triangle', .035], [146, .1, 'triangle', .023, .06]],
      plate: [[392, .16, 'sine', .035], [523, .22, 'sine', .03, .1], [659, .26, 'sine', .025, .2]],
      door: [[246, .2, 'triangle', .02], [196, .28, 'triangle', .023, .08]],
      chest: [[523, .12, 'sine', .04], [659, .14, 'sine', .04, .09], [784, .24, 'sine', .045, .18]],
      heartPiece: [[784, .11, 'sine', .035], [988, .15, 'sine', .04, .09], [1175, .32, 'sine', .035, .2]],
      key: [[660, .1, 'square', .03], [880, .2, 'sine', .035, .08]],
      damage: [[145, .18, 'sawtooth', .04], [92, .22, 'triangle', .03, .05]],
      boss: [[330, .14, 'triangle', .035], [247, .19, 'triangle', .025, .08]],
      rockfall: [[220, .2, 'sawtooth', .035], [110, .3, 'triangle', .035, .06]],
      coreOpen: [[587, .1, 'sine', .03], [784, .22, 'sine', .035, .08]],
      bossDefeat: [[196, .25, 'triangle', .035], [294, .25, 'sine', .035, .15], [440, .4, 'sine', .04, .3]],
      win: [[523, .2, 'sine', .04], [659, .22, 'sine', .035, .14], [784, .32, 'sine', .04, .28], [1047, .45, 'sine', .03, .45]],
    };
    for (const args of (notes[kind] || [])) this.tone(...args);
  }
  setMode(mode) {
    if (this.mode === mode) return;
    this.mode = mode; this.note = 0;
    if (this.musicTimer) { window.clearInterval(this.musicTimer); this.startMusic(); }
  }
  startMusic() {
    const tracks = {
      explore: [392, 494, 587, 494, 440, 523, 659, 523, 349, 440, 523, 440, 392, 494, 587, 659],
      combat: [330, 392, 494, 392, 349, 440, 523, 440, 294, 349, 440, 349, 330, 392, 494, 587],
      boss: [196, 247, 294, 247, 220, 277, 330, 277, 185, 220, 277, 330, 196, 247, 294, 370],
    };
    const beat = this.mode === 'explore' ? 430 : this.mode === 'combat' ? 315 : 285;
    this.musicTimer = window.setInterval(() => {
      if (!this.context || this.context.state !== 'running') return;
      const melody = tracks[this.mode] || tracks.explore;
      const i = this.note++ % melody.length;
      this.tone(melody[i], this.mode === 'explore' ? .3 : .2, this.mode === 'explore' ? 'sine' : 'triangle', .009);
      if (i % (this.mode === 'explore' ? 4 : 2) === 0) this.tone(melody[i] / 2, .42, 'triangle', .008, .02);
      if (this.mode !== 'explore' && i % 4 === 2) this.tone(melody[i] * 2, .055, 'square', .003, .06);
    }, beat);
  }
}

export class TempleScene extends Phaser.Scene {
  constructor() {
    super('Temple');
    this.sounds = new SoundBox();
    this.roomId = 'entrance';
    this.progress = null;
    this.enemies = [];
    this.player = null;
    this.invulnerable = 0;
    this.swordTime = 0;
    this.swordHit = new Set();
    this.pushDelay = 0;
    this.toastTimer = 0;
  }

  preload() {
    this.load.spritesheet('hero', 'assets/hero-sheet.svg', { frameWidth: 32, frameHeight: 32 });
    this.load.spritesheet('flora', 'assets/forest-flora.svg', { frameWidth: 32, frameHeight: 32 });
  }

  create() {
    this.keys = this.input.keyboard.addKeys('W,A,S,D,E,J,K,R,SHIFT,SPACE,UP,DOWN,LEFT,RIGHT,X,Z');
    this.input.mouse.disableContextMenu();
    this.input.on('pointerdown', (pointer) => {
      this.sounds.resume();
      if (pointer.button === 0) this.swingSword();
      if (pointer.button === 2) this.player.shield = true;
    });
    this.input.on('pointerup', (pointer) => { if (pointer.button === 2 && this.player) this.player.shield = false; });
    this.input.on('gameout', () => { if (this.player) this.player.shield = false; });
    this.keys.E.on('down', () => { this.sounds.resume(); this.interact(); });
    for (const key of [this.keys.J, this.keys.Z]) key.on('down', () => { this.sounds.resume(); this.swingSword(); });
    for (const key of [this.keys.SHIFT, this.keys.SPACE]) key.on('down', () => this.roll());
    this.keys.R.on('down', () => this.beginGrab());
    this.keys.R.on('up', () => { if (this.player) this.player.grabbing = false; });
    this.progress = this.newProgress();
    this.changeRoom('entrance', 'start');
    this.showToast('森林神殿的旅程開始了。');
    this.events.on('destroy', () => { if (this.sounds.musicTimer) window.clearInterval(this.sounds.musicTimer); });
  }

  newProgress() {
    return { cleared: {}, heartPiece: false, key: false, bossDefeated: false, forestHeartAcquired: false, levelComplete: false, bossHp: 6 };
  }

  changeRoom(id, from = 'start') {
    if (id === 'ending') { this.finishLevel(); return; }
    this.roomId = id;
    this.children.removeAll(true);
    const room = ROOM[id];
    this.enemies = [];
    this.boss = null; this.rock = null; this.rockView = null;
    this.chest = null; this.keyItem = null; this.forestHeart = null;
    this.lastPlateState = false; this.puzzleCaption = null;
    this.drawRoom(room);
    this.spawnRoomContent(room);
    const spawn = {
      start: [104, 194], left: [54, 194], right: [586, 194], top: [320, 49], bottom: [320, 335],
    }[from] || [320, 194];
    this.currentHealth = this.player?.health ?? this.currentHealth;
    this.makePlayer(spawn[0], spawn[1]);
    this.drawMechanisms();
    this.updateInterface();
    this.updateMusicMode();
    if (from !== 'start') this.sounds.play('door');
  }

  drawRoom(room) {
    const g = this.add.graphics();
    const seed = [...room.name].reduce((sum, char) => sum + char.charCodeAt(0), 0);
    const base = room.type === 'boss' ? 0x385345 : room.type === 'heart' ? 0x617552 : 0x78835b;
    const shades = [base, base + 0x030604, Math.max(0, base - 0x030503)];
    g.fillStyle(base, 1).fillRect(0, 0, W, H);
    for (let y = 0; y < H; y += TILE) for (let x = 0; x < W; x += TILE) {
      const n = (Math.floor(x / TILE) * 13 + Math.floor(y / TILE) * 7 + seed) % 9;
      g.fillStyle(shades[n % shades.length], 1).fillRect(x, y, TILE, TILE);
      g.lineStyle(1, 0x3b5947, .42).lineBetween(x, y + TILE - 1, x + TILE, y + TILE - 1).lineBetween(x + TILE - 1, y, x + TILE - 1, y + TILE);
      g.fillStyle(0x9da477, .22).fillRect(x + 2, y + 2, 2, 2);
      if (n === 1) g.fillStyle(0xc0b378, .3).fillRect(x + 5, y + 8, 5, 2);
      if (n === 6) g.fillStyle(0x3b593f, .38).fillRect(x + 9, y + 3, 3, 5);
    }
    g.fillStyle(0x375b60, 1).fillRect(0, 0, W, 24).fillRect(0, H - 24, W, 24).fillRect(0, 24, 24, H - 48).fillRect(W - 24, 24, 24, H - 48);
    g.fillStyle(0x58817a, 1).fillRect(0, 0, W, 5).fillRect(0, 0, 5, H).fillRect(0, H - 5, W, 5).fillRect(W - 5, 0, 5, H);
    g.lineStyle(2, 0xa8b88a, .9).strokeRect(25, 25, W - 50, H - 50);
    if (room.type === 'puzzle') this.drawWaterCrossing(g, seed);
    for (let x = 32; x < W - 24; x += TILE * 2) {
      g.fillStyle(0x8d9065, .25).fillRect(x, 18, 7, 5).fillRect(x + 8, H - 23, 5, 5);
    }
    for (let y = 35; y < H - 24; y += TILE * 2) g.fillStyle(0x8d9065, .24).fillRect(18, y, 6, 5).fillRect(W - 24, y + 7, 6, 5);
    this.drawDecor(g, room.type, seed);

    this.add.rectangle(44, 42, 148, 24, 0x18281f, .76).setOrigin(0).setStrokeStyle(1, 0xa6a876, .2);
    this.add.text(54, 48, room.name, { fontFamily: 'sans-serif', fontSize: '11px', color: '#e6e1c9', fontStyle: 'bold' }).setOrigin(0, 0);
    this.add.text(590, 45, `✦ ${String(Object.keys(this.progress.cleared).length + 1).padStart(2, '0')}`, { fontFamily: 'monospace', fontSize: '9px', color: '#d3c083' }).setOrigin(1, 0);

    if (room.type === 'safe') {
      this.add.rectangle(320, 292, 300, 52, 0x18271f, .82).setStrokeStyle(1, 0x9da77b, .25);
      this.add.text(320, 278, '古樹的低語', { fontFamily: 'serif', fontSize: '12px', color: '#dfcc8f' }).setOrigin(.5);
      this.add.text(320, 298, 'WASD 移動／面向　·　J 揮劍　·　K 舉盾　·　Shift 翻滾', { fontFamily: 'sans-serif', fontSize: '9px', color: '#f0ebcd' }).setOrigin(.5);
      this.add.text(320, 316, 'E 互動　·　R 抓住石塊後推拉　·　向東出發', { fontFamily: 'sans-serif', fontSize: '9px', color: '#c6d8a7' }).setOrigin(.5);
    }
    this.doorLayer = this.add.graphics().setDepth(1);
    this.mechanism = this.add.graphics().setDepth(2);
    this.enemyWarnings = this.add.graphics().setDepth(10);
    if (room.type === 'puzzle') this.puzzleCaption = this.add.text(550, 224, '感應板', { fontFamily: 'sans-serif', fontSize: '9px', color: '#c2b981' }).setOrigin(.5).setDepth(4);
    this.drawMechanisms();
  }

  drawDoorGap(g, room) {
    const exits = room.exits;
    const doors = [
      ['left', 0, 164, 28, 56], ['right', 612, 164, 28, 56], ['top', 292, 0, 56, 28], ['bottom', 292, 356, 56, 28],
    ];
    for (const [direction, x, y, w, h] of doors) {
      if (!exits[direction]) continue;
      const open = this.isDoorOpen(direction);
      g.fillStyle(open ? 0x111e18 : 0x5f5c43, 1).fillRect(x, y, w, h);
      if (open) {
        g.fillStyle(0xc0a966, .22).fillRect(x + (w > h ? 3 : 10), y + (h > w ? 4 : 8), w > h ? w - 6 : 36, h > w ? h - 8 : 32);
      } else {
        g.fillStyle(0x777250, 1).fillRect(x + 4, y + 4, w - 8, h - 8);
        g.lineStyle(2, 0xc5b477, .8);
        if (w > h) for (let i = 0; i < 4; i++) g.lineBetween(x + 10 + i * 12, y + 6, x + 10 + i * 12, y + h - 6);
        else for (let i = 0; i < 4; i++) g.lineBetween(x + 6, y + 9 + i * 12, x + w - 6, y + 9 + i * 12);
      }
      g.lineStyle(1, 0xdbca8b, .75).strokeRect(x + 1, y + 1, w - 2, h - 2);
      if (!open && direction === 'right' && room.type === 'puzzle') {
        g.fillStyle(0xdbbf75, 1).fillCircle(620, 192, 3);
      }
    }
  }

  drawWaterCrossing(g, seed) {
    const left = 256, right = 384, top = 30, bottom = H - 30;
    g.fillStyle(0x226b86, 1).fillRect(left, top, right - left, bottom - top);
    g.fillStyle(0x328fa5, 1).fillRect(left + 5, top + 5, right - left - 10, bottom - top - 10);
    g.fillStyle(0x53b2bc, .78);
    for (let y = top + 18; y < bottom - 10; y += 32) {
      const offset = (Math.floor(y / 32 + seed) % 2) * 14;
      for (let x = left + 14 + offset; x < right - 14; x += 42) g.fillRect(x, y, 12, 2);
    }
    g.lineStyle(3, 0x9bded0, .92).lineBetween(left + 2, top + 2, right - 2, top + 2).lineBetween(left + 2, bottom - 2, right - 2, bottom - 2);
    g.lineStyle(2, 0x42a6af, .95).lineBetween(left + 3, top + 8, left + 3, bottom - 8).lineBetween(right - 3, top + 8, right - 3, bottom - 8);

    // A fitted stone causeway crosses the water; the darker surface beside it is impassable.
    for (let x = left; x < right; x += TILE) {
      g.fillStyle((x / TILE) % 2 ? 0xc2b585 : 0xb3a675, 1).fillRect(x, 176, TILE, 32);
      g.fillStyle(0xe2d5a1, 1).fillRect(x + 2, 178, TILE - 4, 3);
      g.fillStyle(0x847b5a, 1).fillRect(x + 2, 203, TILE - 4, 3);
      g.lineStyle(1, 0x797954, .85).lineBetween(x, 192, x + TILE, 192);
    }
    g.lineStyle(2, 0xe6d7a1, 1).lineBetween(left, 174, right, 174).lineBetween(left, 210, right, 210);
  }

  drawDecor(g, type, seed) {
    for (let i = 0; i < 9; i++) {
      const x = 68 + ((i * 73 + seed * 3) % 500);
      const y = 72 + ((i * 47 + seed) % 234);
      if (Math.abs(x - 320) < 45 && Math.abs(y - 192) < 35) continue;
      if (type === 'puzzle' && x > 248 && x < 392 && (y < 171 || y > 213)) continue;
      const frame = type === 'boss' ? 2 : type === 'heart' ? 0 : i % 2;
      this.add.image(x, y, 'flora', frame).setOrigin(.5, .88).setDepth(y + 3).setScale(type === 'boss' ? 1.15 : .92 + (i % 3) * .08);
    }
    if (type !== 'safe' && type !== 'heart') {
      for (const [x, y] of [[52, 63], [588, 320], [79, 321], [565, 62]]) {
        this.add.image(x, y, 'flora', 1).setOrigin(.5, .88).setDepth(y + 3).setScale(1.08);
      }
    }
    if (type === 'boss') {
      g.lineStyle(2, 0x889069, .38).strokeCircle(320, 190, 102).strokeCircle(320, 190, 78);
      for (let i = 0; i < 12; i++) {
        const angle = i * Math.PI / 6;
        const x = 320 + Math.cos(angle) * 107, y = 190 + Math.sin(angle) * 107;
        g.fillStyle(0xa6a778, .6).fillRect(x - 5, y - 5, 10, 10);
      }
    }
  }

  isDoorOpen(direction) {
    const type = ROOM[this.roomId]?.type;
    if (type === 'bats' && this.roomId === 'bats' && direction === 'right') return this.progress.cleared.bats;
    if (type === 'puzzle' && direction === 'right') return this.isStoneOnPlate();
    if (type === 'baba' && direction === 'right') return this.progress.cleared.baba;
    if (type === 'stalfos' && direction === 'right') return this.progress.key;
    if (type === 'boss' && direction === 'right') return this.progress.forestHeartAcquired;
    return true;
  }

  spawnRoomContent(room) {
    if (room.type === 'bats' && !this.progress.cleared.bats) {
      this.makeEnemy('bat', 370, 145); this.makeEnemy('bat', 474, 236);
    }
    if (room.type === 'puzzle') {
      this.rock = { x: 232, y: 192 };
      this.makeRock();
    }
    if (room.type === 'heart' && !this.progress.heartPiece) this.makeChest(332, 191);
    if (room.type === 'baba' && !this.progress.cleared.baba) this.makeEnemy('baba', 438, 190);
    if (room.type === 'stalfos' && !this.progress.cleared.stalfos) this.makeEnemy('stalfos', 438, 192);
    if (room.type === 'stalfos' && this.progress.cleared.stalfos && !this.progress.key) this.makeKey(320, 192);
    if (room.type === 'boss') this.makeBoss(424, 192);
    if (room.type === 'entrance') {
      const sign = this.add.container(152, 156);
      sign.add(this.add.rectangle(0, 4, 20, 26, 0x593e2c).setStrokeStyle(1, 0xa98550));
      sign.add(this.add.rectangle(0, -5, 26, 14, 0x9c8050).setStrokeStyle(1, 0xd2bd7e));
      sign.add(this.add.text(0, -5, '!', { fontFamily: 'serif', fontSize: '12px', color: '#1c2b20', fontStyle: 'bold' }).setOrigin(.5));
      sign.setDepth(140);
    }
  }

  makePlayer(x, y) {
    const c = this.add.sprite(x, y, 'hero', 0).setDepth(y + 20).setOrigin(.5, .75);
    const maxHealth = this.progress.heartPiece ? 4 : 3;
    const health = Math.min(maxHealth, this.currentHealth ?? maxHealth);
    this.player = { x, y, speed: 112, angle: Math.PI / 2, shield: false, grabbing: false, moving: false, rolling: 0, rollCooldown: 0, health, maxHealth, view: c, facing: 'down' };
    this.updateInterface();
  }

  makeRock() {
    const c = this.add.container(this.rock.x, this.rock.y).setDepth(this.rock.y + 3);
    c.add(this.add.ellipse(1, 14, 31, 10, 0x102018, .45));
    c.add(this.add.rectangle(0, 0, 28, 26, 0x817f67).setStrokeStyle(2, 0x484c3f));
    c.add(this.add.rectangle(-5, -5, 12, 5, 0xa5a181));
    c.add(this.add.rectangle(6, 6, 6, 4, 0x626552));
    c.add(this.add.rectangle(-5, 11, 13, 3, 0x616450));
    this.rockView = c;
  }

  makeChest(x, y) {
    const c = this.add.container(x, y).setDepth(y + 3);
    c.add(this.add.ellipse(0, 13, 40, 11, 0x102018, .52));
    c.add(this.add.rectangle(0, 1, 35, 22, 0x98633e).setStrokeStyle(2, 0xd1a55d));
    c.add(this.add.rectangle(0, -8, 35, 10, 0xb87b43).setStrokeStyle(2, 0xe0bd76));
    c.add(this.add.rectangle(0, 2, 5, 15, 0xd9b951));
    c.add(this.add.circle(0, 1, 2, 0x45351e));
    c.add(this.add.text(0, 24, 'E 開啟', { fontFamily: 'sans-serif', fontSize: '9px', color: '#f0dfa7', backgroundColor: '#1d2e23' }).setOrigin(.5));
    this.chest = { x, y, view: c };
  }

  makeKey(x, y) {
    const c = this.add.container(x, y).setDepth(y + 4);
    c.add(this.add.ellipse(0, 12, 28, 8, 0x102018, .45));
    c.add(this.add.circle(0, 0, 6, 0xe4c16b).setStrokeStyle(2, 0x8f7141));
    c.add(this.add.circle(0, 0, 2, 0x51472f));
    c.add(this.add.rectangle(11, 2, 15, 4, 0xe4c16b));
    c.add(this.add.rectangle(17, 6, 3, 6, 0xc5a353));
    c.add(this.add.rectangle(22, 5, 3, 4, 0xc5a353));
    c.add(this.add.text(0, 24, 'E 拾取', { fontFamily: 'sans-serif', fontSize: '9px', color: '#f0dfa7', backgroundColor: '#1d2e23' }).setOrigin(.5));
    this.keyItem = { x, y, view: c };
  }

  makeBoss(x, y) {
    if (this.progress.bossDefeated) {
      this.makeForestHeart(x, y);
      return;
    }
    const c = this.add.container(x, y).setDepth(y + 12);
    c.add(this.add.ellipse(0, 25, 94, 26, 0x102018, .7));
    c.add(this.add.rectangle(0, 0, 62, 67, 0x624b35).setStrokeStyle(3, 0x322c22));
    c.add(this.add.rectangle(0, -30, 49, 25, 0x755638).setStrokeStyle(2, 0x382f25));
    c.add(this.add.rectangle(-9, -32, 12, 6, 0x926e43));
    c.add(this.add.triangle(-12, -42, -15, 8, 4, 5, -4, -12, 0x927446));
    c.add(this.add.triangle(13, -42, -4, 5, 15, 8, 4, -12, 0x927446));
    const core = this.add.circle(0, -14, 12, 0x37bd94).setStrokeStyle(3, 0xb4d36d);
    c.add(core);
    c.add(this.add.circle(0, -14, 6, 0xafffba));
    c.add(this.add.rectangle(-38, 0, 18, 49, 0x59452f).setStrokeStyle(2, 0x342c21).setAngle(-18));
    c.add(this.add.rectangle(38, 0, 18, 49, 0x59452f).setStrokeStyle(2, 0x342c21).setAngle(18));
    for (let i = 0; i < 4; i++) c.add(this.add.rectangle(-21 + i * 14, 32, 7, 22, 0x526344).setAngle((i - 2) * 7));
    const hp = this.add.rectangle(0, -59, 64, 4, 0x292d25).setOrigin(.5);
    const bar = this.add.rectangle(-31, -59, 62, 3, 0xc97c57).setOrigin(0, .5);
    c.add([hp, bar]);
    this.boss = { x, y, view: c, core, health: this.progress.bossHp, maxHealth: 6, bar, state: 'idle', timer: .9, angle: 0, hitOnce: false, rockX: 0, rockY: 0, seed: 0 };
    if (!this.progress.bossSeen) { this.progress.bossSeen = true; this.time.delayedCall(200, () => this.showToast('森林守護者現身了！觀察根臂與地面預警。')); }
  }

  makeForestHeart(x, y) {
    const c = this.add.container(x, y).setDepth(y + 5);
    c.add(this.add.ellipse(0, 17, 35, 11, 0x102018, .5));
    c.add(this.add.star(0, -2, 4, 6, 15, 0xd7e88c).setStrokeStyle(2, 0x6ba779));
    c.add(this.add.circle(0, -2, 5, 0xb8ffce));
    c.add(this.add.text(0, 25, 'E 取得森林之心', { fontFamily: 'sans-serif', fontSize: '9px', color: '#f0dfa7', backgroundColor: '#1d2e23' }).setOrigin(.5));
    this.forestHeart = { x, y: y - 2, view: c };
  }

  drawMechanisms() {
    if (!this.mechanism) return;
    this.mechanism.clear();
    if (this.roomId === 'puzzle') {
      const active = this.isStoneOnPlate();
      this.mechanism.fillStyle(active ? 0xe9c45b : 0x887d4e, active ? .3 : .18).fillCircle(552, 192, 23);
      this.mechanism.lineStyle(2, active ? 0xffdf6b : 0xc5b65b, .95).strokeCircle(552, 192, 17);
      this.mechanism.fillStyle(active ? 0xffe585 : 0xafa760, .9).fillCircle(552, 192, 5);
      for (let i = 0; i < 4; i++) this.mechanism.fillStyle(0xdbc979, .7).fillRect(541 + i * 7, 204, 3, 3);
    }
    if (this.doorLayer) { this.doorLayer.clear(); this.drawDoorGap(this.doorLayer, ROOM[this.roomId]); }
    if (this.roomId === 'boss' && this.boss && this.boss.state === 'tell') {
      if (this.boss.stateAttack === 'rocks') {
        this.mechanism.fillStyle(0xe05c4e, .18).fillCircle(this.boss.rockX, this.boss.rockY, 37);
        this.mechanism.lineStyle(2, 0xef9d71, .8).strokeCircle(this.boss.rockX, this.boss.rockY, 32);
      } else {
        this.mechanism.lineStyle(5, 0xd87058, .45).lineBetween(this.boss.x, this.boss.y, this.boss.x + Math.cos(this.boss.angle) * 84, this.boss.y + Math.sin(this.boss.angle) * 84);
        this.mechanism.lineStyle(2, 0xffb270, .85).lineBetween(this.boss.x, this.boss.y, this.boss.x + Math.cos(this.boss.angle) * 84, this.boss.y + Math.sin(this.boss.angle) * 84);
      }
    }
    if (this.roomId === 'boss' && this.boss?.state === 'attack' && this.boss.stateAttack === 'rocks') {
      const fall = Phaser.Math.Clamp(1 - Math.max(0, this.boss.timer - .08) / .26, 0, 1);
      const rockY = this.boss.rockY - (1 - fall) * 92;
      this.mechanism.fillStyle(0x101b16, .55).fillEllipse(this.boss.rockX, this.boss.rockY + 10, 38, 13);
      this.mechanism.fillStyle(0x3c4438, .95).fillCircle(this.boss.rockX, rockY, 15);
      this.mechanism.lineStyle(2, 0xb7aa79, .95).strokeCircle(this.boss.rockX, rockY, 15);
      this.mechanism.fillStyle(0x777963, 1).fillRect(this.boss.rockX - 5, rockY - 5, 9, 5);
    }
    if (this.roomId === 'boss' && this.boss?.impactTime > 0) {
      const alpha = Math.min(1, this.boss.impactTime / .22);
      this.mechanism.lineStyle(2, 0xe3bd77, alpha).strokeCircle(this.boss.rockX, this.boss.rockY, 17 + (1 - alpha) * 18);
      for (let i = 0; i < 4; i++) {
        const angle = i * Math.PI / 2 + Math.PI / 4;
        this.mechanism.lineStyle(2, 0xdbc58d, alpha).lineBetween(this.boss.rockX + Math.cos(angle) * 8, this.boss.rockY + Math.sin(angle) * 8, this.boss.rockX + Math.cos(angle) * 24, this.boss.rockY + Math.sin(angle) * 24);
      }
    }
  }

  isStoneOnPlate() { return !!this.rock && Phaser.Math.Distance.Between(this.rock.x, this.rock.y, 552, 192) < 15; }

  updateMusicMode() {
    if (this.roomId === 'boss' && !this.progress.bossDefeated) this.sounds.setMode('boss');
    else if (this.enemies.length) this.sounds.setMode('combat');
    else this.sounds.setMode('explore');
  }

  update(_, delta) {
    if (!this.player || this.progress.levelComplete) return;
    const dt = Math.min(delta / 1000, .04);
    this.invulnerable = Math.max(0, this.invulnerable - dt);
    this.swordTime = Math.max(0, this.swordTime - dt);
    this.pushDelay = Math.max(0, this.pushDelay - dt);
    this.toastTimer = Math.max(0, this.toastTimer - dt);
    this.player.rolling = Math.max(0, this.player.rolling - dt);
    this.player.rollCooldown = Math.max(0, this.player.rollCooldown - dt);
    this.player.shield = this.keys.K.isDown || this.keys.X.isDown || this.input.activePointer.rightButtonDown();
    this.movePlayer(dt);
    this.updateEnemies(dt);
    this.drawEnemyTelegraphs();
    this.updateBoss(dt);
    this.checkSwordHits();
    this.checkExits();
    this.updatePlayerLook();
    this.updateMechanismVisuals();
  }

  movePlayer(dt) {
    let dx = Number(this.keys.D.isDown || this.keys.RIGHT.isDown) - Number(this.keys.A.isDown || this.keys.LEFT.isDown);
    let dy = Number(this.keys.S.isDown || this.keys.DOWN.isDown) - Number(this.keys.W.isDown || this.keys.UP.isDown);
    this.player.moving = Boolean(dx || dy);
    if (!dx && !dy) return;
    this.player.angle = Math.atan2(dy, dx);
    const eight = Math.round(Phaser.Math.Angle.Normalize(this.player.angle) / (Math.PI / 4)) % 8;
    this.player.facing = ['right', 'down-right', 'down', 'down-left', 'left', 'up-left', 'up', 'up-right'][eight];
    const length = Math.hypot(dx, dy) || 1;
    const speed = this.player.speed * (this.player.rolling > 0 ? 2.35 : 1);
    dx = (dx / length) * speed * dt;
    dy = (dy / length) * speed * dt;
    this.tryPlayerStep(this.player.x + dx, this.player.y, dx, 0);
    this.tryPlayerStep(this.player.x, this.player.y + dy, 0, dy);
    this.player.view.setPosition(this.player.x, this.player.y).setDepth(this.player.y + 20);
  }

  tryPlayerStep(x, y, dx, dy) {
    const r = ROOM[this.roomId];
    if (this.roomId === 'puzzle' && x > 250 && x < 390 && y > 30 && y < H - 30 && (y < 173 || y > 211)) return;
    if (this.roomId === 'puzzle' && this.rock) {
      const distance = Phaser.Math.Distance.Between(x, y, this.rock.x, this.rock.y);
      if (distance < 25) {
        if (this.player.grabbing && this.pushDelay <= 0 && (Math.abs(dx) > 0 || Math.abs(dy) > 0)) this.pushRock(dx, dy);
        return;
      }
      if (this.player.grabbing && distance < 43 && this.pushDelay <= 0 && (dx || dy)) {
        const towardStone = (this.rock.x - this.player.x) * dx + (this.rock.y - this.player.y) * dy;
        if (towardStone < 0) this.pushRock(dx, dy);
      }
    }
    const inLeftDoor = Math.abs(y - 192) < 31 && r.exits.left && this.isDoorOpen('left');
    const inRightDoor = Math.abs(y - 192) < 31 && r.exits.right && this.isDoorOpen('right');
    const inTopDoor = Math.abs(x - 320) < 31 && r.exits.top && this.isDoorOpen('top');
    const inBottomDoor = Math.abs(x - 320) < 31 && r.exits.bottom && this.isDoorOpen('bottom');
    if (x < 29 && !inLeftDoor) return;
    if (x > 611 && !inRightDoor) return;
    if (y < 29 && !inTopDoor) return;
    if (y > 355 && !inBottomDoor) return;
    this.player.x = Phaser.Math.Clamp(x, 0, W);
    this.player.y = Phaser.Math.Clamp(y, 0, H);
  }

  pushRock(dx, dy) {
    const horizontal = Math.abs(dx) >= Math.abs(dy);
    const sx = horizontal ? Math.sign(dx) * TILE : 0;
    const sy = horizontal ? 0 : Math.sign(dy) * TILE;
    const nx = this.rock.x + sx, ny = this.rock.y + sy;
    if (nx < 47 || nx > 591 || ny < 50 || ny > 334) return;
    if (this.pushDelay > 0) return;
    this.rock.x = nx; this.rock.y = ny;
    this.rockView.setPosition(nx, ny).setDepth(ny + 3);
    this.pushDelay = .13;
    this.sounds.play('push');
    const wasOn = this.lastPlateState || false;
    const isOn = this.isStoneOnPlate();
    this.lastPlateState = isOn;
    if (isOn && !wasOn) {
      this.sounds.play('plate');
      this.showToast('感應板亮起，石門已開啟！');
    } else if (!isOn && wasOn) {
      this.sounds.play('door');
      this.showToast('石塊離開感應板，石門關上了。');
    }
    this.drawMechanisms();
  }

  beginGrab() {
    if (!this.player || this.roomId !== 'puzzle' || !this.rock) return;
    if (Phaser.Math.Distance.Between(this.player.x, this.player.y, this.rock.x, this.rock.y) > 43) {
      this.showToast('靠近石塊後按住 R 推拉。'); return;
    }
    this.player.grabbing = true;
    this.showToast('抓住石塊：按住 R 並用 WASD 推或拉。');
  }

  roll() {
    if (!this.player || this.player.rollCooldown > 0 || this.progress.levelComplete) return;
    this.player.rolling = .22;
    this.player.rollCooldown = .68;
    this.sounds.play('block');
  }

  makeEnemy(type, x, y) {
    const def = ENEMY_DATA[type];
    const c = this.add.container(x, y).setDepth(y + 10);
    c.add(this.add.ellipse(0, 9, type === 'bat' ? 23 : 30, 10, 0x102018, .6));
    if (type === 'bat') {
      c.add(this.add.triangle(-13, 0, -2, -8, -18, -15, -14, 2, def.color));
      c.add(this.add.triangle(13, 0, 2, -8, 18, -15, 14, 2, def.color));
      c.add(this.add.ellipse(0, -2, 17, 16, def.color).setStrokeStyle(1, 0x352f55));
      c.add(this.add.circle(-3, -4, 2, 0xe6d785)); c.add(this.add.circle(4, -4, 2, 0xe6d785));
    } else if (type === 'baba') {
      c.add(this.add.rectangle(0, 1, 18, 27, 0x477b4b).setStrokeStyle(2, 0x254a32));
      c.add(this.add.triangle(0, -14, -12, -6, 12, -6, 0, -22, 0x73a65d));
      c.add(this.add.ellipse(0, -9, 19, 13, 0xc05f4d).setStrokeStyle(2, 0x743d39));
      c.add(this.add.ellipse(0, -9, 10, 5, 0x351f27));
      for (let i = 0; i < 5; i++) c.add(this.add.triangle(-7 + i * 3, -13, 0, 0, 2, 4, -2, 3, 0xf0db9c));
      c.add(this.add.rectangle(-9, 9, 5, 9, 0x577b45)); c.add(this.add.rectangle(9, 9, 5, 9, 0x577b45));
    } else {
      c.add(this.add.rectangle(0, 2, 20, 27, def.color).setStrokeStyle(2, 0x59513a));
      c.add(this.add.rectangle(0, -13, 19, 15, 0xd8cda8).setStrokeStyle(2, 0x76694b));
      c.add(this.add.triangle(0, -25, -10, 2, 10, 2, 0, -8, 0x8c845e));
      c.add(this.add.triangle(-4, -13, -5, 0, -1, 0, -4, 4, 0x392b28)); c.add(this.add.triangle(5, -13, 1, 0, 5, 0, 4, 4, 0x392b28));
      c.add(this.add.rectangle(-8, 9, 6, 12, 0x999075)); c.add(this.add.rectangle(8, 9, 6, 12, 0x999075));
      c.add(this.add.rectangle(15, -3, 3, 21, 0x8a7655).setAngle(25));
    }
    const hp = this.add.rectangle(0, -30, 27, 3, 0x28332a).setOrigin(.5);
    const bar = this.add.rectangle(-13, -30, 25, 2, 0xb66f5b).setOrigin(0, .5);
    c.add([hp, bar]);
    const enemy = { type, x, y, health: def.hp, maxHealth: def.hp, view: c, bar, state: 'idle', timer: .4 + Math.random() * .7, angle: 0, hitOnce: false, def, seed: Math.random() * 10 };
    c.setData('enemy', enemy); this.enemies.push(enemy);
  }

  // Enemy types share a readable tell → attack → recovery rhythm.
  updateEnemies(dt) {
    for (const e of [...this.enemies]) {
      e.timer -= dt;
      const dx = this.player.x - e.x, dy = this.player.y - e.y;
      const distance = Math.hypot(dx, dy) || 1;
      const angle = Math.atan2(dy, dx);
      if (e.state === 'idle') e.angle = angle;
      if (e.state === 'idle') {
        if (e.type === 'bat' && distance > 78) {
          e.x += dx / distance * e.def.speed * dt;
          e.y += dy / distance * e.def.speed * dt + Math.sin(this.time.now / 170 + e.seed) * 13 * dt;
        } else if (e.type !== 'bat' && distance > 42) {
          e.x += dx / distance * e.def.speed * dt; e.y += dy / distance * e.def.speed * dt;
        }
        if (e.timer <= 0 && distance < (e.type === 'bat' ? 220 : e.type === 'baba' ? 150 : 55)) {
          e.angle = angle; e.state = 'tell'; e.timer = e.type === 'bat' ? .65 : e.type === 'baba' ? .78 : .62; e.hitOnce = false;
        } else if (e.timer <= 0) e.timer = .35;
      } else if (e.state === 'tell' && e.timer <= 0) {
        e.state = 'attack'; e.timer = e.type === 'bat' ? .32 : e.type === 'baba' ? .26 : .2; e.attackStartX = e.x; e.attackStartY = e.y;
        if (e.type === 'bat') { e.targetX = this.player.x; e.targetY = this.player.y; }
      } else if (e.state === 'attack') {
        if (e.type === 'bat') {
          const vx = (e.targetX - e.x), vy = (e.targetY - e.y), d = Math.hypot(vx, vy) || 1;
          e.x += vx / d * 205 * dt; e.y += vy / d * 205 * dt;
        }
        if (!e.hitOnce) this.resolveEnemyAttack(e);
        if (e.timer <= 0) { e.state = 'recover'; e.timer = .62; }
      } else if (e.state === 'recover' && e.timer <= 0) { e.state = 'idle'; e.timer = .5; }
      e.x = Phaser.Math.Clamp(e.x, 57, 583); e.y = Phaser.Math.Clamp(e.y, 65, 330);
      e.view.setPosition(e.x, e.y + (e.type === 'bat' ? Math.sin(this.time.now / 160 + e.seed) * 3 : 0)).setDepth(e.y + 10);
      if (e.type !== 'bat') e.view.setRotation(e.angle + Math.PI / 2);
      e.view.setScale(e.state === 'tell' ? 1.08 + Math.sin(this.time.now / 55) * .035 : 1);
      e.bar.width = Math.max(0, 25 * e.health / e.maxHealth);
      e.view.setAlpha(this.time.now % 140 < 55 && e.hitFlash ? .45 : 1);
      e.hitFlash = false;
    }
  }

  drawEnemyTelegraphs() {
    if (!this.enemyWarnings) return;
    this.enemyWarnings.clear();
    for (const e of this.enemies) {
      if (e.state !== 'tell' && e.state !== 'attack') continue;
      const attack = e.state === 'attack';
      const color = attack ? 0xe26957 : 0xf0cf75;
      const alpha = attack ? .78 : .52;
      const distance = e.type === 'baba' ? 94 : e.type === 'stalfos' ? 49 : 75;
      const ex = e.x + Math.cos(e.angle) * distance;
      const ey = e.y + Math.sin(e.angle) * distance;
      this.enemyWarnings.lineStyle(attack ? 5 : 3, color, alpha).lineBetween(e.x, e.y, ex, ey);
      this.enemyWarnings.fillStyle(color, attack ? .4 : .22).fillCircle(ex, ey, e.type === 'baba' ? 8 : 5);
      if (!attack) {
        this.enemyWarnings.lineStyle(1, color, .72).strokeCircle(e.x, e.y - 17, 12);
        this.enemyWarnings.fillStyle(color, .95).fillCircle(e.x, e.y - 35, 2);
      }
    }
  }

  resolveEnemyAttack(e) {
    const dx = this.player.x - e.x, dy = this.player.y - e.y;
    const d = Math.hypot(dx, dy);
    const a = Math.atan2(dy, dx);
    if (e.type === 'bat') {
      if (d < 28) { e.hitOnce = true; this.hurtPlayer(e.angle + Math.PI); }
    } else if (e.type === 'baba') {
      if (d < 92 && Math.abs(Phaser.Math.Angle.Wrap(a - e.angle)) < .38) { e.hitOnce = true; this.hurtPlayer(e.angle + Math.PI); }
    } else if (d < 47 && Math.abs(Phaser.Math.Angle.Wrap(a - e.angle)) < .95) { e.hitOnce = true; this.hurtPlayer(e.angle + Math.PI); }
  }

  swingSword() {
    if (!this.player || this.swordTime > 0 || this.progress.levelComplete) return;
    this.swordTime = .19; this.swordHit.clear(); this.swordAngle = this.player.angle; this.sounds.play('sword');
    const fx = this.add.graphics().setDepth(this.player.y + 30);
    fx.lineStyle(4, 0xf2e8ae, .9).lineBetween(this.player.x, this.player.y, this.player.x + Math.cos(this.swordAngle) * 36, this.player.y + Math.sin(this.swordAngle) * 36);
    fx.lineStyle(2, 0xa6d1bb, .95).lineBetween(this.player.x, this.player.y, this.player.x + Math.cos(this.swordAngle) * 31, this.player.y + Math.sin(this.swordAngle) * 31);
    this.time.delayedCall(160, () => fx.destroy());
  }

  checkSwordHits() {
    if (this.swordTime <= 0) return;
    for (const e of this.enemies) {
      if (e.health <= 0 || this.swordHit.has(e)) continue;
      const distance = Phaser.Math.Distance.Between(this.player.x, this.player.y, e.x, e.y);
      const angle = Phaser.Math.Angle.Between(this.player.x, this.player.y, e.x, e.y);
      if (distance <= 43 && Math.abs(Phaser.Math.Angle.Wrap(angle - this.swordAngle)) <= .85) {
        this.swordHit.add(e); e.health--; e.hitFlash = true; e.view.setScale(1.12); this.time.delayedCall(90, () => { if (e.view.active) e.view.setScale(1); });
        this.sounds.play('hit');
        if (e.health <= 0) this.killEnemy(e);
      }
    }
    if (this.boss && this.roomId === 'boss' && this.boss.health > 0 && !this.swordHit.has(this.boss)) {
      const d = Phaser.Math.Distance.Between(this.player.x, this.player.y, this.boss.x, this.boss.y - 12);
      const a = Phaser.Math.Angle.Between(this.player.x, this.player.y, this.boss.x, this.boss.y - 12);
      if (d < 62 && Math.abs(Phaser.Math.Angle.Wrap(a - this.swordAngle)) < .9) {
        this.swordHit.add(this.boss);
        if (this.boss.state === 'recover') {
          this.boss.health--; this.progress.bossHp = this.boss.health; this.boss.bar.width = 62 * this.boss.health / 6;
          this.boss.view.setAlpha(.55); this.time.delayedCall(120, () => { if (this.boss?.view.active) this.boss.view.setAlpha(1); });
          this.sounds.play('boss'); this.updateInterface();
          if (this.boss.health <= 0) this.defeatBoss();
        } else this.showToast('核心被樹根護住了，等它攻擊後再出手。', 900);
      }
    }
  }

  killEnemy(e) {
    e.health = 0;
    const index = this.enemies.indexOf(e); if (index >= 0) this.enemies.splice(index, 1);
    e.view.destroy();
    if (this.enemies.length === 0) {
      const type = ROOM[this.roomId].type;
      if (type === 'bats') { this.progress.cleared.bats = true; this.showToast('根廊已清出，前方石門開啟。'); }
      if (type === 'baba') { this.progress.cleared.baba = true; this.showToast('藤怪退回根系深處。通往守門廊的門開了。'); }
      if (type === 'stalfos') { this.progress.cleared.stalfos = true; this.makeKey(320, 192); this.showToast('守衛倒下了，頭目鑰匙掉在地上。'); }
      this.sounds.play('door'); this.drawMechanisms();
      this.updateMusicMode();
    }
  }

  updateBoss(dt) {
    const b = this.boss;
    if (!b || b.health <= 0 || this.roomId !== 'boss') return;
    b.timer -= dt;
    if (b.state === 'idle' && b.timer <= 0) {
      b.state = 'tell'; b.stateAttack = b.health <= 3 && Math.random() < .48 ? 'rocks' : 'sweep';
      b.angle = Math.atan2(this.player.y - b.y, this.player.x - b.x);
      b.rockX = Phaser.Math.Clamp(this.player.x, 62, 578); b.rockY = Phaser.Math.Clamp(this.player.y, 56, 328);
      b.hitOnce = false; b.timer = .78;
      if (b.stateAttack === 'rocks') this.showToast('地面裂開了！快離開落石標記。', 750);
    } else if (b.state === 'tell' && b.timer <= 0) {
      b.state = 'attack'; b.timer = .34; b.hitOnce = false;
    } else if (b.state === 'attack') {
      const impactReady = b.stateAttack !== 'rocks' || b.timer <= .08;
      if (!b.hitOnce && impactReady) {
        b.hitOnce = true;
        if (b.stateAttack === 'rocks') {
          if (Phaser.Math.Distance.Between(this.player.x, this.player.y, b.rockX, b.rockY) < 37) this.hurtPlayer(b.angle + Math.PI);
          b.impactTime = .22;
          this.sounds.play('rockfall');
        } else {
          const dx = this.player.x - b.x, dy = this.player.y - b.y, d = Math.hypot(dx, dy);
          if (d < 104 && Math.abs(Phaser.Math.Angle.Wrap(Math.atan2(dy, dx) - b.angle)) < 1.12) this.hurtPlayer(b.angle + Math.PI);
          this.sounds.play('boss');
        }
      }
      if (b.timer <= 0) { if (b.stateAttack === 'rocks') b.impactTime = .22; b.state = 'recover'; b.timer = .92; this.sounds.play('coreOpen'); this.showToast('森林之心的核心暴露了！', 800); }
    } else if (b.state === 'recover' && b.timer <= 0) { b.state = 'idle'; b.timer = .68; }
    b.core.setScale(b.state === 'recover' ? 1.35 : 1);
    b.core.setFillStyle(b.state === 'recover' ? 0xc4ff8f : 0x37bd94, 1);
    b.impactTime = Math.max(0, (b.impactTime || 0) - dt);
    b.view.y = b.y + (b.state === 'attack' ? Math.sin(this.time.now / 45) * 4 : Math.sin(this.time.now / 340) * 2);
    this.drawMechanisms();
  }

  hurtPlayer(fromAngle) {
    if (this.invulnerable > 0 || this.player.rolling > 0 || this.progress.levelComplete) return;
    const incoming = Phaser.Math.Angle.Wrap(fromAngle - this.player.angle);
    if (this.player.shield && Math.abs(incoming) < 1.2) { this.sounds.play('block'); this.showToast('格擋成功！', 650); return; }
    this.player.health--;
    this.currentHealth = this.player.health;
    this.invulnerable = 1.25;
    const push = fromAngle + Math.PI;
    this.player.x = Phaser.Math.Clamp(this.player.x + Math.cos(push) * 12, 30, 610);
    this.player.y = Phaser.Math.Clamp(this.player.y + Math.sin(push) * 12, 30, 354);
    this.sounds.play('damage'); this.updateInterface();
    if (this.player.health <= 0) {
      this.showToast('林克倒下了……神殿回到最初的模樣。', 1800);
      this.progress.levelComplete = true;
      this.time.delayedCall(1500, () => {
        this.progress = this.newProgress(); this.currentHealth = 3; this.player = null; this.invulnerable = 0; this.changeRoom('entrance', 'start');
        this.showToast('在入口重新出發。心之碎片可以再次取得。');
      });
    } else this.showToast('受到攻擊！舉盾格擋，或離開敵人的攻擊線。', 900);
  }

  interact() {
    if (!this.player) return;
    if (this.chest && Phaser.Math.Distance.Between(this.player.x, this.player.y, this.chest.x, this.chest.y) < 47) {
      this.progress.heartPiece = true; this.chest.view.destroy(); this.chest = null;
      this.player.maxHealth = 4; this.player.health = Math.min(4, this.player.health + 1);
      this.currentHealth = this.player.health;
      this.sounds.play('heartPiece'); this.showToast('取得心之碎片！最大生命增加一顆心。', 1800); this.updateInterface(); return;
    }
    if (this.keyItem && Phaser.Math.Distance.Between(this.player.x, this.player.y, this.keyItem.x, this.keyItem.y) < 49) {
      this.progress.key = true; this.keyItem.view.destroy(); this.keyItem = null;
      this.sounds.play('key'); this.showToast('取得頭目鑰匙！森林核心室的門已解鎖。', 1600); this.drawMechanisms(); return;
    }
    if (this.forestHeart && Phaser.Math.Distance.Between(this.player.x, this.player.y, this.forestHeart.x, this.forestHeart.y) < 49) {
      this.progress.forestHeartAcquired = true; this.forestHeart.view.destroy(); this.forestHeart = null;
      this.sounds.play('win'); this.finishLevel(); return;
    }
    if (this.roomId === 'entrance' && Phaser.Math.Distance.Between(this.player.x, this.player.y, 152, 156) < 55) this.showToast('E 是靠近物件時的互動鍵。向東走，開始冒險。');
  }

  defeatBoss() {
    this.progress.bossDefeated = true; this.boss.view.destroy(); this.boss = null;
    this.makeForestHeart(424, 191); this.drawMechanisms();
    this.sounds.play('bossDefeat');
    this.updateMusicMode();
    this.showToast('森林守護者安靜下來了。森林之心在等你。', 1800); this.updateInterface();
  }

  finishLevel() {
    this.progress.levelComplete = true;
    this.children.removeAll(true);
    const g = this.add.graphics();
    g.fillGradientStyle(0x182c23, 0x182c23, 0x344637, 0x344637, 1).fillRect(0, 0, W, H);
    for (let i = 0; i < 28; i++) {
      const x = 22 + ((i * 109) % 590), y = 20 + ((i * 61) % 343);
      this.add.circle(x, y, 2 + i % 3, 0xcfe89a, .25 + (i % 3) * .12);
    }
    this.add.star(320, 115, 8, 12, 52, 0xd7e88c).setStrokeStyle(3, 0x78bf8d);
    this.add.circle(320, 115, 19, 0xb9ffcf, .9);
    this.add.text(320, 188, '森林之心', { fontFamily: 'serif', fontSize: '30px', color: '#f0e6b5', fontStyle: 'bold' }).setOrigin(.5);
    this.add.text(320, 231, '古老神殿重新響起森林的脈動。', { fontFamily: 'sans-serif', fontSize: '13px', color: '#c7d3bf' }).setOrigin(.5);
    this.add.text(320, 270, '第一章　／　森林神殿　完成', { fontFamily: 'monospace', fontSize: '10px', color: '#d7c17a' }).setOrigin(.5);
    this.add.text(320, 330, '感謝遊玩　✦', { fontFamily: 'sans-serif', fontSize: '11px', color: '#a5b69e' }).setOrigin(.5);
    this.updateInterface(true);
    document.querySelector('#objective-text').textContent = '森林之心已取回。第一關完成。';
    document.querySelector('#room-label').textContent = '冒險完成';
  }

  checkExits() {
    const room = ROOM[this.roomId];
    if (this.player.x < 5 && room.exits.left && this.isDoorOpen('left')) this.changeRoom(room.exits.left, 'right');
    else if (this.player.x > W - 5 && room.exits.right && this.isDoorOpen('right')) this.changeRoom(room.exits.right, 'left');
    else if (this.player.y < 5 && room.exits.top && this.isDoorOpen('top')) this.changeRoom(room.exits.top, 'bottom');
    else if (this.player.y > H - 5 && room.exits.bottom && this.isDoorOpen('bottom')) this.changeRoom(room.exits.bottom, 'top');
    if (this.roomId === 'puzzle') {
      const active = this.isStoneOnPlate();
      if (active && !this.lastPlateState) { this.lastPlateState = true; this.sounds.play('plate'); this.showToast('感應板亮起，石門已開啟！'); this.drawMechanisms(); }
      if (!active && this.lastPlateState) { this.lastPlateState = false; this.sounds.play('door'); this.drawMechanisms(); }
    }
  }

  updateMechanismVisuals() {
    if (this.roomId === 'puzzle' && this.mechanism && !this.puzzleCaption) {
      this.puzzleCaption = this.add.text(550, 224, '', { fontFamily: 'sans-serif', fontSize: '9px', color: '#c2b981' }).setOrigin(.5).setDepth(4);
    }
    if (this.roomId === 'puzzle' && this.puzzleCaption) {
      this.puzzleCaption.setText(this.isStoneOnPlate() ? '機關已啟動' : '感應板');
      this.puzzleCaption.setColor(this.isStoneOnPlate() ? '#f5dd8e' : '#c2b981');
    }
  }

  updatePlayerLook() {
    if (!this.player) return;
    const face = this.player.facing;
    const frameDirection = face.includes('up') ? 3 : face.includes('down') ? 0 : face === 'left' ? 1 : 2;
    const walkFrame = this.player.moving && Math.floor(this.time.now / 130) % 2 ? 1 : 0;
    this.player.view.setFrame(frameDirection * 2 + walkFrame);
    this.player.view.setPosition(this.player.x, this.player.y + (this.player.moving ? Math.sin(this.time.now / 55) * 1.5 : 0)).setDepth(this.player.y + 20);
    const pointerShield = this.input.activePointer.rightButtonDown();
    this.player.shield = this.keys.K.isDown || this.keys.X.isDown || pointerShield;
    if (this.player.shield) {
      if (!this.shieldGraphic || !this.shieldGraphic.active) this.shieldGraphic = this.add.graphics().setDepth(this.player.y + 25);
      this.shieldGraphic.clear();
      const sx = this.player.x + Math.cos(this.player.angle) * 17, sy = this.player.y + Math.sin(this.player.angle) * 17;
      this.shieldGraphic.fillStyle(0x86b9a4, .8).fillCircle(sx, sy, 8);
      this.shieldGraphic.lineStyle(2, 0xd4e7bd, .95).strokeCircle(sx, sy, 8);
      this.shieldGraphic.setDepth(this.player.y + 30);
    } else if (this.shieldGraphic?.active) this.shieldGraphic.clear();
    this.player.view.setAlpha(this.invulnerable > 0 && Math.floor(this.time.now / 90) % 2 ? .42 : 1);
    this.player.view.setDepth(this.player.y + 20);
  }

  updateInterface(completed = false) {
    const health = document.querySelector('#health-hearts');
    if (this.player && health) {
      health.innerHTML = '';
      for (let i = 0; i < this.player.maxHealth; i++) {
        const heart = document.createElement('span'); heart.className = `heart-icon${i >= this.player.health ? ' empty' : ''}`; heart.textContent = '♥'; heart.setAttribute('aria-hidden', 'true'); health.append(heart);
      }
      document.querySelector('#health-label').textContent = `${this.player.health} / ${this.player.maxHealth}`;
    }
    const bossStatus = document.querySelector('#boss-status');
    const bossLabel = document.querySelector('#boss-label');
    const bossFill = document.querySelector('#boss-meter-fill');
    if (bossStatus) bossStatus.hidden = completed || this.roomId !== 'boss' || this.progress.bossDefeated;
    if (this.boss && bossLabel && bossFill) { bossLabel.textContent = `${this.boss.health} / 6`; bossFill.style.width = `${Math.max(0, this.boss.health / 6 * 100)}%`; }
    if (!completed) {
      const room = ROOM[this.roomId];
      document.querySelector('#room-label').textContent = room.name;
      let objective = room.objective;
      if (this.roomId === 'puzzle' && this.isStoneOnPlate()) objective = '感應板已啟動，穿過東側石門。';
      if (this.roomId === 'key' && this.progress.cleared.stalfos && !this.progress.key) objective = '靠近金色鑰匙，按 E 拾取。';
      if (this.roomId === 'boss' && this.boss?.state === 'recover') objective = '核心暴露！靠近並朝核心揮劍。';
      if (this.progress.heartPiece && this.roomId !== 'boss') objective += '　✦ 心之碎片已取得';
      document.querySelector('#objective-text').textContent = objective;
    }
  }

  showToast(message, ms = 1300) {
    const element = document.querySelector('#toast');
    if (!element) return;
    element.textContent = message; element.classList.add('visible');
    if (this.toastHide) this.toastHide.remove(false);
    this.toastHide = this.time.delayedCall(ms, () => element.classList.remove('visible'));
  }
}
