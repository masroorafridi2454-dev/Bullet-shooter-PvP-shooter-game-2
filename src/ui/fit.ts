import Phaser from 'phaser';
import { settings } from './settings';
/** Pixels drawn per layout unit, so art is sharp on high-density phone screens. */
export const RES = settings.sharp ? Math.min(2, Math.max(1, Math.min(innerWidth, innerHeight) * (devicePixelRatio || 1) / 540)) : 1;
export const viewWidth = (scale: Phaser.Scale.ScaleManager) => scale.width / RES;
export function fit(scale: Phaser.Scale.ScaleManager) {
  const long = Math.max(innerWidth, innerHeight), short = Math.min(innerWidth, innerHeight);
  const width = Math.round(540 * Math.min(2.7, Math.max(16 / 9, long / short)) * RES);
  if (width !== scale.width) scale.setGameSize(width, Math.round(540 * RES));
}
