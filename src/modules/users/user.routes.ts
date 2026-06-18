/**
 * 用户模块路由。
 *
 * routes 只声明接口路径、中间件顺序和对应 Controller：
 * - validateRequest 放在 Controller 前，保证进入业务前参数已校验；
 * - requireApiToken 只加在创建接口上，演示接口级权限控制；
 * - asyncHandler 负责把异步异常交给全局错误处理。
 */
import { Router } from "express";

import { asyncHandler } from "../../shared/http/async-handler.js";
import { requireApiToken } from "../../shared/middleware/auth.js";
import { validateRequest } from "../../shared/middleware/validate-request.js";
import { userController } from "./user.controller.js";
import { createUserSchema, listUsersQuerySchema, userIdParamsSchema } from "./user.schemas.js";

// 创建用户模块自己的 Router。
// 最终会在 src/routes/index.ts 中被挂到 /api/v1/users。
export const userRouter = Router();

// GET /api/v1/users?page=1&pageSize=20
// 查询用户列表，支持分页。
userRouter.get(
  "/",
  // 先校验 query，确保 page/pageSize 是合法正整数。
  validateRequest({ query: listUsersQuerySchema }),

  // 再进入 Controller。asyncHandler 负责捕获异步异常。
  asyncHandler(userController.listUsers)
);

// GET /api/v1/users/:id
// 查询单个用户详情。
userRouter.get(
  "/:id",
  // 先校验路径参数 id 必须是 UUID。
  validateRequest({ params: userIdParamsSchema }),

  // 校验通过后进入详情 Controller。
  asyncHandler(userController.getUser)
);

// POST /api/v1/users
// 创建用户。
userRouter.post(
  "/",
  // 创建接口需要鉴权；没有 Bearer Token 会直接返回 401。
  requireApiToken,

  // 校验 body 中 email/name 是否合法。
  validateRequest({ body: createUserSchema }),

  // 调用 Controller 创建用户。
  asyncHandler(userController.createUser)
);
