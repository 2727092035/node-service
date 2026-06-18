/**
 * Express 类型扩展。
 *
 * request-id 中间件会给 req 挂载 requestId 字段。
 * TypeScript 默认不知道这个字段存在，所以需要在这里扩展 Express.Request。
 *
 * d.ts 文件只负责类型声明，不会生成运行时代码。
 */
declare global {
  // 扩展 Express 命名空间。
  namespace Express {
    // 给 Express.Request 接口追加字段。
    interface Request {
      // request-id 中间件会写入这个字段。
      requestId: string;
    }
  }
}

// 让这个 d.ts 文件成为模块文件，避免全局声明被 TypeScript 当成脚本处理。
export {};
