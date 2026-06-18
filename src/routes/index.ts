/**
 * API 路由总入口。
 *
 * app.ts 只关心“挂载 /api/v1”，具体有哪些业务模块由这里统一聚合。
 * 当项目变大后，可以继续在这里挂载：
 * - /orders
 * - /products
 * - /auth
 * - /admin
 */
import { Router } from "express";

import { userRouter } from "../modules/users/user.routes.js";

// 创建 API 总路由。
export const apiRouter = Router();

// 所有业务模块路由在这里汇总，便于统一加版本号、权限策略、监控等。
// app.ts 已经把 apiRouter 挂到 /api/v1，所以这里的 /users 最终路径是 /api/v1/users。
apiRouter.use("/users", userRouter);
