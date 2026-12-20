/**
 * @module @vvi/ripple/training
 * @file main.ts
 * @description _
 * @author Mr.MudBean <Mr.MudBean@outlook.com>
 * @copyright 2026 ©️ Mr.MudBean
 * @since 2026-07-09 16:53
 * @version 1.0.0
 * @lastModified 2026-12-20 15:56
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
    overflow: auto;
  `;
  const child = document.createElement('div');
  child.style = `
     width: 100%;
     height: 200%;
  `;
  div.appendChild(child);
  div.appendChild(canvas);
  document.body.appendChild(div);
  const ripple = new Ripples(canvas, {
    raindropsTimeInterval: 1200,
    idleFluctuations: false,
  });
  console.log(ripple);
}

main();
