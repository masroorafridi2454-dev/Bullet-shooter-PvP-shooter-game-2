import Phaser from 'phaser';
import './ui/fast-circles';
import { RES } from './ui/fit';
import { profile } from './meta/profile';
import { MenuScene, SlideScene, ProfileScene, MissionsScene, SettingsScene, LayoutScene } from './scenes/MenuScenes';
import { LobbyScene } from './scenes/LobbyScene';
import { GameScene } from './scenes/GameScene';
// Text is rasterised at the same density as everything else.
const factory = Phaser.GameObjects.GameObjectFactory.prototype, plain = factory.text;
factory.text = function (this: Phaser.GameObjects.GameObjectFactory, ...args: Parameters<typeof plain>) { return plain.apply(this, args).setResolution(RES); };
export const game = new Phaser.Game({
  type: Phaser.AUTO, parent: 'game', width: 960 * RES, height: 540 * RES, backgroundColor: '#101820',
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH }, scene: [MenuScene, SlideScene, ProfileScene, MissionsScene, SettingsScene, LayoutScene, LobbyScene, GameScene],
});
Object.assign(window, { game, profile, RES });
