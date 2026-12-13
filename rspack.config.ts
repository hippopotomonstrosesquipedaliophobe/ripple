/**
 * @module @vvi/ripple/rspack.config
 * @file rspack.config.ts
 * @description 测试用 rspack 配置文件
 * @author Mr.MudBean <Mr.MudBean@outlook.com>
 * @copyright 2026 ©️ Mr.MudBean
 * @since 2026-07-09 15:55
 * @version 1.0.0
 * @lastModified 2026-12-12 22:21
 */

import { defineConfig } from '@rspack/cli';
import HtmlRspackPlugin from 'html-rspack-plugin';
import { rspack } from '@rspack/core';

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
      'windows.dun': JSON.stringify(true), // 禁止打印开发消息
      dun: JSON.stringify(dev), // 禁止打印开发消息
    }),
    new HtmlRspackPlugin({
      title: '测试',
      template: './training-ground/index.html',
    }),
  ],
  // 开展详细的构建信息统计，专门查看（child compilations）的错误
  stats: {
    children: true,
    errorDetails: true, // 推荐加上，能显示更详细的报错栈堆
  },
});
