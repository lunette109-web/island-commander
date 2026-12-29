import { GameEngine } from './engine/GameEngine.js';
import { Renderer } from './engine/Renderer.js';
import { InputManager } from './engine/InputManager.js';
import { IslandScene } from './game/IslandScene.js';

function init() {
  const canvas = document.getElementById('game-canvas');
  const fpsElement = document.getElementById('hud-fps');
  const fleetElement = document.getElementById('hud-fleet');
  const deployBtn = document.getElementById('btn-deploy');
  const pauseBtn = document.getElementById('btn-pause');

  const renderer = new Renderer(canvas, 1280, 720);
  const input = new InputManager(canvas, (cx, cy) => renderer.screenToWorld(cx, cy));
  const scene = new IslandScene();

  const syncHud = () => {
    const status = scene.getFleetStatus();
    if (fleetElement) {
      fleetElement.textContent = `Fleet: ${status.active}/${status.max} (Reserve: ${status.reserve})`;
    }
    if (deployBtn) {
      deployBtn.disabled = !status.canDeploy;
    }
  };

  const engine = new GameEngine({
    renderer,
    input,
    onFpsUpdate: (fps) => {
      if (fpsElement) {
        fpsElement.textContent = `FPS: ${fps}`;
      }
      syncHud();
    },
  });

  if (deployBtn) {
    deployBtn.addEventListener('click', () => {
      scene.deployReserveShip();
      syncHud();
    });
  }

  if (pauseBtn) {
    pauseBtn.addEventListener('click', () => {
      engine.togglePause();
      pauseBtn.textContent = engine.isPaused ? 'Resume' : 'Pause';
    });
  }

  engine.setScene(scene);
  syncHud();
  engine.start();
}

window.addEventListener('DOMContentLoaded', init);
