/**
 * 统一 API 响应结构。
 *
 * 前端调用接口时，最怕每个接口返回格式都不一样。
 * 这里统一约定：
 * - 成功：{ success: true, data }
 * - 失败：{ success: false, error }
 *
 * 这样前端 request 封装可以稳定处理 loading、toast、错误码等逻辑。
 */
export type ApiResponse<T> = {
  // success=true 表示本次请求业务成功。
  success: true;

  // data 是真正返回给前端的数据。
  data: T;
};

export type ApiErrorResponse = {
  // success=false 表示本次请求失败。
  success: false;

  // error 里放稳定错误码、错误文案和可选详情。
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
};

// 统一响应结构能让前端封装 request/client 时更稳定。
export const ok = <T>(data: T): ApiResponse<T> => ({
  // 固定成功标识。
  success: true,

  // 把调用方传入的数据原样放进 data。
  data
});

export const fail = (error: ApiErrorResponse["error"]): ApiErrorResponse => ({
  // 固定失败标识。
  success: false,

  // 放入错误对象。
  error
});
