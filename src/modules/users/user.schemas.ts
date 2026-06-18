/**
 * 用户模块请求校验规则。
 *
 * schemas 只负责描述“接口入参应该长什么样”：
 * - createUserSchema 校验 POST /users 的 body；
 * - listUsersQuerySchema 校验 GET /users 的 query；
 * - userIdParamsSchema 校验 /users/:id 的 params。
 *
 * 校验后的数据会进入 Controller，减少业务层防御性判断。
 */
import { z } from "zod";

// 创建用户接口的 body 校验。
export const createUserSchema = z.object({
  // email 必须是合法邮箱格式。
  email: z.string().email(),

  // name 会先 trim 去掉首尾空格，然后要求长度 1-50。
  name: z.string().trim().min(1).max(50)
});

// 用户列表接口的 query 校验。
export const listUsersQuerySchema = z.object({
  // query 参数来自 URL，默认是字符串；coerce 会把 "1" 转成 1。
  page: z.coerce.number().int().positive().default(1),

  // 限制 pageSize 最大 100，避免调用方一次性拉太多数据。
  pageSize: z.coerce.number().int().positive().max(100).default(20)
});

// 用户详情接口的 params 校验。
export const userIdParamsSchema = z.object({
  // 路径里的 id 必须是 UUID，和 Repository 创建用户时的 randomUUID 对应。
  id: z.string().uuid()
});
