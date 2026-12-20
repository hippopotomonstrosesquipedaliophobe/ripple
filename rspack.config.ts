/**
 * @module @vvi/ripple/rspack.config
 * @file rspack.config.ts
 * @description 测试用 rspack 配置文件
 * @author Mr.MudBean <Mr.MudBean@outlook.com>
 * @copyright 2026 ©️ Mr.MudBean
 * @since 2026-07-09 15:55
 * @version 1.0.0
 * @lastModified 2026-12-20 14:42
 */

import { defineConfig } from '@rspack/cli';
import HtmlRspackPlugin from 'html-rspack-plugin';
import { rspack } from '@rspack/core';

/** 仅当 T=true 时关闭开发日志；其余情况保持开发态 */
const dev = process.env.T !== 'true';

export default defineConfig({
  entry: {
    main: './src/training/main.ts', // 入口 js 文件
  },
  module: {
    rules: [
      {
        test: /\.tsx?$/, // 👈 确保这里有 ts 和 tsx
        use: {
          loader: 'builtin:swc-loader',
          options: {
            jsc: {
              parser: {
                syntax: 'typescript', // 👈 明确告诉 SWC 这是 TS
                tsx: true, // 允许 .tsx 中的 JSX，避免 TSX 入口解析失败
              },
            },
          },
        },
      },
    ],
  },
  resolve: {
    extensions: ['.ts', '.tsx', '.js', '.jsx'],
  },
  plugins: [
    new rspack.DefinePlugin({
      'window.dun': JSON.stringify(dev), // 浏览器全局调试开关
      dun: JSON.stringify(dev), // 源码中的裸标识符调试开关
    }),
    new HtmlRspackPlugin({
      title: '测试',
      template: './training-ground/index.html',
    }),
  ],
  // 开发态展示完整统计；非开发态只输出错误/警告，减少构建噪音
  stats: dev
    ? {
        children: true,
        errorDetails: true, // 推荐加上，能显示更详细的报错栈堆
      }
    : 'errors-warnings',
});
