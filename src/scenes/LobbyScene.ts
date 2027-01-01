import Phaser from 'phaser';
import { fit, RES } from '../ui/fit';
import { music } from '../ui/music';
import { unlock } from '../ui/sound';
import { settings } from '../ui/settings';
import { profile } from '../meta/profile';
import { MODES } from '../config/modes';
import { MAP_NAMES } from '../maps/levels';
import { Link, host, join } from '../net/peer';
import { Signal, localSignal, Room } from '../net/signal';
import type { Setup } from '../net/sync';
declare const __PREVIEW__: boolean | undefined;
export type Online = { setup: Setup; my: number; links: { id: number; link: Link }[] };
type Guest = { link: Link; name: string; char: number; guns: number[] };

export class LobbyScene extends Phaser.Scene {
  private guests: Guest[] = []; private room?: Room; private together = false; private note = ''; private started = false;
  constructor() { super('lobby'); }
  create() {
    fit(this.scale);
    this.cameras.main.setOrigin(0, 0).setZoom(RES).setScroll((960 - this.scale.width / RES) / 2, 0);
    music('menu'); this.guests = []; this.room = undefined; this.note = ''; this.started = false;
    this.draw();
    this.events.once('shutdown', () => { document.getElementById('code')?.remove(); if (!this.started) { this.room?.close(); this.room = undefined; } });
  }
  private button(x: number, y: number, label: string, go: () => void, color = '#2b2f66') {
    this.add.text(x, y, label, { fontSize: '26px', fontStyle: 'bold', backgroundColor: color, padding: { x: 22, y: 12 } }).setOrigin(0.5).setInteractive().on('pointerup', () => { unlock(); go(); });
  }
  private say(x: number, y: number, label: string, size = 22, color = '#ffffff') {
    this.add.text(x, y, label, { fontSize: `${size}px`, color, align: 'center' }).setOrigin(0.5);
  }
  private async signal(): Promise<Signal> {
    if (location.hash === '#local') return localSignal;
    if (typeof __PREVIEW__ !== 'undefined') throw new Error('Online play needs the hosted website. See ONLINE.md.');
    return (await import('../net/firebase-signal')).firebaseSignal;
  }
  private fail = (e: unknown) => { this.note = (e as Error).message; this.draw(); };
  private draw() {
    if (this.sys.settings.status > Phaser.Scenes.RUNNING) return; // already left the screen
    this.children.removeAll(true); document.getElementById('code')?.remove();
    this.say(480, 45, 'Play with friends', 36, '#2ec4b6');
    this.button(80, 45, 'Back', () => this.scene.start('menu'));
    this.say(480, 500, this.note, 20, '#ffd166');
    const mode = MODES[profile.mode];
    if (this.room) {
      this.say(480, 120, 'Room code', 22); this.say(480, 175, this.room.code, 64, '#ffd166');
      this.say(480, 250, `${mode.name}  •  ${MAP_NAMES[profile.map]}\nPlayers: ${[profile.name, ...this.guests.map(g => g.name)].join(', ')}\nEmpty places are filled by bots`, 22);
      this.button(480, 345, `Friends are ${this.together ? 'on my team' : 'against me'}`, () => { this.together = !this.together; this.draw(); });
      this.button(480, 425, 'Start match', () => this.start(), '#e4572e');
      return;
    }
    this.button(480, 140, 'Create a room', async () => {
      if (mode.kind === 'survival') return this.fail(new Error('Choose another mode: Survival is single player'));
      this.note = 'Creating room…'; this.draw();
      try { this.room = await host(await this.signal(), link => this.welcome(link)); this.note = ''; this.draw(); } catch (e) { this.fail(e); }
    }, '#e4572e');
    this.say(480, 240, 'or join with a friend’s code', 22);
    const box = document.createElement('input');
    box.id = 'code'; box.maxLength = 5; box.placeholder = 'CODE'; box.setAttribute('aria-label', 'Room code'); box.autocapitalize = 'characters';
    box.style.cssText = 'position:fixed;left:50%;top:54%;transform:translateX(-50%);width:6em;text-align:center;font:bold 20px system-ui;text-transform:uppercase;border-radius:8px';
    document.body.append(box);
    this.button(480, 380, 'Join', () => void this.enter(box.value.trim().toUpperCase()));
  }
  private welcome(link: Link) {
    if (this.started || this.guests.length >= Math.min(3, MODES[profile.mode].teams.length - 1)) return link.send({ t: 'full' });
    link.onMessage = m => { if (m.t === 'hello') { this.guests.push({ link, name: String(m.name).slice(0, 14), char: m.char, guns: m.guns }); this.draw(); } };
    link.onClose = () => { this.guests = this.guests.filter(g => g.link !== link); this.draw(); };
  }
  private start() {
    if (!this.guests.length) return this.fail(new Error('Waiting for a friend to join'));
    const teams: number[] = [...MODES[profile.mode].teams], free = teams.map((_, i) => i).slice(1);
    free.sort((a, b) => (+(teams[a] === teams[0]) - +(teams[b] === teams[0])) * (this.together ? -1 : 1));
    const ids = this.guests.map((_, n) => free[n]);
    const chars = teams.map(() => Math.floor(Math.random() * 8)), guns = teams.map(() => [0, 1]);
    chars[0] = profile.char; guns[0] = profile.guns;
    this.guests.forEach((g, n) => { chars[ids[n]] = g.char; guns[ids[n]] = g.guns; });
    const objective = MODES[profile.mode].kind === 'bomb';
    const setup: Setup = { map: profile.map, mode: profile.mode, chars, guns, humans: [0, ...ids], pace: settings.speed,
      time: objective ? Infinity : settings.minutes * 60, target: !objective && settings.limit ? settings.limit : MODES[profile.mode].target };
    this.guests.forEach((g, n) => g.link.send({ t: 'start', setup: { ...setup, time: objective ? -1 : setup.time }, you: ids[n] }));
    this.started = true;
    const room = this.room; setTimeout(() => room?.close(), 1000); // the code is no longer needed
    this.scene.start('game', { online: { setup, my: 0, links: this.guests.map((g, n) => ({ id: ids[n], link: g.link })) } satisfies Online });
  }
  private async enter(code: string) {
    if (code.length !== 5) return this.fail(new Error('A room code has 5 characters'));
    this.note = 'Connecting…'; this.draw();
    try {
      const link = await join(await this.signal(), code);
      link.onClose = () => this.fail(new Error('The host left'));
      link.onMessage = m => {
        if (m.t === 'full') this.fail(new Error('That room is full'));
        if (m.t === 'start') { this.started = true; if (m.setup.time === -1) m.setup.time = Infinity; this.scene.start('game', { online: { setup: m.setup, my: m.you, links: [{ id: 0, link }] } satisfies Online }); }
      };
      link.send({ t: 'hello', name: profile.name, char: profile.char, guns: profile.guns });
      this.note = 'Joined. Waiting for the host to start…'; this.draw();
    } catch (e) { this.fail(e); }
  }
}
