// Drawing only: the world's state and the current screen in, pixels out. The 1280x720
// playfield is scaled to fit the window and centred, the margin filled with the backdrop
// colour. Flat shapes and canvas text: an autumn farm at sunset, a running turkey, the
// farmer closing in behind, hay bales, fences, low branches with a dangling carving knife,
// and the oven with its fire. Every animation reads the world's own elapsed time, so a
// staged screenshot is the same frame every time it is taken.
import { FIELD, FONT, GOAL_DISTANCE, HEARTS, PALETTE } from './config.js';
import { KIND_BRANCH, KIND_CORN, KIND_FENCE, KIND_HAY, KIND_OVEN } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';
export const SCREEN_ESCAPED = 'escaped';

/** The panel's width; its height grows with its lines. */
const PANEL = { width: 640, top: 150, line: 34, bottom: 76 };

function cachedLabel(prefix) {
  let value = -1;
  let text = '';
  return function label(next) {
    if (next !== value) {
      value = next;
      text = prefix + next;
    }
    return text;
  };
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const scoreLabel = cachedLabel('Score ');
  const distanceLabel = cachedLabel('');
  const finalLabel = cachedLabel('Score ');
  const bestLabel = cachedLabel('Best ');
  let skyGradient = null;

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
    skyGradient = null;
  }

  const fonts = new Map();
  function text(value, x, y, size, color, align) {
    if (!fonts.has(size)) fonts.set(size, `bold ${size}px ${FONT}`);
    context.font = fonts.get(size);
    context.fillStyle = color;
    context.textAlign = align;
    context.fillText(value, x, y);
  }
  function plainText(value, x, y, size, color, align) {
    if (!fonts.has(size)) fonts.set(size, `bold ${size}px ${FONT}`);
    context.font = fonts.get(size);
    context.fillStyle = color;
    context.textAlign = align;
    context.fillText(value, x, y);
  }

  function sky() {
    if (skyGradient === null) {
      skyGradient = context.createLinearGradient(0, 0, 0, FIELD.groundY);
      skyGradient.addColorStop(0, PALETTE.skyTop);
      skyGradient.addColorStop(0.55, PALETTE.skyMid);
      skyGradient.addColorStop(1, PALETTE.skyBottom);
    }
    context.fillStyle = skyGradient;
    context.fillRect(0, 0, FIELD.width, FIELD.groundY);
  }

  function drawCloud(x, y, scale) {
    context.fillStyle = PALETTE.cloud;
    context.beginPath();
    context.arc(x, y, 26 * scale, 0, Math.PI * 2);
    context.arc(x + 30 * scale, y - 10 * scale, 30 * scale, 0, Math.PI * 2);
    context.arc(x + 66 * scale, y, 24 * scale, 0, Math.PI * 2);
    context.fill();
  }

  function drawHills(distance) {
    context.fillStyle = PALETTE.hillFar;
    context.beginPath();
    context.moveTo(0, FIELD.groundY);
    for (let x = 0; x <= FIELD.width; x += 80) {
      const y = FIELD.groundY - 90 - Math.sin((x + distance * 0.12) * 0.004) * 42;
      context.lineTo(x, y);
    }
    context.lineTo(FIELD.width, FIELD.groundY);
    context.closePath();
    context.fill();
    context.fillStyle = PALETTE.hillNear;
    context.beginPath();
    context.moveTo(0, FIELD.groundY);
    for (let x = 0; x <= FIELD.width; x += 80) {
      const y = FIELD.groundY - 34 - Math.sin((x + distance * 0.3) * 0.006 + 2) * 22;
      context.lineTo(x, y);
    }
    context.lineTo(FIELD.width, FIELD.groundY);
    context.closePath();
    context.fill();
  }

  function drawBarn(distance) {
    const x = ((900 - distance * 0.3) % 2200 + 2200) % 2200 - 400;
    const y = FIELD.groundY - 150;
    context.fillStyle = PALETTE.barn;
    context.fillRect(x, y, 190, 150);
    context.fillStyle = PALETTE.barnRoof;
    context.beginPath();
    context.moveTo(x - 14, y);
    context.lineTo(x + 95, y - 62);
    context.lineTo(x + 204, y);
    context.closePath();
    context.fill();
    context.fillStyle = PALETTE.panel;
    context.fillRect(x + 72, y + 78, 46, 72);
    context.fillStyle = PALETTE.cloud;
    context.fillRect(x + 30, y + 30, 34, 30);
    context.fillRect(x + 126, y + 30, 34, 30);
  }

  function drawFence(distance) {
    context.fillStyle = PALETTE.fence;
    const spacing = 120;
    const offset = -(distance % spacing);
    for (let x = offset; x < FIELD.width + spacing; x += spacing) {
      context.fillRect(x, FIELD.groundY - 52, 10, 52);
    }
    context.fillRect(0, FIELD.groundY - 46, FIELD.width, 7);
    context.fillRect(0, FIELD.groundY - 24, FIELD.width, 7);
  }

  function drawGround(distance) {
    context.fillStyle = PALETTE.ground;
    context.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
    context.fillStyle = PALETTE.groundDark;
    const spacing = 90;
    const offset = -(distance % spacing);
    for (let x = offset; x < FIELD.width + spacing; x += spacing) {
      context.beginPath();
      context.moveTo(x, FIELD.groundY + 80);
      context.lineTo(x + 8, FIELD.groundY + 62);
      context.lineTo(x + 16, FIELD.groundY + 80);
      context.closePath();
      context.fill();
    }
    context.fillStyle = PALETTE.dirt;
    context.fillRect(0, FIELD.groundY, FIELD.width, 6);
  }

  /** The turkey: a fanned tail, a round brown body, a head with a wattle, running legs. */
  function drawTurkey(player, elapsed) {
    const cx = player.x + player.width / 2;
    const base = player.y + player.height;
    const bob = player.onGround ? Math.sin(player.runPhase * 2) * 2 : 0;
    const slide = player.sliding;
    context.save();
    context.translate(cx, base + bob);
    if (slide) context.scale(1.25, 0.55);
    else if (!player.onGround) context.scale(1.05, 0.95);
    // Tail fan.
    for (let index = 0; index < 5; index += 1) {
      const angle = -Math.PI / 2 + (index - 2) * 0.42;
      context.fillStyle = PALETTE.tail[index];
      context.save();
      context.rotate(angle);
      context.beginPath();
      context.ellipse(0, -34, 13, 34, 0, 0, Math.PI * 2);
      context.fill();
      context.restore();
    }
    // Body.
    context.fillStyle = PALETTE.turkeyBody;
    context.beginPath();
    context.ellipse(0, -16, 30, 22, 0, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = PALETTE.turkeyDark;
    context.beginPath();
    context.ellipse(-6, -10, 18, 12, 0, 0, Math.PI * 2);
    context.fill();
    // Head and wattle.
    context.fillStyle = PALETTE.head;
    context.beginPath();
    context.arc(22, -36, 11, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = PALETTE.beak;
    context.beginPath();
    context.moveTo(32, -38);
    context.lineTo(44, -34);
    context.lineTo(32, -31);
    context.closePath();
    context.fill();
    context.fillStyle = PALETTE.wattle;
    context.beginPath();
    context.ellipse(26, -26, 4, 7, 0, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = '#22252c';
    context.beginPath();
    context.arc(25, -39, 2.5, 0, Math.PI * 2);
    context.fill();
    // Wing.
    context.fillStyle = PALETTE.turkeyDark;
    context.beginPath();
    context.ellipse(-4, -16, 16, 10, -0.4, 0, Math.PI * 2);
    context.fill();
    // Legs: swinging while running, tucked while airborne, trailing while sliding.
    context.strokeStyle = PALETTE.beak;
    context.lineWidth = 4;
    context.lineCap = 'round';
    if (!player.onGround) {
      context.beginPath();
      context.moveTo(-8, 2);
      context.lineTo(-14, 12);
      context.moveTo(8, 2);
      context.lineTo(14, 12);
      context.stroke();
    } else if (slide) {
      context.beginPath();
      context.moveTo(-10, 2);
      context.lineTo(-26, 8);
      context.moveTo(10, 2);
      context.lineTo(26, 8);
      context.stroke();
    } else {
      const swing = Math.sin(player.runPhase * 2) * 10;
      context.beginPath();
      context.moveTo(-8, 2);
      context.lineTo(-8 + swing, 12);
      context.moveTo(8, 2);
      context.lineTo(8 - swing, 12);
      context.stroke();
    }
    context.restore();
    void elapsed;
  }

  /** The farmer, chasing from behind: the closer the gap, the closer he looms. */
  function drawFarmer(state) {
    const gap = state.gap;
    const x = state.player.x - 170 - gap * 260;
    if (x < -140) return;
    const y = FIELD.groundY;
    const legSwing = Math.sin(state.player.runPhase * 2.4) * 12;
    context.fillStyle = PALETTE.farmerShirt;
    context.beginPath();
    context.ellipse(x, y - 52, 26, 34, 0.15, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = PALETTE.farmerSkin;
    context.beginPath();
    context.arc(x + 12, y - 92, 14, 0, Math.PI * 2);
    context.fill();
    // Straw hat.
    context.fillStyle = PALETTE.farmerHat;
    context.beginPath();
    context.ellipse(x + 12, y - 100, 26, 7, 0, 0, Math.PI * 2);
    context.fill();
    context.fillRect(x - 2, y - 116, 28, 18);
    // Pitchfork, held high.
    context.strokeStyle = '#8a6a45';
    context.lineWidth = 5;
    context.beginPath();
    context.moveTo(x - 22, y - 30);
    context.lineTo(x - 34, y - 110);
    context.stroke();
    context.strokeStyle = PALETTE.knife;
    context.lineWidth = 3;
    context.beginPath();
    context.moveTo(x - 40, y - 110);
    context.lineTo(x - 44, y - 126);
    context.moveTo(x - 34, y - 112);
    context.lineTo(x - 34, y - 128);
    context.moveTo(x - 28, y - 110);
    context.lineTo(x - 24, y - 126);
    context.stroke();
    // Running legs.
    context.strokeStyle = '#3a3f4a';
    context.lineWidth = 6;
    context.lineCap = 'round';
    context.beginPath();
    context.moveTo(x - 8, y - 24);
    context.lineTo(x - 8 + legSwing, y);
    context.moveTo(x + 8, y - 24);
    context.lineTo(x + 8 - legSwing, y);
    context.stroke();
    if (gap < 0.28) {
      text('!', x + 30, y - 128, 44, PALETTE.danger, 'center');
    }
  }

  function drawHay(item) {
    context.fillStyle = PALETTE.hay;
    context.beginPath();
    context.arc(item.x + item.width / 2, item.y + item.height / 2, item.height / 2, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = PALETTE.hayDark;
    context.lineWidth = 3;
    for (let index = -1; index <= 1; index += 1) {
      context.beginPath();
      context.arc(item.x + item.width / 2, item.y + item.height / 2, item.height / 2 - 7 + index * 6, 0.4, Math.PI - 0.4);
      context.stroke();
    }
  }

  function drawFenceObstacle(item) {
    context.fillStyle = PALETTE.fence;
    context.fillRect(item.x - 4, item.y, 10, item.height);
    context.fillRect(item.x + item.width - 6, item.y, 10, item.height);
    context.fillRect(item.x - 8, item.y + 8, item.width + 16, 8);
    context.fillRect(item.x - 8, item.y + 30, item.width + 16, 8);
  }

  function drawBranch(item, elapsed) {
    // A low branch the turkey must slide under, with a carving knife dangling from it.
    // A vine holds the branch up from the top of the field.
    context.strokeStyle = '#5d4a2e';
    context.lineWidth = 5;
    context.beginPath();
    context.moveTo(item.x + item.width - 16, item.y + 8);
    context.lineTo(item.x + item.width - 22, 0);
    context.stroke();
    context.fillStyle = '#5d4a2e';
    context.fillRect(item.x, item.y, item.width, 16);
    context.fillStyle = PALETTE.hillNear;
    for (let index = 0; index < 5; index += 1) {
      context.beginPath();
      context.ellipse(item.x + 12 + index * 26, item.y + 4, 14, 8, 0.5, 0, Math.PI * 2);
      context.fill();
    }
    const sway = Math.sin(elapsed * 2.4) * 4;
    const knifeX = item.x + item.width / 2 + sway;
    context.strokeStyle = PALETTE.knife;
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(knifeX, item.y + 16);
    context.lineTo(knifeX, item.y + 22);
    context.stroke();
    context.fillStyle = PALETTE.knife;
    context.beginPath();
    context.moveTo(knifeX - 7, item.y + 22);
    context.lineTo(knifeX + 7, item.y + 22);
    context.lineTo(knifeX, item.y + item.height);
    context.closePath();
    context.fill();
    context.fillStyle = PALETTE.knifeEdge;
    context.fillRect(knifeX - 1, item.y + 22, 2, item.height - 24);
  }

  function drawOven(item, elapsed) {
    context.fillStyle = PALETTE.oven;
    context.fillRect(item.x, item.y, item.width, item.height);
    context.fillStyle = PALETTE.ovenDoor;
    context.fillRect(item.x + 14, item.y + 14, item.width - 28, item.height - 28);
    // Fire glow, flickering with the world's own clock.
    const flicker = 0.7 + Math.sin(elapsed * 9 + item.x) * 0.3;
    context.fillStyle = PALETTE.fire[0];
    context.globalAlpha = 0.85 * flicker;
    context.beginPath();
    context.ellipse(item.x + item.width / 2, item.y + item.height - 8, 26, 12 + 6 * flicker, 0, 0, Math.PI * 2);
    context.fill();
    context.globalAlpha = 1;
    context.fillStyle = PALETTE.fire[2];
    context.beginPath();
    context.ellipse(item.x + item.width / 2, item.y + item.height - 6, 12, 6 + 4 * flicker, 0, 0, Math.PI * 2);
    context.fill();
    // Chimney with a wisp of smoke.
    context.fillStyle = PALETTE.oven;
    context.fillRect(item.x + item.width - 26, item.y - 22, 16, 22);
    context.fillStyle = 'rgba(232, 224, 208, 0.5)';
    context.beginPath();
    context.arc(item.x + item.width - 18, item.y - 30 - Math.sin(elapsed * 2) * 3, 6, 0, Math.PI * 2);
    context.fill();
  }

  function drawCorn(item, elapsed) {
    const bob = Math.sin(elapsed * 3 + item.x * 0.05) * 3;
    const cx = item.x + item.width / 2;
    const cy = item.y + item.height / 2 + bob;
    context.fillStyle = '#5d8a4a';
    context.beginPath();
    context.ellipse(cx - 10, cy + 8, 5, 12, -0.5, 0, Math.PI * 2);
    context.ellipse(cx + 10, cy + 8, 5, 12, 0.5, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = PALETTE.corn;
    context.beginPath();
    context.ellipse(cx, cy, 10, 14, 0, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = PALETTE.cornDark;
    for (let row = -1; row <= 1; row += 1) {
      for (let col = -1; col <= 1; col += 1) {
        context.fillRect(cx + col * 6 - 1, cy + row * 8 - 1, 2, 2);
      }
    }
  }

  function drawFeather(item, elapsed) {
    const bob = Math.sin(elapsed * 3 + item.x * 0.05) * 4;
    const cx = item.x + item.width / 2;
    const cy = item.y + item.height / 2 + bob;
    context.save();
    context.translate(cx, cy);
    context.rotate(Math.sin(elapsed * 2) * 0.3);
    context.fillStyle = PALETTE.feather;
    context.beginPath();
    context.ellipse(0, 0, 7, 14, 0, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = '#d9a92e';
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(0, -14);
    context.lineTo(0, 16);
    context.stroke();
    context.restore();
  }

  function drawParticles(state) {
    for (const particle of state.particles) {
      if (!particle.active) continue;
      context.globalAlpha = Math.max(0, particle.life / particle.maxLife) * 0.7;
      context.fillStyle = particle.color;
      context.beginPath();
      context.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
      context.fill();
    }
    context.globalAlpha = 1;
  }

  function drawHeart(x, y, size, filled) {
    context.fillStyle = filled ? PALETTE.heart : PALETTE.heartEmpty;
    context.beginPath();
    context.moveTo(x, y + size * 0.35);
    context.bezierCurveTo(x - size * 0.55, y - size * 0.25, x - size * 0.3, y - size * 0.6, x, y - size * 0.15);
    context.bezierCurveTo(x + size * 0.3, y - size * 0.6, x + size * 0.55, y - size * 0.25, x, y + size * 0.35);
    context.closePath();
    context.fill();
  }

  function drawHud(state) {
    context.textBaseline = 'top';
    text(scoreLabel(state.score), 24, 18, 30, PALETTE.text, 'left');
    const distanceText = `${Math.floor(state.distanceM)} m / ${GOAL_DISTANCE} m`;
    plainText(distanceLabel(distanceText), FIELD.width / 2, 20, 26, PALETTE.text, 'center');
    // Progress bar to the woods.
    const barWidth = 260;
    const barX = FIELD.width / 2 - barWidth / 2;
    context.fillStyle = 'rgba(0, 0, 0, 0.35)';
    context.fillRect(barX, 52, barWidth, 10);
    context.fillStyle = PALETTE.corn;
    context.fillRect(barX, 52, barWidth * Math.min(1, state.distanceM / GOAL_DISTANCE), 10);
    // Hearts, top right.
    for (let index = 0; index < HEARTS; index += 1) {
      drawHeart(FIELD.width - 30 - index * 36, 34, 26, index < state.hearts);
    }
    // The farmer's gap, bottom left: how close behind he is.
    context.textBaseline = 'alphabetic';
    plainText('FARMER', 24, FIELD.height - 52, 16, PALETTE.muted, 'left');
    context.fillStyle = 'rgba(0, 0, 0, 0.35)';
    context.fillRect(24, FIELD.height - 44, 180, 12);
    context.fillStyle = state.gap < 0.28 ? PALETTE.danger : PALETTE.corn;
    context.fillRect(24, FIELD.height - 44, 180 * state.gap, 12);
    plainText('WOODS', FIELD.width - 24, FIELD.height - 52, 16, PALETTE.muted, 'right');
  }

  function drawPanel(title, lines, prompt) {
    const height = PANEL.top + lines.length * PANEL.line + PANEL.bottom;
    const x = (FIELD.width - PANEL.width) / 2;
    const y = (FIELD.height - height) / 2;
    context.fillStyle = 'rgba(20, 24, 34, 0.82)';
    context.fillRect(x, y, PANEL.width, height);
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 2;
    context.strokeRect(x, y, PANEL.width, height);
    context.textBaseline = 'alphabetic';
    text(title, FIELD.width / 2, y + 78, 46, PALETTE.text, 'center');
    for (let index = 0; index < lines.length; index += 1) {
      plainText(lines[index], FIELD.width / 2, y + PANEL.top + index * PANEL.line, 21, PALETTE.muted, 'center');
    }
    text(prompt, FIELD.width / 2, y + height - 38, 23, PALETTE.corn, 'center');
  }

  const TITLE_LINES = [
    'Thanksgiving is coming — and you are the main course.',
    'Outrun the farmer, dodge the oven and the carving knife,',
    'and reach the woods 1,500 m away to escape.',
    'Jump: Space / ↑ / W or click.   Slide: ↓ / S.   Pause: P.',
    '',
  ];
  const PAUSED_LINES = ['The farmer will wait for you. The oven will not.'];
  const OVER_LINES = ['', ''];
  const ESCAPED_LINES = ['', '', ''];

  /** Paint one frame: the farm, then the HUD or a panel for the screen the game is on. */
  function draw(state, screen, best) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    const distance = state.distance;
    sky();
    context.fillStyle = PALETTE.sun;
    context.beginPath();
    context.arc(1060, 130, 52, 0, Math.PI * 2);
    context.fill();
    drawCloud(((300 - distance * 0.05) % 1600 + 1600) % 1600 - 160, 90, 1);
    drawCloud(((900 - distance * 0.08) % 1600 + 1600) % 1600 - 160, 170, 0.7);
    drawHills(distance);
    drawBarn(distance);
    drawGround(distance);
    drawFence(distance);
    drawFarmer(state);
    for (const item of state.obstacles) {
      if (!item.active) continue;
      if (item.kind === KIND_HAY) drawHay(item);
      else if (item.kind === KIND_FENCE) drawFenceObstacle(item);
      else if (item.kind === KIND_BRANCH) drawBranch(item, state.elapsed);
      else if (item.kind === KIND_OVEN) drawOven(item, state.elapsed);
    }
    for (const item of state.pickups) {
      if (!item.active) continue;
      if (item.kind === KIND_CORN) drawCorn(item, state.elapsed);
      else drawFeather(item, state.elapsed);
    }
    // Blink while invulnerable after a stumble.
    const player = state.player;
    if (player.invulnerable === 0 || Math.floor(player.invulnerable * 10) % 2 === 1) {
      drawTurkey(player, state.elapsed);
    }
    drawParticles(state);
    if (state.stumbleFlash > 0) {
      context.fillStyle = `rgba(255, 90, 78, ${state.stumbleFlash * 0.25})`;
      context.fillRect(0, 0, FIELD.width, FIELD.height);
    }
    if (screen === SCREEN_TITLE) {
      TITLE_LINES[4] = bestLabel(best);
      drawPanel('GOBBLE DASH', TITLE_LINES, 'Press Space or click to run');
      return;
    }
    drawHud(state);
    if (screen === SCREEN_PAUSED) {
      drawPanel('Paused', PAUSED_LINES, 'Press P to keep running');
    } else if (screen === SCREEN_OVER) {
      OVER_LINES[0] = finalLabel(state.score);
      OVER_LINES[1] = bestLabel(best);
      drawPanel('Caught for dinner!', OVER_LINES, 'Press Space or click to run again');
    } else if (screen === SCREEN_ESCAPED) {
      ESCAPED_LINES[0] = `You ran ${Math.floor(state.distanceM)} m — the woods at last!`;
      ESCAPED_LINES[1] = finalLabel(state.score);
      ESCAPED_LINES[2] = bestLabel(best);
      drawPanel('ESCAPED!', ESCAPED_LINES, 'Press Space or click to run again');
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw };
}
