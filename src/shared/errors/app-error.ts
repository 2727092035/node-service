/**
 * 业务错误基类。
 *
 * 后端错误大致分两类：
 * 1. 可预期错误：参数错误、未登录、资源不存在、业务冲突；
 * 2. 未预期错误：代码 bug、数据库异常、第三方服务异常。
 *
 * AppError 用来表达第一类错误，它可以安全地返回给前端。
 */
export class AppError extends Error {
  // HTTP 状态码，比如 400/401/404/409。
  public readonly statusCode: number;

  // 业务错误码，比如 USER_NOT_FOUND。
  public readonly code: string;

  // 可选错误详情，常用于参数校验错误。
  public readonly details?: unknown;

  constructor(message: string, options: { statusCode: number; code: string; details?: unknown }) {
    // 调用 Error 父类构造函数，让 AppError 拥有 message 和 stack。
    super(message);

    // 明确错误名称，方便日志或调试时识别。
    this.name = "AppError";

    // 保存调用方传入的 HTTP 状态码。
    this.statusCode = options.statusCode;

    // 保存调用方传入的业务错误码。
    this.code = options.code;

    // 保存可选详情。
    this.details = options.details;
  }
}
