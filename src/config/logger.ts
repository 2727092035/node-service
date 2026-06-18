/**
 * 日志配置。
 *
 * 企业后端不要只用 console.log，因为线上排查需要结构化日志：
 * - 每条日志是 JSON 或稳定结构，方便日志平台检索；
 * - 日志里带 app name / requestId / error 等字段；
 * - 开发环境使用 pino-pretty，阅读体验更好；
 * - 生产环境输出原始结构化日志，交给日志采集系统处理。
 */
import pino from "pino";

import { env } from "./env.js";

// 创建全局 logger。项目里不要到处 new logger，统一出口更容易控制格式和级别。
export const logger = pino({
  // name 会出现在每条日志里，用来标识日志属于哪个服务。
  name: env.APP_NAME,

  // 生产环境减少 debug 噪音；开发环境保留更多排查信息。
  level: env.NODE_ENV === "production" ? "info" : "debug",

  // transport 只在开发环境启用，把 JSON 日志格式化成更适合人看的终端输出。
  transport:
    env.NODE_ENV === "development"
      ? {
          // pino-pretty 是开发期日志美化工具，不建议生产环境使用。
          target: "pino-pretty",
          options: {
            // 彩色输出，方便区分 info/error 等级。
            colorize: true,

            // 把时间戳翻译成本地可读时间。
            translateTime: "SYS:standard"
          }
        }
      : undefined
});
