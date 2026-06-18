/**
 * 404 处理中间件。
 *
 * 所有业务路由都没有匹配到时，会进入这里。
 * 它要放在所有路由之后、errorHandler 之前。
 */
import type { Request, Response } from "express";

import { fail } from "../http/response.js";

export const notFoundHandler = (req: Request, res: Response) => {
  // 如果请求走到这里，说明前面的所有路由都没有匹配上。
  res.status(404).json(
    fail({
      // 统一 404 错误码。
      code: "NOT_FOUND",

      // 返回方法和路径，方便调用方知道哪个地址错了。
      message: `Route ${req.method} ${req.originalUrl} not found`
    })
  );
};
