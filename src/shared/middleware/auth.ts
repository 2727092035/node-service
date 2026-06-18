/**
 * 简化版鉴权中间件。
 *
 * 这里用 Bearer Token 演示鉴权流程：
 * - 从 Authorization 请求头读取 token；
 * - 和环境变量 API_TOKEN 比较；
 * - 不通过则抛 AppError，由统一错误处理返回 401。
 *
 * 真实企业项目通常会替换为 JWT、Session、OAuth2 或网关透传用户身份。
 */
import type { NextFunction, Request, Response } from "express";

import { env } from "../../config/env.js";
import { AppError } from "../errors/app-error.js";

// 简化版 Bearer Token 鉴权。真实项目一般会校验 JWT、Session 或网关传入的用户身份。
export const requireApiToken = (req: Request, _res: Response, next: NextFunction) => {
  // 从请求头里读取 Authorization。
  // 期望格式是：Authorization: Bearer dev-secret-token
  const authorization = req.header("authorization");

  // 如果 Authorization 以 Bearer 开头，就截取后面的 token；否则 token 为 undefined。
  const token = authorization?.startsWith("Bearer ") ? authorization.slice("Bearer ".length) : undefined;

  // 没传 token 或 token 不匹配环境变量，都视为未授权。
  if (!token || token !== env.API_TOKEN) {
    throw new AppError("Missing or invalid API token", {
      statusCode: 401,
      code: "UNAUTHORIZED"
    });
  }

  // 鉴权通过，继续执行下一个中间件或 Controller。
  next();
};
