import { GameEngine } from './engine/GameEngine.js';
import { Renderer } from './engine/Renderer.js';
import { InputManager } from './engine/InputManager.js';
import { IslandScene } from './game/IslandScene.js';

function init() {
  const canvas = document.getElementById('game-canvas');
  const fpsElement = document.getElementById('hud-fps');
  const levelElement = document.getElementById('hud-level');
  const timerElement = document.getElementById('hud-timer');
  const scoreElement = document.getElementById('hud-score');
  const playerFleetElement = document.getElementById('hud-player-fleet');
  const enemyFleetElement = document.getElementById('hud-enemy-fleet');
  const capturedElement = document.getElementById('hud-captured');
  const remainingElement = document.getElementById('hud-remaining');
  const deployBtn = document.getElementById('btn-deploy');
  const pauseBtn = document.getElementById('btn-pause');
  const hudElement = document.getElementById('hud');
  const mainMenu = document.getElementById('main-menu');
  const instructionsModal = document.getElementById('instructions-modal');
  const playBtn = document.getElementById('btn-play');
  const instructionsBtn = document.getElementById('btn-instructions');
  const closeInstructionsBtn = document.getElementById('btn-close-instructions');
  const soundBtn = document.getElementById('btn-sound');

  let soundEnabled = true;

  const renderer = new Renderer(canvas, 1280, 720);
  const input = new InputManager(canvas, (cx, cy) => renderer.screenToWorld(cx, cy));
  const scene = new IslandScene();

  const formatTime = (seconds) => {
    const s = Math.ceil(seconds);
    const mins = Math.floor(s / 60);
    const secs = s % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  const syncHud = () => {
    const hud = scene.getHudState();
    if (levelElement) levelElement.textContent = `Level: ${hud.level}`;
    if (timerElement) timerElement.textContent = `Time: ${formatTime(hud.timeRemaining)}`;
    if (scoreElement) scoreElement.textContent = `Score: ${hud.score}`;
    if (playerFleetElement) playerFleetElement.textContent = `Player: ${hud.playerFleet}/${hud.maxFleet} (Res: ${hud.reserveFleet})`;
    if (enemyFleetElement) enemyFleetElement.textContent = `Enemy: ${hud.enemyFleet}`;
    if (capturedElement) capturedElement.textContent = `Captured: ${hud.capturedIslands}`;
    if (remainingElement) remainingElement.textContent = `Remaining: ${hud.remainingIslands}`;
    if (deployBtn) deployBtn.disabled = !hud.canDeploy;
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

  if (playBtn) {
    playBtn.addEventListener('click', () => {
      if (mainMenu) mainMenu.classList.add('hidden');
      if (hudElement) hudElement.classList.remove('hidden');
      engine.isPaused = false;
      if (pauseBtn) pauseBtn.textContent = 'Pause';
    });
  }

  if (instructionsBtn && instructionsModal) {
    instructionsBtn.addEventListener('click', () => {
      instructionsModal.classList.remove('hidden');
    });
  }

  if (closeInstructionsBtn && instructionsModal) {
    closeInstructionsBtn.addEventListener('click', () => {
      instructionsModal.classList.add('hidden');
    });
  }

  if (soundBtn) {
    soundBtn.addEventListener('click', () => {
      soundEnabled = !soundEnabled;
      soundBtn.textContent = `Sound: ${soundEnabled ? 'ON' : 'OFF'}`;
    });
  }

  engine.isPaused = true;
  engine.setScene(scene);
  syncHud();
  engine.start();
}

window.addEventListener('DOMContentLoaded', init);
