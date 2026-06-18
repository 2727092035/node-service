/**
 * Express 应用组装文件。
 *
 * 这个文件负责“请求进入服务后的公共流水线”：
 * 1. 安全中间件 helmet；
 * 2. 跨域 cors；
 * 3. requestId 注入；
 * 4. JSON body 解析；
 * 5. HTTP 请求日志；
 * 6. 健康检查；
 * 7. 业务路由；
 * 8. 404 和统一错误处理。
 *
 * 企业项目里通常会把公共中间件集中在这里，避免每个业务模块重复处理。
 */
import cors from "cors";
import express, { type Request } from "express";
import helmet from "helmet";
import { pinoHttp } from "pino-http";

import { logger } from "./config/logger.js";
import { apiRouter } from "./routes/index.js";
import { pingDatabase } from "./shared/database/mongodb.js";
import { asyncHandler } from "./shared/http/async-handler.js";
import { ok } from "./shared/http/response.js";
import { errorHandler } from "./shared/middleware/error-handler.js";
import { notFoundHandler } from "./shared/middleware/not-found-handler.js";
import { requestId } from "./shared/middleware/request-id.js";

export const createApp = () => {
  // 创建一个新的 Express 应用实例。
  // 所有中间件、路由、错误处理都会挂到这个 app 上。
  const app = express();

  // 安全响应头，能降低一部分常见 Web 攻击风险。
  app.use(helmet());

  // 允许跨域。真实项目建议按环境配置白名单，而不是直接放开所有来源。
  app.use(cors());

  // 给每个请求挂一个 requestId，方便把前端报错、网关日志、服务端日志串起来。
  app.use(requestId);

  // JSON body 解析。limit 能防止超大请求体拖垮服务。
  app.use(express.json({ limit: "1mb" }));

  // HTTP 请求日志。pino-http 会记录 method、url、statusCode、耗时等信息。
  app.use(
    pinoHttp({
      // 使用项目统一 logger，保证应用日志和请求日志格式一致。
      logger,
      // customProps 可以给每条请求日志追加自定义字段。
      customProps: (req: Request) => ({
        // 把 requestId 写进日志，方便按一次请求追踪完整链路。
        requestId: req.requestId
      })
    })
  );

  // liveness check：只说明 Node 进程还活着，不检查外部依赖。
  app.get("/health", (_req, res) => {
    // ok() 会把响应包装成统一格式：{ success: true, data: ... }。
    res.json(ok({ status: "ok" }));
  });

  // readiness check：不仅判断进程活着，还判断依赖的 MongoDB 是否可用。
  // Kubernetes / 负载均衡常用这种接口决定是否把流量打到当前实例。
  app.get(
    "/health/ready",
    // asyncHandler 负责捕获 async 函数里的异常，并交给 errorHandler。
    asyncHandler(async (_req, res) => {
      // 真正访问 MongoDB。如果数据库不可用，这里会 throw。
      await pingDatabase();

      // 数据库可用时，返回 ready。
      res.json(ok({ status: "ready", checks: { database: "ok" } }));
    })
  );

  // 所有业务 API 统一挂到 /api/v1，方便未来做 /api/v2 版本升级。
  app.use("/api/v1", apiRouter);

  // 404 和错误处理中间件要放在路由之后。
  app.use(notFoundHandler);

  // errorHandler 必须是最后一个中间件之一，用于兜底处理前面抛出的错误。
  app.use(errorHandler);

  // 把配置好的 app 返回给 main.ts 去启动 HTTP Server。
  return app;
};
