/**
 * 应用进程入口。
 *
 * 这个文件负责“进程级”的事情：
 * 1. 创建 HTTP Server 并监听端口；
 * 2. 处理 SIGTERM / SIGINT 等退出信号；
 * 3. 在退出前关闭 HTTP Server 和数据库连接池。
 *
 * 注意：这里不写具体业务逻辑。业务逻辑应该放在 module 的 service/repository 中。
 */
import { createServer } from "node:http";

import { createApp } from "./app.js";
import { env } from "./config/env.js";
import { logger } from "./config/logger.js";
import { closeDatabase } from "./shared/database/mongodb.js";

// 创建已经注册好中间件和路由的 Express 应用。
const app = createApp();

// 把 Express 应用交给 Node 原生 HTTP Server。
// 这样后续如果要接 WebSocket、优雅关闭、底层 timeout，都可以从 server 层处理。
const server = createServer(app);

// 从环境变量读取端口并启动监听。
// listen 的回调只会在端口绑定成功后执行。
server.listen(env.PORT, () => {
  // 结构化日志：第一个参数是对象字段，第二个参数是日志消息。
  logger.info({ port: env.PORT, app: env.APP_NAME }, "HTTP server started");
});

// 企业项目要优雅退出：收到部署平台的停止信号后，先停止接新请求，再释放资源。
const shutdown = (signal: NodeJS.Signals) => {
  // 记录收到的是 SIGTERM 还是 SIGINT，方便判断服务是被平台停掉还是本地 Ctrl+C。
  logger.info({ signal }, "Shutting down server");

  // server.close 会停止接收新连接，并等待已有连接处理完。
  server.close(async (error) => {
    // 如果 HTTP Server 关闭失败，说明进程状态已经不可靠，直接异常退出。
    if (error) {
      logger.error({ error }, "Server shutdown failed");
      process.exit(1);
    }

    // 关闭 MongoDB 连接池，避免进程退出前还有连接悬挂。
    await closeDatabase();

    // 资源释放完成，正常退出。
    logger.info("Server stopped");
    process.exit(0);
  });
};

// 部署平台常用 SIGTERM 通知进程退出。
process.on("SIGTERM", shutdown);

// 本地终端 Ctrl+C 会触发 SIGINT。
process.on("SIGINT", shutdown);
