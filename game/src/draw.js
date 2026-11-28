// Turkey Run — everything the player sees, drawn with canvas paths. No images, no
// fonts from the network: one coherent autumn palette, layered farm scenery, and a
// turkey and farmer drawn feather by feather so the scene reads at a glance.
import { ESCAPE_METRES, GROUND_Y, PALETTE, STAGES, TURKEY, VIEW } from './config.js';
import { stageFor } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

function hash(n) {
  const value = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return value - Math.floor(value);
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawHeart(ctx, x, y, size, filled) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 16, size / 16);
  ctx.beginPath();
  ctx.moveTo(0, 5);
  ctx.bezierCurveTo(-9, -3, -6, -11, 0, -5);
  ctx.bezierCurveTo(6, -11, 9, -3, 0, 5);
  ctx.closePath();
  ctx.fillStyle = filled ? '#e63946' : 'rgba(255,255,255,0.25)';
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = 'rgba(0,0,0,0.4)';
  ctx.stroke();
  ctx.restore();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  canvas.width = VIEW.width;
  canvas.height = VIEW.height;

  function drawSky(state) {
    const stage = stageFor(state.distance);
    const gradient = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
    gradient.addColorStop(0, stage.skyTop);
    gradient.addColorStop(0.55, stage.skyMid);
    gradient.addColorStop(1, stage.skyLow);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, VIEW.width, GROUND_Y + 4);

    // Low autumn sun with a soft halo.
    const sunX = 1020;
    const sunY = 150;
    const halo = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 150);
    halo.addColorStop(0, 'rgba(255, 209, 102, 0.85)');
    halo.addColorStop(1, 'rgba(255, 209, 102, 0)');
    ctx.fillStyle = halo;
    ctx.fillRect(sunX - 150, sunY - 150, 300, 300);
    ctx.fillStyle = stage.sun;
    ellipse(ctx, sunX, sunY, 52, 52);

    // Drifting clouds, placed by a hash of their slot so they never jump.
    ctx.fillStyle = 'rgba(255, 243, 214, 0.85)';
    for (let i = 0; i < 7; i += 1) {
      const slot = Math.floor(state.distance / 3.4) + i * 211;
      const cx = ((hash(slot) * 1600 - state.distance * 12) % 1600 + 1600) % 1600 - 160;
      const cy = 55 + hash(slot + 1) * 150;
      const scale = 0.7 + hash(slot + 2) * 0.8;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 62 * scale, 20 * scale, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 38 * scale, cy + 6 * scale, 44 * scale, 16 * scale, 0, 0, Math.PI * 2);
      ctx.ellipse(cx - 40 * scale, cy + 7 * scale, 40 * scale, 15 * scale, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // A few birds crossing the sky, placed by hash so they never jump.
    ctx.strokeStyle = 'rgba(40, 24, 16, 0.75)';
    ctx.lineWidth = 2.5;
    for (let i = 0; i < 4; i += 1) {
      const slot = Math.floor(state.distance / 3.4) + i * 311;
      const bx = ((hash(slot + 40) * 1500 - state.distance * 22) % 1500 + 1500) % 1500 - 110;
      const by = 90 + hash(slot + 41) * 160;
      const flap = Math.sin(state.time * 6 + i * 2) * 4;
      ctx.beginPath();
      ctx.moveTo(bx - 12, by);
      ctx.quadraticCurveTo(bx - 4, by - 6 - flap, bx, by);
      ctx.quadraticCurveTo(bx + 4, by - 6 - flap, bx + 12, by);
      ctx.stroke();
    }

    // Distant hills and the barn silhouette.
    ctx.fillStyle = '#4c5a3a';
    ctx.beginPath();
    ctx.moveTo(0, 520);
    ctx.quadraticCurveTo(320, 430, 640, 510);
    ctx.quadraticCurveTo(960, 470, 1280, 520);
    ctx.lineTo(1280, GROUND_Y);
    ctx.lineTo(0, GROUND_Y);
    ctx.closePath();
    ctx.fill();

    // The barn sits on the ground at the back of the field.
    const barnX = 1080 - ((state.distance * 8) % 1600);
    ctx.fillStyle = PALETTE.barn;
    ctx.fillRect(barnX, 494, 150, 110);
    ctx.fillStyle = PALETTE.barnRoof;
    ctx.beginPath();
    ctx.moveTo(barnX - 12, 498);
    ctx.lineTo(barnX + 75, 446);
    ctx.lineTo(barnX + 162, 498);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f7f7f7';
    ctx.fillRect(barnX + 58, 552, 34, 52);
    ctx.strokeStyle = '#7a2e2e';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(barnX + 58, 552);
    ctx.lineTo(barnX + 92, 604);
    ctx.moveTo(barnX + 92, 552);
    ctx.lineTo(barnX + 58, 604);
    ctx.stroke();
  }

  function drawGround(state) {
    // Dirt track with grassy edges.
    ctx.fillStyle = PALETTE.grass;
    ctx.fillRect(0, GROUND_Y, VIEW.width, 26);
    ctx.fillStyle = PALETTE.dirt;
    ctx.fillRect(0, GROUND_Y + 26, VIEW.width, VIEW.height - GROUND_Y - 26);
    ctx.fillStyle = PALETTE.dirtDark;
    for (let i = 0; i < 40; i += 1) {
      const slot = Math.floor(state.distance * 2) + i * 97;
      const x = ((hash(slot) * 1400 - state.distance * 34) % 1400 + 1400) % 1400 - 60;
      const y = GROUND_Y + 34 + hash(slot + 5) * 80;
      ellipse(ctx, x, y, 14 + hash(slot + 2) * 22, 3);
    }
    // Grass tufts along the top edge.
    ctx.strokeStyle = PALETTE.grassDark;
    ctx.lineWidth = 2;
    for (let i = 0; i < 60; i += 1) {
      const slot = Math.floor(state.distance * 3) + i * 53;
      const x = ((hash(slot) * 1400 - state.distance * 34) % 1400 + 1400) % 1400 - 60;
      const y = GROUND_Y + 2;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - 4, y - 9 - hash(slot + 3) * 6);
      ctx.moveTo(x + 3, y);
      ctx.lineTo(x + 6, y - 8 - hash(slot + 4) * 6);
      ctx.stroke();
    }

    // Fence posts scrolling past.
    ctx.fillStyle = PALETTE.fence;
    for (let i = 0; i < 12; i += 1) {
      const slot = Math.floor(state.distance / 2.4) + i;
      const x = ((slot * 118 - state.distance * 34) % 1500 + 1500) % 1500 - 110;
      ctx.fillRect(x, GROUND_Y - 62, 10, 62);
      ctx.beginPath();
      ctx.moveTo(x - 2, GROUND_Y - 62);
      ctx.lineTo(x + 5, GROUND_Y - 72);
      ctx.lineTo(x + 12, GROUND_Y - 62);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillRect(0, GROUND_Y - 46, VIEW.width, 7);
    ctx.fillRect(0, GROUND_Y - 24, VIEW.width, 7);

    // Pumpkins and hay bales scattered by the track.
    for (let i = 0; i < 6; i += 1) {
      const slot = Math.floor(state.distance / 3.4) + i * 173;
      const x = ((hash(slot) * 1500 - state.distance * 34) % 1500 + 1500) % 1500 - 100;
      if (hash(slot + 9) < 0.55) {
        ctx.fillStyle = '#e67e22';
        ellipse(ctx, x, GROUND_Y - 14, 20, 15);
        ctx.fillStyle = '#d35400';
        ctx.fillRect(x - 2, GROUND_Y - 32, 5, 8);
      } else {
        ctx.fillStyle = '#d9a441';
        ellipse(ctx, x, GROUND_Y - 12, 26, 13);
        ctx.strokeStyle = '#a9713f';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(x, GROUND_Y - 12, 26, 13, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  }

  function drawCorn(pickup, time) {
    const bob = Math.sin(time * 3 + pickup.phase) * 4;
    const x = pickup.x;
    const y = pickup.y + bob;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(0.5);
    ctx.fillStyle = '#f7e08a';
    ellipse(ctx, 0, 0, 9, 15);
    ctx.fillStyle = PALETTE.corn;
    ellipse(ctx, 0, -2, 7, 12);
    ctx.fillStyle = '#3f7a2e';
    ctx.beginPath();
    ctx.moveTo(-6, 10);
    ctx.quadraticCurveTo(-16, 2, -12, -8);
    ctx.quadraticCurveTo(-4, -2, -4, 10);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = 'rgba(255, 210, 63, 0.25)';
    ellipse(ctx, x, y, 20, 20);
  }

  function drawFeather(pickup, time) {
    const bob = Math.sin(time * 2.4 + pickup.phase) * 6;
    const x = pickup.x;
    const y = pickup.y + bob;
    const glow = ctx.createRadialGradient(x, y, 4, x, y, 34);
    glow.addColorStop(0, 'rgba(241, 196, 15, 0.55)');
    glow.addColorStop(1, 'rgba(241, 196, 15, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(x - 34, y - 34, 68, 68);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.sin(time * 2) * 0.25 - 0.4);
    ctx.fillStyle = PALETTE.featherGold;
    ctx.beginPath();
    ctx.ellipse(0, 0, 9, 24, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#d35400';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 22);
    ctx.lineTo(0, -22);
    ctx.stroke();
    ctx.restore();
  }

  function drawOven(obstacle, time) {
    const x = obstacle.x;
    const y = obstacle.y;
    const flicker = Math.sin(obstacle.flame + time * 2) * 2;
    // Hot glow behind the oven.
    const glow = ctx.createRadialGradient(x + 48, y + 50, 10, x + 48, y + 50, 110);
    glow.addColorStop(0, 'rgba(255, 123, 36, 0.5)');
    glow.addColorStop(1, 'rgba(255, 123, 36, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(x - 60, y - 60, 220, 230);
    // Body.
    ctx.fillStyle = PALETTE.ovenBody;
    roundRect(ctx, x, y, 96, 108, 8);
    ctx.fill();
    ctx.fillStyle = '#3d3d44';
    roundRect(ctx, x + 6, y + 6, 84, 96, 6);
    ctx.fill();
    // Glowing door with fire.
    ctx.fillStyle = '#ff9d00';
    roundRect(ctx, x + 16, y + 34, 64, 52, 6);
    ctx.fill();
    ctx.fillStyle = PALETTE.ovenGlow;
    ctx.beginPath();
    ctx.moveTo(x + 28, y + 80);
    ctx.quadraticCurveTo(x + 26, y + 58 + flicker, x + 40, y + 52);
    ctx.quadraticCurveTo(x + 44, y + 62, x + 48, y + 50 + flicker);
    ctx.quadraticCurveTo(x + 54, y + 62, x + 60, y + 54);
    ctx.quadraticCurveTo(x + 68, y + 62, x + 66, y + 80);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#5a5a63';
    ctx.fillRect(x + 16, y + 14, 64, 8);
    ctx.fillStyle = '#ffd23f';
    for (let i = 0; i < 3; i += 1) ctx.fillRect(x + 24 + i * 20, y + 16, 10, 4);
    // Chimney with smoke.
    ctx.fillStyle = '#232327';
    ctx.fillRect(x + 62, y - 22, 20, 24);
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ellipse(ctx, x + 74, y - 34 - ((time * 22) % 26), 8, 6);
    ellipse(ctx, x + 80, y - 52 - ((time * 22 + 13) % 26), 10, 7);
  }

  function drawHay(obstacle) {
    const x = obstacle.x;
    const y = obstacle.y;
    ctx.fillStyle = '#e0aa4e';
    ellipse(ctx, x + 39, y + 29, 42, 30);
    ctx.strokeStyle = '#a9713f';
    ctx.lineWidth = 3;
    for (let i = -1; i <= 1; i += 1) {
      ctx.beginPath();
      ctx.ellipse(x + 39, y + 29, 30 - Math.abs(i) * 8, 24 - Math.abs(i) * 6, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.strokeStyle = '#c98f3d';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + 8, y + 10);
    ctx.quadraticCurveTo(x + 39, y + 26, x + 70, y + 12);
    ctx.moveTo(x + 6, y + 44);
    ctx.quadraticCurveTo(x + 39, y + 30, x + 72, y + 46);
    ctx.stroke();
  }

  function drawMud(obstacle) {
    ctx.fillStyle = '#5a3a1e';
    ellipse(ctx, obstacle.x + 75, obstacle.y + 6, 78, 9);
    ctx.fillStyle = '#7a5230';
    ellipse(ctx, obstacle.x + 55, obstacle.y + 5, 30, 5);
    ellipse(ctx, obstacle.x + 100, obstacle.y + 7, 22, 4);
  }

  function drawKnife(knife) {
    ctx.save();
    ctx.translate(knife.x, knife.y);
    ctx.rotate(knife.stuck ? 0.12 : knife.angle);
    if (!knife.stuck) {
      // Falling shadow telegraphs the landing spot.
      ctx.restore();
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ellipse(ctx, knife.x, GROUND_Y + 2, 16, 4);
      ctx.save();
      ctx.translate(knife.x, knife.y);
      ctx.rotate(knife.angle);
    }
    // Blade.
    ctx.fillStyle = PALETTE.knifeBlade;
    ctx.beginPath();
    ctx.moveTo(-7, -34);
    ctx.lineTo(7, -34);
    ctx.lineTo(5, 6);
    ctx.lineTo(0, 16);
    ctx.lineTo(-5, 6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.fillRect(-4, -30, 2, 40);
    // Handle.
    ctx.fillStyle = PALETTE.knifeHandle;
    roundRect(ctx, -6, -52, 12, 20, 4);
    ctx.fill();
    ctx.fillStyle = '#6b4423';
    ctx.fillRect(-6, -44, 12, 3);
    ctx.restore();
  }

  function drawTurkey(turkey, time, scale = 1) {
    const x = turkey.x;
    const ground = turkey.y;
    const phase = turkey.runPhase;
    const airborne = !turkey.grounded;
    const blink = turkey.invulnerable > 0 && Math.floor(time * 14) % 2 === 0;
    ctx.save();
    ctx.translate(x, ground);
    ctx.scale(scale, scale);
    if (blink) ctx.globalAlpha = 0.45;
    const legSwing = airborne ? 0 : Math.sin(phase * 2) * 10;
    // Legs.
    ctx.strokeStyle = '#e07b39';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-6, -26);
    ctx.lineTo(-6 + legSwing, 0);
    ctx.moveTo(10, -26);
    ctx.lineTo(10 - legSwing, 0);
    ctx.stroke();
    // Tail fan: five feathers fanning behind.
    const fanColors = [PALETTE.featherRed, PALETTE.featherOrange, PALETTE.featherGold, PALETTE.featherOrange, PALETTE.featherRed];
    for (let i = 0; i < 5; i += 1) {
      const angle = -0.9 + i * 0.45 + (airborne ? -0.15 : Math.sin(phase * 2) * 0.03);
      ctx.save();
      ctx.translate(-18, -34);
      ctx.rotate(angle);
      ctx.fillStyle = fanColors[i];
      ctx.beginPath();
      ctx.ellipse(-16, 0, 20, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f7ead0';
      ellipse(ctx, -30, 0, 5, 4);
      ctx.restore();
    }
    // Body.
    ctx.fillStyle = PALETTE.turkeyBody;
    ellipse(ctx, 12, -36, 34, 26);
    ctx.fillStyle = PALETTE.turkeyLight;
    ellipse(ctx, 20, -28, 20, 14);
    // Wing.
    ctx.fillStyle = PALETTE.turkeyDark;
    ctx.beginPath();
    ctx.ellipse(8, -36, 20, 13, airborne ? -0.7 : -0.25 + Math.sin(phase * 2) * 0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = PALETTE.turkeyLight;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -30);
    ctx.quadraticCurveTo(12, -24, 24, -32);
    ctx.stroke();
    // Neck and head.
    ctx.fillStyle = PALETTE.turkeyBody;
    ctx.beginPath();
    ctx.ellipse(38, -52, 9, 16, 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#c98a5a';
    ellipse(ctx, 46, -68, 13, 12);
    // Beak, wattle, eye.
    ctx.fillStyle = '#f2a541';
    ctx.beginPath();
    ctx.moveTo(56, -70);
    ctx.lineTo(70, -65);
    ctx.lineTo(56, -61);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#d63031';
    ctx.beginPath();
    ctx.ellipse(50, -58, 4, 7, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1d1d1d';
    ellipse(ctx, 49, -71, 2.6, 2.6);
    ctx.fillStyle = '#fff';
    ellipse(ctx, 50, -72, 1, 1);
    // Red head cap.
    ctx.fillStyle = '#c0392b';
    ctx.beginPath();
    ctx.ellipse(46, -78, 8, 4, 0, Math.PI, 0);
    ctx.fill();
    ctx.restore();
  }

  function drawFarmer(state, time) {
    const turkey = state.turkey;
    const farmerX = turkey.x - state.farmerGap;
    if (farmerX < -130 || farmerX > VIEW.width + 40) return;
    const phase = state.farmerPhase;
    const legSwing = Math.sin(phase * 2) * 13;
    const bob = Math.abs(Math.sin(phase * 2)) * -4;
    const lunge = state.farmerLunge > 0;
    ctx.save();
    ctx.translate(farmerX, GROUND_Y + bob);
    // Legs in overalls.
    ctx.strokeStyle = PALETTE.farmerOveralls;
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-8, -52);
    ctx.lineTo(-8 + legSwing, 0);
    ctx.moveTo(10, -52);
    ctx.lineTo(10 - legSwing, 0);
    ctx.stroke();
    ctx.fillStyle = '#4a2c1a';
    ellipse(ctx, -8 + legSwing, -2, 10, 5);
    ellipse(ctx, 10 - legSwing, -2, 10, 5);
    // Body: plaid shirt and overalls.
    ctx.fillStyle = PALETTE.farmerShirt;
    roundRect(ctx, -22, -104, 52, 56, 10);
    ctx.fill();
    ctx.strokeStyle = '#c0392b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-22, -88);
    ctx.lineTo(30, -88);
    ctx.moveTo(-22, -70);
    ctx.lineTo(30, -70);
    ctx.moveTo(-4, -104);
    ctx.lineTo(-4, -48);
    ctx.moveTo(14, -104);
    ctx.lineTo(14, -48);
    ctx.stroke();
    ctx.fillStyle = PALETTE.farmerOveralls;
    ctx.fillRect(-20, -66, 48, 18);
    ctx.fillStyle = '#f1c40f';
    ctx.fillRect(-14, -64, 6, 6);
    ctx.fillRect(16, -64, 6, 6);
    // Arms: one pumping, one gripping the pitchfork.
    ctx.strokeStyle = PALETTE.farmerShirt;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(-18, -96);
    ctx.lineTo(-34, -72 + Math.sin(phase * 2) * 8);
    ctx.stroke();
    // Head with straw hat.
    ctx.fillStyle = PALETTE.farmerSkin;
    ellipse(ctx, 6, -122, 17, 16);
    ctx.fillStyle = '#8a5a33';
    ctx.beginPath();
    ctx.ellipse(6, -108, 16, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    // Straw hat.
    ctx.fillStyle = PALETTE.farmerHat;
    ctx.beginPath();
    ctx.ellipse(6, -134, 30, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(6, -140, 17, 9, 0, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#a9713f';
    ctx.fillRect(-11, -140, 34, 4);
    // Angry eyes and moustache.
    ctx.fillStyle = '#1d1d1d';
    ellipse(ctx, 2, -124, 2.4, 2.4);
    ellipse(ctx, 13, -124, 2.4, 2.4);
    ctx.strokeStyle = '#1d1d1d';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-2, -130);
    ctx.lineTo(6, -127);
    ctx.moveTo(17, -130);
    ctx.lineTo(10, -127);
    ctx.stroke();
    ctx.fillStyle = '#8a5a33';
    ctx.beginPath();
    ctx.ellipse(8, -112, 8, 3, 0, 0, Math.PI * 2);
    ctx.fill();
    if (lunge) {
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 15px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('COME BACK HERE!', farmerX + 10, GROUND_Y - 168);
    }
    // Pitchfork in the right hand.
    ctx.save();
    ctx.translate(38, -60);
    ctx.rotate(0.35 + Math.sin(phase * 2) * 0.06);
    ctx.strokeStyle = '#8a6d3b';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, 40);
    ctx.lineTo(0, -70);
    ctx.stroke();
    ctx.strokeStyle = '#c0c8d4';
    ctx.lineWidth = 3;
    for (const dx of [-8, 0, 8]) {
      ctx.beginPath();
      ctx.moveTo(dx, -70);
      ctx.lineTo(dx, -88);
      ctx.stroke();
    }
    ctx.restore();
    ctx.restore();
  }

  function drawGate(state) {
    const remaining = ESCAPE_METRES - state.distance;
    const gateX = state.turkey.x + remaining * 3.4 + 260;
    if (gateX > VIEW.width + 120 || remaining < 0) return;
    ctx.fillStyle = '#5c3a1e';
    ctx.fillRect(gateX - 8, GROUND_Y - 190, 16, 190);
    ctx.fillRect(gateX + 92, GROUND_Y - 190, 16, 190);
    ctx.fillStyle = '#f1c40f';
    ctx.fillRect(gateX - 8, GROUND_Y - 196, 116, 18);
    ctx.fillStyle = '#1d1d1d';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('ESCAPE!', gateX + 50, GROUND_Y - 182);
    // Checkered flag.
    for (let r = 0; r < 4; r += 1) {
      for (let c = 0; c < 6; c += 1) {
        ctx.fillStyle = (r + c) % 2 === 0 ? '#111' : '#fff';
        ctx.fillRect(gateX + 8 + c * 14, GROUND_Y - 178 + r * 14, 14, 14);
      }
    }
  }

  function drawParticles(state) {
    for (const particle of state.particles) {
      ctx.globalAlpha = Math.max(0, particle.life / particle.maxLife);
      ctx.fillStyle = particle.color;
      ellipse(ctx, particle.x, particle.y, particle.size, particle.size);
    }
    ctx.globalAlpha = 1;
  }

  function drawHud(state, best) {
    const score = Math.floor(state.score);
    const distance = Math.floor(state.distance);
    const stage = stageFor(state.distance);
    ctx.fillStyle = PALETTE.hudPanel;
    roundRect(ctx, 14, 12, 300, 64, 10);
    ctx.fill();
    ctx.fillStyle = PALETTE.cream;
    ctx.textAlign = 'left';
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText('SCORE', 28, 32);
    ctx.font = 'bold 28px sans-serif';
    ctx.fillText(String(score).padStart(6, '0'), 28, 62);

    // Progress bar to the escape gate.
    const barX = 330;
    const barW = 620;
    ctx.fillStyle = PALETTE.hudPanel;
    roundRect(ctx, barX, 12, barW, 64, 10);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    roundRect(ctx, barX + 16, 30, barW - 32, 14, 7);
    ctx.fill();
    const progress = Math.min(1, state.distance / ESCAPE_METRES);
    ctx.fillStyle = '#f1c40f';
    roundRect(ctx, barX + 16, 30, (barW - 32) * progress, 14, 7);
    ctx.fill();
    ctx.fillStyle = PALETTE.cream;
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${distance.toLocaleString('en-US')} m / ${ESCAPE_METRES.toLocaleString('en-US')} m  —  ${stage.name}`, barX + barW / 2, 62);
    // Gate marker at the bar's end.
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 16px sans-serif';
    ctx.fillText('🏁', barX + barW - 22, 30);

    ctx.fillStyle = PALETTE.hudPanel;
    roundRect(ctx, 966, 12, 300, 64, 10);
    ctx.fill();
    ctx.fillStyle = PALETTE.cream;
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('LIVES', 980, 32);
    for (let i = 0; i < 3; i += 1) drawHeart(ctx, 996 + i * 28, 50, 20, i < state.lives);
    ctx.textAlign = 'right';
    ctx.fillText('BEST', 1252, 32);
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText(String(Math.max(best, score)).padStart(6, '0'), 1252, 58);

    // Farmer proximity warning.
    if (state.farmerGap < 160 && !state.over) {
      const pulse = 0.55 + Math.sin(state.time * 8) * 0.3;
      ctx.strokeStyle = `rgba(230, 57, 70, ${pulse})`;
      ctx.lineWidth = 10;
      ctx.strokeRect(5, 5, VIEW.width - 10, VIEW.height - 10);
      ctx.fillStyle = `rgba(230, 57, 70, ${pulse})`;
      ctx.font = 'bold 22px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText("HE'S RIGHT BEHIND YOU!", VIEW.width / 2, 116);
    }

    // Toast message (pickup, hit) — hidden once the run is over.
    if (!state.over && state.messageTimer > 0 && state.message) {
      ctx.globalAlpha = Math.min(1, state.messageTimer);
      ctx.fillStyle = 'rgba(20, 12, 6, 0.75)';
      const w = ctx.measureText(state.message).width + 36;
      roundRect(ctx, VIEW.width / 2 - w / 2, 132, w, 40, 10);
      ctx.fill();
      ctx.fillStyle = '#ffd23f';
      ctx.font = 'bold 20px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(state.message, VIEW.width / 2, 159);
      ctx.globalAlpha = 1;
    }
  }

  function drawTitle(state, best) {
    ctx.fillStyle = 'rgba(24, 12, 4, 0.55)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    // Big scene: the turkey facing the farmer across the title.
    ctx.save();
    drawTurkey({ ...state.turkey, x: 430, y: GROUND_Y, runPhase: 1.2, grounded: true, invulnerable: 0 }, state.time, 1.7);
    ctx.restore();
    drawFarmer({ ...state, turkey: { ...state.turkey, x: 430 }, farmerGap: 215, farmerLunge: 0, farmerPhase: 1.2 }, state.time);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffdd55';
    ctx.font = 'bold 96px sans-serif';
    ctx.shadowColor = 'rgba(0,0,0,0.6)';
    ctx.shadowBlur = 18;
    ctx.fillText('TURKEY RUN', VIEW.width / 2, 168);
    ctx.shadowBlur = 0;
    ctx.fillStyle = PALETTE.cream;
    ctx.font = 'bold 30px sans-serif';
    ctx.fillText('Escape Thanksgiving Dinner!', VIEW.width / 2, 214);
    ctx.font = '20px sans-serif';
    ctx.fillStyle = '#ffd9a0';
    ctx.fillText('Outrun the farmer  •  Dodge the oven and the carving knife  •  Grab corn and golden feathers', VIEW.width / 2, 252);
    ctx.fillText('Three lives. One very hungry farmer. No second helpings.', VIEW.width / 2, 282);

    ctx.fillStyle = PALETTE.hudPanel;
    roundRect(ctx, VIEW.width / 2 - 330, 316, 660, 140, 12);
    ctx.fill();
    ctx.fillStyle = PALETTE.cream;
    ctx.font = 'bold 19px sans-serif';
    ctx.fillText('← → / A D  move      SPACE / ↑ / W  jump      P  pause      M  mute', VIEW.width / 2, 350);
    ctx.font = '18px sans-serif';
    ctx.fillStyle = '#ffd9a0';
    ctx.fillText('Mouse or touch: tap to jump, drag to steer.  Corn +100  •  Golden feather +250 and a dash', VIEW.width / 2, 384);
    ctx.fillText('Ovens burn, knives hurt, mud slows you down — and the farmer never stops.', VIEW.width / 2, 414);
    ctx.fillText('Reach the escape gate at 3,000 m. Three lives, one very hungry farmer.', VIEW.width / 2, 444);

    ctx.fillStyle = PALETTE.hudPanel;
    roundRect(ctx, VIEW.width / 2 - 300, 488, 600, 48, 12);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 30px sans-serif';
    ctx.fillText('PRESS SPACE OR CLICK TO RUN', VIEW.width / 2, 520);
    if (best > 0) {
      ctx.fillStyle = '#ffd23f';
      ctx.font = 'bold 22px sans-serif';
      ctx.fillText(`BEST SCORE  ${best.toLocaleString('en-US')}`, VIEW.width / 2, 530);
    }
    ctx.fillStyle = 'rgba(255,243,214,0.75)';
    ctx.font = '15px sans-serif';
    ctx.fillText('A complete original game — no files loaded from the network.', VIEW.width / 2, 690);
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(10, 8, 4, 0.6)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.cream;
    ctx.font = 'bold 64px sans-serif';
    ctx.fillText('PAUSED', VIEW.width / 2, 330);
    ctx.font = '22px sans-serif';
    ctx.fillText('Press P or Space to keep running.', VIEW.width / 2, 380);
  }

  function drawOver(state, best) {
    const escaped = state.escaped;
    ctx.fillStyle = escaped ? 'rgba(12, 40, 12, 0.62)' : 'rgba(40, 8, 8, 0.66)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = escaped ? '#7CFC9A' : '#ff6b6b';
    ctx.font = 'bold 92px sans-serif';
    ctx.shadowColor = 'rgba(0,0,0,0.6)';
    ctx.shadowBlur = 16;
    ctx.fillText(escaped ? 'ESCAPED!' : 'CAUGHT!', VIEW.width / 2, 210);
    ctx.shadowBlur = 0;
    ctx.fillStyle = PALETTE.cream;
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText(
      escaped ? 'You slipped past the farm and Thanksgiving lost its main course!' : 'The farmer got you — Thanksgiving dinner is served.',
      VIEW.width / 2, 262,
    );
    const score = Math.floor(state.score);
    ctx.fillStyle = PALETTE.hudPanel;
    roundRect(ctx, VIEW.width / 2 - 260, 300, 520, 150, 12);
    ctx.fill();
    ctx.font = 'bold 20px sans-serif';
    ctx.fillStyle = '#ffd9a0';
    ctx.fillText('FINAL SCORE', VIEW.width / 2, 334);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 44px sans-serif';
    ctx.fillText(score.toLocaleString('en-US'), VIEW.width / 2, 384);
    ctx.font = '20px sans-serif';
    ctx.fillStyle = PALETTE.cream;
    ctx.fillText(`Distance  ${Math.floor(state.distance).toLocaleString('en-US')} m    •    Best  ${Math.max(best, score).toLocaleString('en-US')}`, VIEW.width / 2, 422);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 28px sans-serif';
    ctx.fillText('PRESS R OR SPACE TO RUN AGAIN', VIEW.width / 2, 516);
    ctx.fillStyle = 'rgba(255,243,214,0.75)';
    ctx.font = '16px sans-serif';
    ctx.fillText('Tip: golden feathers dash you away from the farmer — jump the ovens, never the mud.', VIEW.width / 2, 560);
  }

  function draw(state, screen, best) {
    ctx.save();
    if (state.shake > 0) {
      const magnitude = state.shake * 22;
      ctx.translate((hash(Math.floor(state.time * 60)) - 0.5) * magnitude, (hash(Math.floor(state.time * 60) + 7) - 0.5) * magnitude);
    }
    drawSky(state);
    drawGround(state);
    drawGate(state);
    for (const pickup of state.pickups) {
      if (pickup.kind === 'corn') drawCorn(pickup, state.time);
      else drawFeather(pickup, state.time);
    }
    for (const obstacle of state.obstacles) {
      if (obstacle.kind === 'oven') drawOven(obstacle, state.time);
      else if (obstacle.kind === 'hay') drawHay(obstacle);
      else drawMud(obstacle);
    }
    for (const knife of state.knives) drawKnife(knife);
    if (screen !== SCREEN_TITLE) drawFarmer(state, state.time);
    if (screen !== SCREEN_TITLE) drawTurkey(state.turkey, state.time);
    drawParticles(state);
    ctx.restore();

    if (state.flash > 0) {
      ctx.fillStyle = `rgba(230, 57, 70, ${state.flash * 0.9})`;
      ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    }

    if (screen === SCREEN_TITLE) {
      drawTitle(state, best);
    } else {
      drawHud(state, best);
      if (screen === SCREEN_PAUSED) drawPaused();
      else if (screen === SCREEN_OVER) drawOver(state, best);
    }
  }

  return { draw };
}
