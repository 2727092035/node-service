/**
 * 用户 Controller。
 *
 * Controller 是 HTTP 适配层：
 * - 从 req.params / req.query / req.body 取数据；
 * - 调用 Service；
 * - 把 Service 返回值包装成统一响应。
 *
 * Controller 不直接访问数据库，也不写复杂业务规则。
 */
import type { Request, Response } from "express";

import { ok } from "../../shared/http/response.js";
import { userService, type UserService } from "./user.service.js";

export class UserController {
  // Controller 依赖 Service，不直接依赖 Repository。
  // 这能保持 HTTP 层和数据库层解耦。
  constructor(private readonly service: UserService) {}

  // 使用箭头函数是为了固定 this 指向。
  // 如果写成普通方法，传给 Express 时 this 可能丢失。
  listUsers = async (req: Request, res: Response) => {
    // validateRequest 已经处理了默认值和数字转换。
    // 这里再 Number 一次，是为了让 TypeScript 明确知道它是 number。
    const page = Number(req.query.page ?? 1);
    const pageSize = Number(req.query.pageSize ?? 20);

    // 调用业务层查询分页用户。
    const users = await this.service.listUsers({ page, pageSize });

    // Controller 负责把业务结果转换成 HTTP JSON 响应。
    res.json(ok(users));
  };

  getUser = async (req: Request, res: Response) => {
    // 从路径参数 /users/:id 中取 id。
    // String() 保证传给 Service 的一定是字符串。
    const user = await this.service.getUserById(String(req.params.id));

    // 返回统一响应结构。
    res.json(ok({ user }));
  };

  createUser = async (req: Request, res: Response) => {
    // req.body 已经被 validateRequest 用 createUserSchema 校验过。
    const user = await this.service.createUser(req.body);

    // 创建成功语义上应该返回 201 Created。
    res.status(201).json(ok({ user }));
  };
}

// 创建 Controller 单例，路由层直接绑定它的方法。
export const userController = new UserController(userService);
