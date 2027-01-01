// The big "you got them" moment: banner, streak title, sound and a buzz.
import Phaser from 'phaser';
import { note } from './sound';
import { settings } from './settings';
const MULTI = ['ELIMINATED', 'DOUBLE KILL', 'TRIPLE KILL', 'QUAD KILL', 'RAMPAGE'];
export class KillBanner {
  private box: Phaser.GameObjects.Container; private title: Phaser.GameObjects.Text; private sub: Phaser.GameObjects.Text;
  private multi = 0; private streak = 0; private last = -1e9;
  constructor(private scene: Phaser.Scene, centre: number) {
    const g = scene.add.graphics();
    g.fillStyle(0x000000, 0.35).fillRoundedRect(-206, -38, 420, 92, 18).fillStyle(0x1b1030, 0.94).fillRoundedRect(-210, -44, 420, 92, 18)
      .fillStyle(0xe4572e).fillRoundedRect(-210, -44, 92, 92, 18).lineStyle(4, 0xffd166).strokeRoundedRect(-210, -44, 420, 92, 18);
    // skull badge
    g.fillStyle(0xffffff).fillCircle(-164, -6, 26).fillRoundedRect(-178, 8, 28, 22, 6).fillStyle(0x1b1030).fillCircle(-174, -5, 7).fillCircle(-154, -5, 7)
      .fillTriangle(-164, 2, -169, 11, -159, 11).fillRect(-171, 19, 3, 11).fillRect(-165, 19, 3, 11).fillRect(-159, 19, 3, 11);
    const style = { fontFamily: 'system-ui, sans-serif', fontStyle: 'bold', color: '#ffffff' };
    this.title = scene.add.text(46, -15, '', { ...style, fontSize: '32px', color: '#ffd166' }).setOrigin(0.5);
    this.sub = scene.add.text(46, 22, '', { ...style, fontSize: '19px' }).setOrigin(0.5);
    this.box = scene.add.container(centre, 160, [g, this.title, this.sub]).setScrollFactor(0).setDepth(13).setVisible(false);
  }
  /** The player died, so the streak ends. */
  reset() { this.streak = this.multi = 0; }
  show(victim: string) {
    const now = this.scene.time.now;
    this.multi = now - this.last < 4500 ? this.multi + 1 : 0; this.last = now; this.streak++;
    this.title.setText(MULTI[Math.min(this.multi, MULTI.length - 1)]);
    this.sub.setText(`You took out ${victim}${this.streak > 1 ? `  •  ${this.streak} streak` : ''}`);
    this.scene.tweens.killTweensOf(this.box);
    this.box.setVisible(true).setAlpha(1).setScale(1.7);
    this.scene.tweens.add({ targets: this.box, scale: 1, duration: 230, ease: 'Back.easeOut' });
    this.scene.tweens.add({ targets: this.box, alpha: 0, y: { from: 160, to: 130 }, delay: 1900, duration: 350, onComplete: () => this.box.setVisible(false).setY(160) });
    this.box.setY(160);
    [660, 880, 1320].forEach((f, i) => this.scene.time.delayedCall(i * 90, () => note('triangle', f * (1 + this.multi * 0.12), 0.22, 0.12)));
    if (settings.vibrate) navigator.vibrate?.([40, 40, 80]);
  }
}
