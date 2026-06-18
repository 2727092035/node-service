/**
 * 请求参数校验中间件。
 *
 * Controller 不应该自己到处判断 req.body.email 是否存在。
 * 这里用 zod schema 统一校验 body/query/params：
 * - 校验通过：把解析后的值写回 req；
 * - 校验失败：抛出 VALIDATION_ERROR；
 * - 错误格式由 error-handler 统一返回。
 */
import type { NextFunction, Request, Response } from "express";
import type { AnyZodObject, ZodError } from "zod";

import { AppError } from "../errors/app-error.js";

// 一个接口可能需要校验 body/query/params 中的一种或多种。
type RequestSchemas = {
  body?: AnyZodObject;
  query?: AnyZodObject;
  params?: AnyZodObject;
};

export const validateRequest =
  // 第一次调用传入 schema 配置，例如 validateRequest({ body: createUserSchema })。
  (schemas: RequestSchemas) => (req: Request, _res: Response, next: NextFunction) => {
    try {
      // 如果传了 body schema，就校验 req.body，并把解析后的结果写回 req.body。
      if (schemas.body) req.body = schemas.body.parse(req.body);

      // 如果传了 query schema，就校验 req.query。
      // zod 的 coerce/default 会在这里生效。
      if (schemas.query) req.query = schemas.query.parse(req.query);

      // 如果传了 params schema，就校验 req.params。
      if (schemas.params) req.params = schemas.params.parse(req.params);

      // 全部校验通过后，进入下一个中间件或 Controller。
      next();
    } catch (error) {
      // 这里预期捕获的是 ZodError。
      const zodError = error as ZodError;

      // 把 zod 错误转换成统一业务错误，交给 errorHandler 返回 400。
      throw new AppError("Request validation failed", {
        statusCode: 400,
        code: "VALIDATION_ERROR",
        details: zodError.flatten()
      });
    }
  };
