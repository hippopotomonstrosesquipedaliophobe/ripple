/**
 * @module @vvi/ripple/training
 * @file main.ts
 * @description _
 * @author Mr.MudBean <Mr.MudBean@outlook.com>
 * @copyright 2026 ©️ Mr.MudBean
 * @since 2026-07-09 16:53
 * @version 1.0.0
 * @lastModified 2026-12-07 18:28
 */

import { Ripples } from '../class-ripple';

/**
 *
 */
function main() {
  const canvas = document.createElement('canvas');
  const div = document.createElement('div');
  div.style = `
    width: 100vw;
    height: 100vh;
  `;
  div.appendChild(canvas);
  document.body.appendChild(div);
  const ripple = new Ripples(canvas);
  console.log(ripple);
}
let time = performance.now();
let frameCount = 0;

/**
 *
 */
function run() {
  const now = performance.now();
  const delta = now - time;
  frameCount++;

  if (delta > 8) {
    console.log({
      delta: delta.toFixed(2) + 'ms',
      frameCount,
      now: now.toFixed(2),
      // 看看是不是跳了不止一帧
      skippedFrames: Math.round(delta / 6.94) - 1,
    });
  }

  time = now;
  requestAnimationFrame(run);
}

main();
