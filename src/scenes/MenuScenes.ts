import { RES, viewWidth } from '../ui/fit';
import Phaser from 'phaser';
import { backdrop } from '../ui/backdrop';
import { fit } from '../ui/fit';
import { faceKey, makePortraits, paintFace } from '../ui/portraits-art';
import { gunKey } from '../ui/art';
import { OUTFITS, FINISHES } from '../config/skins';
import { music } from '../ui/music';
import { sfx, unlock } from '../ui/sound';
import { settings, save, place, DEFAULT_LAYOUT } from '../ui/settings';
import { refresh, ACHIEVEMENTS, division } from '../meta/missions';
import { profile, store, rank, owns, buy, equip, outfit } from '../meta/profile';
import { CHARACTERS } from '../config/characters';
import { GUNS, FAMILIES } from '../config/rules';
import { MODES } from '../config/modes';
import { LEVELS } from '../config/difficulty';
import { MAP_NAMES, loadLevel } from '../maps/levels';
type S = Phaser.Scene;
const text = (s: S, x: number, y: number, label: string, size = 18, color = '#ffffff') =>
  s.add.text(x, y, label, { fontSize: `${size}px`, fontStyle: 'bold', fontFamily: 'system-ui, sans-serif', align: 'center', color }).setOrigin(0.5);
function panel(s: S, x: number, y: number, w: number, h: number, fill = 0x1f2247, edge = 0x4f5bd5) {
  s.add.graphics().fillStyle(0x000000, 0.35).fillRoundedRect(x - w / 2 + 4, y - h / 2 + 6, w, h, 16)
    .fillStyle(fill, 0.9).fillRoundedRect(x - w / 2, y - h / 2, w, h, 16)
    .fillStyle(0xffffff, 0.09).fillRoundedRect(x - w / 2 + 4, y - h / 2 + 4, w - 8, Math.min(h * 0.42, 60), 12).lineStyle(3, edge).strokeRoundedRect(x - w / 2, y - h / 2, w, h, 16);
  return s.add.zone(x, y, w, h);
}
function button(s: S, x: number, y: number, w: number, h: number, label: string, go: () => void, fill = 0x2b2f66, size = 22) {
  panel(s, x, y, w, h, fill).setInteractive().on('pointerup', () => { unlock(); sfx('clip', 0.05); go(); });
  text(s, x, y, label, size);
}
function bar(s: S, x: number, y: number, label: string, share: number) {
  text(s, x - 110, y, label, 16, '#b8c0ff');
  s.add.graphics().fillStyle(0x0d0f24).fillRoundedRect(x - 60, y - 7, 220, 14, 7).fillStyle(0x2ec4b6).fillRoundedRect(x - 60, y - 7, Math.max(14, 220 * Math.min(1, share)), 14, 7);
}
function open(s: S) {
  fit(s.scale); const w = viewWidth(s.scale);
  s.cameras.main.setOrigin(0, 0).setZoom(RES).setScroll((960 - w) / 2, 0); makePortraits(s);
  for (let i = 0; i < CHARACTERS.length; i++) if (outfit(i)) paintFace(s, i, 1, outfit(i));
  s.cameras.main.fadeIn(180); music('menu'); document.getElementById('loading')?.remove();
  backdrop(s, (960 - w) / 2, w);
}
class Base extends Phaser.Scene {
  protected live = -1; protected wearing = 0; private painted = 0;
  update(time: number) { if (this.live >= 0 && time - this.painted > 50) { this.painted = time; paintFace(this, this.live, time / 1000, this.wearing); } }
}

