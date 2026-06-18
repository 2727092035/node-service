/**
 * 全局错误处理中间件。
 *
 * 这是后端服务非常关键的一层：
 * - AppError：属于可预期业务错误，按指定 statusCode/code/message 返回；
 * - 其他 Error：属于未预期错误，服务端记录日志，前端只返回通用 500；
 * - 避免把数据库错误、堆栈、密钥等敏感信息暴露给前端。
 */
import type { ErrorRequestHandler } from "express";

import { logger } from "../../config/logger.js";
import { AppError } from "../errors/app-error.js";
import { fail } from "../http/response.js";

export const errorHandler: ErrorRequestHandler = (error, req, res, _next) => {
  // AppError 是我们主动抛出的业务错误，可以安全返回给前端。
  if (error instanceof AppError) {
    // 使用 AppError 自带的 statusCode，比如 400/401/404/409。
    res.status(error.statusCode).json(
      fail({
        // 稳定错误码，前端可以用它判断具体错误类型。
        code: error.code,

        // 可读错误文案。
        message: error.message,

        // 额外详情，比如 zod 参数校验结果。
        details: error.details
      })
    );
    return;
  }

  // 未预期错误不直接暴露细节给前端，但要在服务端日志里保留足够排查信息。
  logger.error({ error, requestId: req.requestId }, "Unhandled error");

  // 对未知错误统一返回 500，避免泄漏数据库连接串、堆栈等敏感信息。
  res.status(500).json(
    fail({
      code: "INTERNAL_SERVER_ERROR",
      message: "Internal server error"
    })
  );
};
