import Phaser from 'phaser';
import { WORLD_HEIGHT, WORLD_WIDTH } from '../rules/simulation';
import { BattleScene, BattleSceneBridge } from './BattleScene';

export function createPhaserGame(
  parent: HTMLElement,
  bridge: BattleSceneBridge
): { game: Phaser.Game; scene: BattleScene } {
  const scene = new BattleScene(bridge);
  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent,
    width: WORLD_WIDTH,
    height: WORLD_HEIGHT,
    backgroundColor: '#1b1917',
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
    },
    roundPixels: false,
    scene: [scene],
  });

  if (typeof window !== 'undefined') {
    (window as unknown as { game?: Phaser.Game }).game = game;
  }

  return { game, scene };
}
