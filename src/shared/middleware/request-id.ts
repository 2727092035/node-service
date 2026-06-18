/**
 * 请求追踪 ID 中间件。
 *
 * 每个请求都会得到一个 requestId：
 * - 如果网关或前端已经传了 x-request-id，就沿用它；
 * - 否则服务端生成一个 UUID。
 *
 * requestId 会写回响应头，也会进入日志，方便排查一次请求的完整链路。
 */
import { randomUUID } from "node:crypto";

import type { NextFunction, Request, Response } from "express";

export const requestId = (req: Request, res: Response, next: NextFunction) => {
  // 优先使用调用方传来的 x-request-id，便于跨服务链路追踪。
  // 如果没有传，就由当前服务生成一个新的 UUID。
  const id = req.header("x-request-id") || randomUUID();

  // 写到 req 上，后续中间件和 Controller 都可以读取。
  req.requestId = id;

  // 写到响应头里，前端或网关可以拿到这次请求的追踪 ID。
  res.setHeader("x-request-id", id);

  // 继续执行下一个中间件。
  next();
};
