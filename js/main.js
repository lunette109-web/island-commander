import { GameEngine } from './engine/GameEngine.js';
import { Renderer } from './engine/Renderer.js';
import { InputManager } from './engine/InputManager.js';
import { SoundManager } from './engine/SoundManager.js';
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
  const hudRestartBtn = document.getElementById('btn-hud-restart');
  const hudMenuBtn = document.getElementById('btn-hud-menu');
  const hudElement = document.getElementById('hud');
  const missionBanner = document.getElementById('mission-banner');
  const missionText = document.getElementById('mission-text');
  const mainMenu = document.getElementById('main-menu');
  const instructionsModal = document.getElementById('instructions-modal');
  const playBtn = document.getElementById('btn-play');
  const tutorialBtn = document.getElementById('btn-tutorial');
  const instructionsBtn = document.getElementById('btn-instructions');
  const closeInstructionsBtn = document.getElementById('btn-close-instructions');
  const soundBtn = document.getElementById('btn-sound');
  const tutorialBanner = document.getElementById('tutorial-banner');
  const tutorialStepLabel = document.getElementById('tutorial-step-label');
  const tutorialTitle = document.getElementById('tutorial-title');
  const tutorialText = document.getElementById('tutorial-text');
  const tutorialNextBtn = document.getElementById('btn-tutorial-next');
  const tutorialSkipBtn = document.getElementById('btn-tutorial-skip');
  const endScreen = document.getElementById('end-screen');
  const endTitle = document.getElementById('end-title');
  const endSummary = document.getElementById('end-summary');
  const restartBtn = document.getElementById('btn-restart');
  const nextLevelBtn = document.getElementById('btn-next-level');
  const endMenuBtn = document.getElementById('btn-end-menu');

  let soundEnabled = true;
  const levelPerformance = {
    1: { lastScore: 0, bestScore: 0 },
    2: { lastScore: 0, bestScore: 0 },
  };
  let endScreenShownForStatus = 'playing';

  const renderer = new Renderer(canvas, 1280, 720);
  const input = new InputManager(canvas, (cx, cy) => renderer.screenToWorld(cx, cy));
  const sound = new SoundManager();
  const scene = new IslandScene(sound);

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

    if (missionText) {
      if (scene.gameStatus === 'won') {
        missionText.textContent = 'Mission Complete! All islands captured.';
      } else if (scene.gameStatus === 'lost') {
        missionText.textContent = 'Mission Failed. Refresh to retry Level 1.';
      } else if (hud.remainingIslands === 1) {
        missionText.textContent = 'Final Objective: Assault the Enemy Citadel! Clear defenders and hold inside its ring to capture.';
      } else {
        missionText.textContent = 'Mission: Capture all 4 islands. Hold ships inside an island ring (clear of enemies) to fill capture to 100%.';
      }
    }

    if (endScreen && scene.gameStatus !== 'playing') {
      if (endScreenShownForStatus !== scene.gameStatus) {
        endScreenShownForStatus = scene.gameStatus;
        const perf = levelPerformance[scene.level] || { lastScore: 0, bestScore: 0 };
        perf.lastScore = hud.score;
        if (hud.score > perf.bestScore) perf.bestScore = hud.score;
        levelPerformance[scene.level] = perf;
      }

      endScreen.classList.remove('hidden');
      const perf = levelPerformance[scene.level];
      const totalCampaignScore = levelPerformance[1].bestScore + levelPerformance[2].bestScore;

      if (scene.gameStatus === 'won' && scene.level === 2) {
        if (endTitle) {
          endTitle.textContent = 'CAMPAIGN COMPLETE! OVERALL VICTORY';
          endTitle.style.color = '#38bdf8';
        }
        if (endSummary) {
          endSummary.textContent = `Level 2 Score: ${hud.score} (Best: ${perf.bestScore}) • Total Campaign Best: ${totalCampaignScore}`;
        }
      } else if (scene.gameStatus === 'won') {
        if (endTitle) {
          endTitle.textContent = 'VICTORY! LEVEL 1 COMPLETE';
          endTitle.style.color = '#38bdf8';
        }
        if (endSummary) {
          endSummary.textContent = `Level 1 Score: ${hud.score} (Best: ${perf.bestScore}) • Islands: ${hud.capturedIslands}/${scene.islands.length}`;
        }
      } else {
        if (endTitle) {
          endTitle.textContent = `DEFEAT — LEVEL ${scene.level}`;
          endTitle.style.color = '#f87171';
        }
        if (endSummary) {
          endSummary.textContent = `Fleet lost or time expired. Score: ${hud.score} • Islands: ${hud.capturedIslands}/${scene.islands.length}`;
        }
      }

      if (hudRestartBtn) {
    hudRestartBtn.addEventListener('click', () => {
      scene.loadLevel(scene.level);
      if (endScreen) endScreen.classList.add('hidden');
      engine.isPaused = false;
      if (pauseBtn) pauseBtn.textContent = 'Pause';
      syncHud();
    });
  }

  if (hudMenuBtn) {
    hudMenuBtn.addEventListener('click', () => {
      scene.loadLevel(1);
      if (endScreen) endScreen.classList.add('hidden');
      if (hudElement) hudElement.classList.add('hidden');
      if (missionBanner) missionBanner.classList.add('hidden');
      if (tutorialBanner) tutorialBanner.classList.add('hidden');
      if (mainMenu) mainMenu.classList.remove('hidden');
      engine.isPaused = true;
      syncHud();
    });
  }

  if (nextLevelBtn) {
        nextLevelBtn.classList.toggle('hidden', !(scene.gameStatus === 'won' && scene.level === 1));
      }
    } else {
      endScreenShownForStatus = 'playing';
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

  const tutorialSteps = [
    { title: 'Select Ships', text: 'Click or tap any blue ship (highlighted in yellow) to select it.' },
    { title: 'Select Islands', text: 'Click or tap any island to inspect its ownership status.' },
    { title: 'Move Your Fleet', text: 'With a ship selected, click/tap open water or use WASD / Arrow keys.' },
    { title: 'Capture Islands', text: 'Move ships near neutral or enemy islands to fill the capture ring.' },
    { title: 'Manage Limited Fleet', text: 'Your fleet is capped at 4 ships. Select a blue island and click Deploy.' },
    { title: 'Win & Lose', text: 'Win by capturing all islands before time runs out. Lose if your fleet is destroyed or time hits 00:00.' },
  ];

  const renderTutorialStep = () => {
    const step = scene.tutorialStep;
    if (step < 0 || step >= tutorialSteps.length) {
      scene.tutorialStep = -1;
      if (tutorialBanner) tutorialBanner.classList.add('hidden');
      return;
    }
    const data = tutorialSteps[step];
    if (tutorialStepLabel) tutorialStepLabel.textContent = `Step ${step + 1} of ${tutorialSteps.length}`;
    if (tutorialTitle) tutorialTitle.textContent = data.title;
    if (tutorialText) tutorialText.textContent = data.text;
    if (tutorialNextBtn) tutorialNextBtn.textContent = step === tutorialSteps.length - 1 ? 'Finish' : 'Next';
    if (tutorialBanner) tutorialBanner.classList.remove('hidden');
  };

  if (tutorialBtn) {
    tutorialBtn.addEventListener('click', () => {
      if (mainMenu) mainMenu.classList.add('hidden');
      if (hudElement) hudElement.classList.remove('hidden');
      if (missionBanner) missionBanner.classList.remove('hidden');
      sound.startMusic();
      engine.isPaused = false;
      if (pauseBtn) pauseBtn.textContent = 'Pause';
      scene.tutorialStep = 0;
      renderTutorialStep();
    });
  }

  if (tutorialNextBtn) {
    tutorialNextBtn.addEventListener('click', () => {
      scene.tutorialStep += 1;
      renderTutorialStep();
    });
  }

  if (tutorialSkipBtn) {
    tutorialSkipBtn.addEventListener('click', () => {
      scene.tutorialStep = -1;
      renderTutorialStep();
    });
  }

  if (hudRestartBtn) {
    hudRestartBtn.addEventListener('click', () => {
      scene.loadLevel(scene.level);
      if (endScreen) endScreen.classList.add('hidden');
      engine.isPaused = false;
      if (pauseBtn) pauseBtn.textContent = 'Pause';
      syncHud();
    });
  }

  if (hudMenuBtn) {
    hudMenuBtn.addEventListener('click', () => {
      scene.loadLevel(1);
      if (endScreen) endScreen.classList.add('hidden');
      if (hudElement) hudElement.classList.add('hidden');
      if (missionBanner) missionBanner.classList.add('hidden');
      if (tutorialBanner) tutorialBanner.classList.add('hidden');
      if (mainMenu) mainMenu.classList.remove('hidden');
      engine.isPaused = true;
      syncHud();
    });
  }

  if (nextLevelBtn) {
    nextLevelBtn.addEventListener('click', () => {
      scene.loadLevel(2);
      if (endScreen) endScreen.classList.add('hidden');
      engine.isPaused = false;
      if (pauseBtn) pauseBtn.textContent = 'Pause';
      syncHud();
    });
  }

  if (restartBtn) {
    restartBtn.addEventListener('click', () => {
      scene.loadLevel(scene.level);
      if (endScreen) endScreen.classList.add('hidden');
      engine.isPaused = false;
      if (pauseBtn) pauseBtn.textContent = 'Pause';
      syncHud();
    });
  }

  if (endMenuBtn) {
    endMenuBtn.addEventListener('click', () => {
      scene.resetLevel1();
      if (endScreen) endScreen.classList.add('hidden');
      if (hudElement) hudElement.classList.add('hidden');
      if (missionBanner) missionBanner.classList.add('hidden');
      if (mainMenu) mainMenu.classList.remove('hidden');
      engine.isPaused = true;
      syncHud();
    });
  }

  if (playBtn) {
    playBtn.addEventListener('click', () => {
      if (mainMenu) mainMenu.classList.add('hidden');
      if (hudElement) hudElement.classList.remove('hidden');
      if (missionBanner) missionBanner.classList.remove('hidden');
      sound.startMusic();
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
      sound.setEnabled(soundEnabled);
      soundBtn.textContent = `Sound: ${soundEnabled ? 'ON' : 'OFF'}`;
    });
  }

  engine.isPaused = true;
  engine.setScene(scene);
  syncHud();
  engine.start();
}

window.addEventListener('DOMContentLoaded', init);