export class MenuScene extends Base {
  constructor() { super('menu'); }
  create() {
    open(this); this.live = profile.char; this.wearing = outfit();
    const go = (kind: string) => () => this.scene.start('slides', { kind });
    panel(this, 200, 48, 340, 70).setInteractive().on('pointerup', () => this.scene.start('profile'));
    this.add.image(70, 48, faceKey(profile.char, outfit())).setCrop(80, 80, 260, 190).setScale(0.3).setOrigin(0.52, 0.29);
    text(this, 220, 33, `${profile.name}  •  Lv ${rank()}`, 20); bar(this, 220, 62, '', (profile.xp % 300) / 300);
    text(this, 500, 48, `${profile.coins} coins`, 22, '#ffd166'); text(this, 480, 105, 'BLOCKFIRE', 40, '#2ec4b6');
    button(this, 730, 48, 130, 50, 'Settings', () => this.scene.start('settings'), 0x2b2f66, 18); button(this, 880, 48, 130, 50, 'Controls', () => this.scene.start('layout'), 0x2b2f66, 18);
    (['Characters', 'Weapons', 'Modes', 'Maps'] as const).forEach((label, i) => button(this, 130, 150 + i * 72, 220, 60, label, go(['chars', 'guns', 'modes', 'maps'][i])));
    button(this, 130, 438, 220, 60, 'Missions', () => this.scene.start('missions'));
    const light = this.add.graphics();
    light.fillGradientStyle(0xfff0c8, 0xfff0c8, 0xfff0c8, 0xfff0c8, 0, 0, 0.16, 0.16).fillTriangle(480, 130, 350, 492, 610, 492);
    for (const [r, alpha] of [[260, 0.2], [210, 0.35], [160, 0.5]]) light.fillStyle(0x2ec4b6, alpha).fillEllipse(480, 492, r, r * 0.18);
    this.add.ellipse(480, 492, 270, 48).setStrokeStyle(3, 0x8ffff0, 0.9);
    const hero = this.add.image(480, 320, faceKey(profile.char, outfit())).setScale(0.6);
    this.tweens.add({ targets: hero, y: 310, duration: 1300, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    text(this, 480, 523, `${CHARACTERS[profile.char].name}, ${CHARACTERS[profile.char].role}`, 20);
    panel(this, 790, 198, 290, 110); text(this, 790, 198, `${MODES[profile.mode].name}\n${MAP_NAMES[profile.map]}\n${GUNS[profile.guns[0]].name} + ${GUNS[profile.guns[1]].name}`, 21);
    button(this, 790, 289, 290, 56, 'Play with friends', () => this.scene.start('lobby'), 0x14746f);
    button(this, 790, 362, 290, 56, `Bot: ${LEVELS[profile.level].name}`, () => { profile.level = (profile.level + 1) % LEVELS.length; store(); this.scene.restart(); });
    button(this, 790, 455, 290, 100, 'PLAY', () => this.scene.start('game'), 0xe4572e, 44);
  }
}
type Kind = 'chars' | 'guns' | 'modes' | 'maps';
/** One item per slide: swipe or use the arrows. */
export class SlideScene extends Base {
  constructor() { super('slides'); }
  create(data: { kind: Kind; i?: number; s?: number }) {
    open(this); this.live = -1;
    const { kind } = data, count = { chars: CHARACTERS.length, guns: GUNS.length, modes: MODES.length, maps: MAP_NAMES.length }[kind];
    const current = { chars: profile.char, guns: profile.guns[0], modes: profile.mode, maps: profile.map }[kind];
    const i = ((data.i ?? current) + count) % count, show = (n: number, s?: number) => this.scene.restart({ kind, i: n, s });
    button(this, 80, 40, 120, 50, 'Back', () => this.scene.start('menu'), 0x2b2f66, 18);
    text(this, 480, 36, { chars: 'Characters', guns: 'Weapons', modes: 'Game modes', maps: 'Maps' }[kind], 30);
    text(this, 480, 74, `${i + 1} of ${count}   •   ${profile.coins} coins`, 18, '#ffd166');
    panel(this, 480, 305, 740, 400);
    button(this, 55, 300, 70, 90, '‹', () => show(i - 1), 0x2b2f66, 44); button(this, 905, 300, 70, 90, '›', () => show(i + 1), 0x2b2f66, 44);
    let downX = 0;
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => { downX = p.x; }).on('pointerup', (p: Phaser.Input.Pointer) => { if (Math.abs(p.x - downX) > 80 * RES) show(i + (p.x < downX ? 1 : -1)); });
    const action = (label: string, run: () => void) => button(this, 660, 455, 280, 60, label, () => { run(); store(); show(i, data.s); }, label.startsWith('Buy') ? 0x9a6b00 : 0xe4572e);
    if (kind === 'chars') {
      const c = CHARACTERS[i];
      // the outfit button previews; the main button buys or wears what is shown
      const worn = outfit(i), look = data.s ?? worn, o = OUTFITS[look], item = { name: `skin:${i}:${o.name}`, price: o.price };
      this.live = i; this.wearing = look; paintFace(this, i, 1, look);
      this.add.image(300, 290, faceKey(i, look)).setScale(0.55);
      button(this, 300, 476, 300, 44, `Outfit: ${o.name}  ›`, () => show(i, (look + 1) % OUTFITS.length), 0x2b2f66, 19);
      text(this, 660, 150, c.name, 38); text(this, 660, 192, c.role, 20, '#2ec4b6'); text(this, 660, 228, c.about, 15, '#b8c0ff'); text(this, 660, 260, c.ability, 19);
      bar(this, 660, 305, 'Health', c.hp / 140); bar(this, 660, 340, 'Speed', c.speed / 230); bar(this, 660, 375, 'Recharge', 9 / c.cooldown);
      action(!owns(c) ? `Buy: ${c.price}` : !owns(item) ? `Buy outfit: ${o.price}` : profile.char === i && worn === look ? 'Selected' : 'Select',
        () => {
          const had = owns(c);
          if (!buy(c) || (had && !buy(item))) return;
          profile.char = i; if (owns(item)) profile.outfits[i] = look;
        });
    } else if (kind === 'guns') {
      const g = GUNS[i], slot = profile.guns.indexOf(i);
      const look = data.s ?? profile.finish, f = FINISHES[look], item = { name: `finish:${f.name}`, price: f.price };
      this.add.image(300, 270, gunKey(this, i, look)).setScale(1.8).setOrigin(0.76, 0.52);
      button(this, 300, 476, 300, 44, `Finish: ${f.name}  ›`, () => show(i, (look + 1) % FINISHES.length), 0x2b2f66, 19);
      text(this, 300, 420, `${FAMILIES[g.base]} family`, 20, '#2ec4b6');
      text(this, 660, 160, g.name, 38); text(this, 660, 205, slot < 0 ? '' : `In slot ${slot + 1}`, 20, '#ffd166');
      bar(this, 660, 250, 'Damage', g.damage * g.pellets / 100); bar(this, 660, 285, 'Fire rate', 0.07 / g.delay); bar(this, 660, 320, 'Range', g.range / 1100);
      bar(this, 660, 355, 'Magazine', g.mag / 100); bar(this, 660, 390, 'Reload', 0.8 / g.reload);
      button(this, 860, 40, 170, 50, 'Next family', () => show((g.base + 1) % 8), 0x2b2f66, 18);
      action(!owns(g) ? `Buy: ${g.price}` : !owns(item) ? `Buy finish: ${f.price}` : slot === 0 && profile.finish === look ? 'Equipped' : 'Equip',
        () => {
          const had = owns(g);
          if (!buy(g) || (had && !buy(item))) return;
          if (owns(item)) profile.finish = look;
          equip(i);
        });
    } else if (kind === 'modes') {
      const m = MODES[i];
      text(this, 480, 230, m.name, 46); text(this, 480, 310, `${m.teams.length} fighters\n${{ dm: 'Eliminate the other side', dom: 'Hold the zones', ctf: 'Bring the enemy flag home', bomb: 'Plant or defuse the bomb', survival: 'Outlast the waves' }[m.kind]}`, 24);
      action(profile.mode === i ? 'Selected' : 'Select', () => { profile.mode = i; });
    } else {
      // the whole map as a sketch
      const l = loadLevel(i), k = Math.min(690 / (l.cols * 40), 290 / (l.rows * 40)), x = 480 - l.cols * 20 * k, y = 265 - l.rows * 20 * k;
      // hand-drawn sketch: buildings in ink on paper, and where each side starts
      const g = this.add.graphics().fillStyle(0xf1e6c8).fillRect(x - 10, y - 8, l.cols * 40 * k + 20, l.rows * 40 * k + 16).lineStyle(1.5, 0x3d3425);
      for (const w of l.walls) if (w.kind !== 'door' && w.kind !== 'crate' && w.kind !== 'barrel') {
        if (w.kind !== 'building') { const c = w.kind === 'water' ? 0x2a9dbf : w.kind === 'tree' || w.kind === 'cactus' ? 0x40916c : 0x6b625a; if (w.kind === 'tree' || w.kind === 'rock') g.fillStyle(c).fillEllipse(x + (w.x + w.w / 2) * k, y + (w.y + w.h / 2) * k, w.w * k + 1, w.h * k + 1); else g.fillStyle(c).fillRect(x + w.x * k, y + w.y * k, w.w * k, w.h * k); continue; }
        const bx = x + w.x * k, by = y + w.y * k, bw = w.w * k, bh = w.h * k;
        g.strokeRect(bx, by, bw, bh).strokeRect(bx + 1, by - 1, bw, bh);
        for (let d = 4; d < bw; d += 5) g.lineBetween(bx + d, by, bx + d - Math.min(d, bh), by + Math.min(d, bh));
      }
      l.spawns.forEach((p, n) => { const px = x + p.x * k, py = y + p.y * k; g.fillStyle(n < 3 ? 0x1d6fd6 : 0xd62828).fillCircle(px, py, 8).lineStyle(2, 0x3d3425).strokeCircle(px, py, 11); });
      text(this, 300, 440, MAP_NAMES[i], 28); text(this, 300, 478, 'Blue: your spawns  •  Red: enemy spawns', 15, '#b8c0ff');
      action(profile.map === i ? 'Selected' : 'Select', () => { profile.map = i; });
    }
  }
}
declare const __PREVIEW__: boolean | undefined;
async function accountBar(scene: Phaser.Scene) {
  if (typeof __PREVIEW__ !== 'undefined') return; // sign-in works on the hosted website only
  const account = await import('../net/account'), email = await account.whoami();
  if (!scene.sys.isActive()) return;
  const b = document.createElement('button');
  b.textContent = email ? `Sign out (${email})` : 'Playing as guest  •  Sign in with Google';
  b.style.cssText = 'position:fixed;left:50%;bottom:2%;transform:translateX(-50%);font:bold 13px system-ui;padding:6px 14px;border:0;border-radius:18px;background:#fff;color:#222';
  b.onclick = () => void (email ? account.leave() : account.googleSignIn()).then(() => scene.scene.restart()).catch(e => { b.textContent = `Sign-in failed: ${e.code ?? e.message}`; });
  document.body.append(b);
  scene.events.once('shutdown', () => b.remove());
}
export class ProfileScene extends Base {
  constructor() { super('profile'); }
  create() {
    open(this); this.live = profile.char; this.wearing = outfit();
    const s = profile.stats;
    button(this, 80, 40, 120, 50, 'Back', () => this.scene.start('menu'), 0x2b2f66, 18);
    text(this, 480, 36, 'Profile', 32);
    panel(this, 180, 305, 250, 420); this.add.image(180, 270, faceKey(profile.char, outfit())).setScale(0.45);
    text(this, 180, 445, `Level ${rank()}  •  ${profile.coins} coins\n${division(profile.points)}  •  ${profile.points} rank points`, 16, '#ffd166'); bar(this, 130, 495, '', (profile.xp % 300) / 300);
    [['Matches', s.played], ['Win rate', `${s.played ? Math.round(100 * s.won / s.played) : 0}%`], ['Kills', s.kills], ['K / D', (s.kills / Math.max(1, s.deaths)).toFixed(1)]]
      .forEach(([label, value], i) => { const x = 395 + i * 145; panel(this, x, 180, 132, 96); text(this, x, 165, `${value}`, 30, '#2ec4b6'); text(this, x, 205, `${label}`, 16); });
    panel(this, 612, 387, 565, 256); text(this, 612, 282, 'Recent matches', 22, '#2ec4b6');
    (profile.history.length ? profile.history : ['No matches yet']).forEach((row, i) => text(this, 612, 318 + i * 31, row, 17, row.startsWith('Won') ? '#8dffb0' : '#ffffff'));
    const box = document.createElement('input');
    box.value = profile.name; box.maxLength = 14; box.setAttribute('aria-label', 'Player name');
    box.style.cssText = 'position:fixed;left:50%;top:11.5%;transform:translateX(-50%);width:11em;text-align:center;font:bold 15px system-ui;padding:1px;border-radius:8px';
    box.oninput = () => { profile.name = box.value.trim() || 'Player'; store(); };
    document.body.append(box);
    this.events.once('shutdown', () => box.remove());
    void accountBar(this);
  }
}
const PAGES = {
  general: [['Movement sensitivity', 'move', 0.5, 2, 0.1], ['Aim sensitivity', 'aim', 0.3, 3, 0.1], ['Running speed', 'speed', 0.8, 2.2, 0.1], ['Button size', 'size', 0.7, 1.4, 0.1],
    ['Match minutes', 'minutes', 1, 10, 1], ['Score limit (0 = normal)', 'limit', 0, 100, 1], ['Vibration (1 on, 0 off)', 'vibrate', 0, 1, 1], ['Music (1 on, 0 off)', 'music', 0, 1, 1], ['Sharp graphics, slower (reopen)', 'sharp', 0, 1, 1]],
  bot: [['Reaction time (s)', 'botReaction', 0.1, 1.5, 0.05], ['Aim wobble', 'botError', 0, 0.6, 0.02], ['Sight distance', 'botSight', 300, 650, 25], ['Fire pressure', 'botFire', 0.3, 1, 0.1], ['Uses abilities (1 yes)', 'botAbility', 0, 1, 1]],
} as const;
export class MissionsScene extends Base {
  constructor() { super('missions'); }
  create() {
    open(this);
    refresh(profile); store();
    button(this, 80, 40, 120, 50, 'Back', () => this.scene.start('menu'), 0x2b2f66, 18);
    text(this, 480, 36, 'Missions', 32);
    text(this, 820, 40, `${division(profile.points)} • ${profile.points} RP`, 20, '#ffd166');
    panel(this, 245, 303, 450, 440); panel(this, 715, 303, 450, 440);
    const row = (x: number, y: number, title: string, have: number, goal: number, reward: number) => {
      const done = have >= goal;
      text(this, x, y, title, 17, done ? '#8dffb0' : '#ffffff');
      text(this, x, y + 21, done ? `Done  •  ${reward} coins paid` : `${have} / ${goal}  •  ${reward} coins`, 14, done ? '#8dffb0' : '#b8c0ff');
    };
    text(this, 245, 105, 'Today', 22, '#2ec4b6');
    profile.daily.forEach((m, i) => row(245, 138 + i * 50, m.text, m.have, m.goal, m.reward));
    text(this, 245, 312, 'This week', 22, '#2ec4b6');
    profile.weekly.forEach((m, i) => row(245, 345 + i * 50, m.text, m.have, m.goal, m.reward));
    text(this, 715, 105, 'Achievements', 22, '#2ec4b6');
    ACHIEVEMENTS.forEach((a, i) => row(715, 135 + i * 48, `${a.name}: ${a.text}`, profile.achieved.includes(a.name) ? a.goal : Math.min(a.goal - 1, a.have(profile)), a.goal, a.reward));
  }
}
export class SettingsScene extends Base {
  constructor() { super('settings'); }
  create(data: { page?: keyof typeof PAGES }) {
    open(this);
    const page = data.page ?? 'general';
    text(this, 480, 36, page === 'bot' ? 'Custom bot (choose Bot: Custom in the menu)' : 'Settings', 26);
    PAGES[page].forEach(([label, key, min, max, step], i) => {
      const y = 86 + i * 47, value = text(this, 480, y, '', 21);
      const refresh = () => value.setText(`${label}: ${settings[key]}`);
      const change = (d: number) => () => { settings[key] = Math.round(Math.min(max, Math.max(min, settings[key] + d)) * 100) / 100; save(); refresh(); };
      button(this, 230, y, 70, 42, '−', change(-step)); button(this, 730, y, 70, 42, '+', change(step)); refresh();
    });
    button(this, 330, 505, 160, 46, 'Back', () => this.scene.start('menu'));
    button(this, 610, 505, 240, 46, page === 'bot' ? 'General settings' : 'Custom bot', () => this.scene.restart({ page: page === 'bot' ? 'general' : 'bot' }));
  }
}
export class LayoutScene extends Base {
  constructor() { super('layout'); }
  create() {
    open(this);
    this.cameras.main.setScroll(0, 0);
    const width = viewWidth(this.scale);
    this.add.graphics().fillStyle(0x151a3d).fillRect(0, 0, width, 540);
    text(this, width / 2, 60, 'Drag each control where you want it', 24);
    for (const name of Object.keys(DEFAULT_LAYOUT) as (keyof typeof DEFAULT_LAYOUT)[]) {
      const p = place(settings.layout[name], width), r = (name === 'stick' ? 75 : 36) * settings.size;
      const item = this.add.container(p.x, p.y, [this.add.circle(0, 0, r, 0x2a6f97, 0.7).setStrokeStyle(3, 0xffffff),
        this.add.text(0, 0, name === 'stick' ? 'Move' : name, { fontSize: '16px' }).setOrigin(0.5)]).setSize(r * 2, r * 2).setInteractive({ draggable: true });
      item.on('drag', (_: unknown, x: number, y: number) => {
        item.setPosition(Phaser.Math.Clamp(x, r, width - r), Phaser.Math.Clamp(y, 100, 540 - r));
        settings.layout[name] = { x: item.x > width / 2 ? item.x - width : item.x, y: item.y };
      });
    }
    button(this, width / 2 - 90, 140, 150, 56, 'Save', () => { save(); this.scene.start('menu'); }, 0xe4572e);
    button(this, width / 2 + 90, 140, 150, 56, 'Reset', () => { settings.layout = structuredClone(DEFAULT_LAYOUT); save(); this.scene.restart(); });
  }
}
