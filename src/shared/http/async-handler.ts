/**
 * async 路由包装器。
 *
 * Express 4 不会自动捕获 async handler 中 throw 出来的异常。
 * 如果不用这个包装，每个 Controller 都要手写 try/catch，非常重复。
 * 包装后，异常会统一交给 error-handler.ts。
 */
import type { NextFunction, Request, RequestHandler, Response } from "express";

// Express 4 不会自动捕获 async 函数里的异常，所以用这个包装器统一转给 errorHandler。
export const asyncHandler =
  // handler 是真正的异步 Controller 函数。
  (handler: (req: Request, res: Response, next: NextFunction) => Promise<unknown>): RequestHandler =>
  // 返回一个符合 Express 要求的普通中间件函数。
  (req, res, next) => {
    // void 表示我们故意不等待这个 Promise。
    // 如果 Promise reject，就 catch 并调用 next(error)，交给全局错误处理。
    void handler(req, res, next).catch(next);
  };
