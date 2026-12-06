import Phaser from 'phaser';
import './style.css';
import { TempleScene } from './temple-scene.js';

const config = {
  type: Phaser.AUTO,
  parent: 'game-root',
  width: 640,
  height: 384,
  backgroundColor: '#18291f',
  pixelArt: true,
  roundPixels: true,
  antialias: false,
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
    width: 640,
    height: 384,
  },
  scene: [TempleScene],
};

new Phaser.Game(config);
