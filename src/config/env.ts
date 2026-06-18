/**
 * 环境变量配置入口。
 *
 * 后端服务不要在代码里散落读取 process.env，否则很难知道服务启动依赖哪些配置。
 * 这里用 zod 在启动阶段统一校验和转换环境变量：
 * - 缺少关键配置时，服务直接启动失败；
 * - PORT / MONGODB_MAX_POOL_SIZE 这种字符串环境变量会被转换成 number；
 * - 默认值集中写在 schema 中，方便本地开发。
 */
import "dotenv/config";

import { z } from "zod";

// 用 schema 明确声明“这个服务需要哪些环境变量，以及它们是什么类型”。
// 这样配置错误会在启动时暴露，而不是等到请求进来后才报错。
const envSchema = z.object({
  // 运行环境：影响日志格式、日志级别、后续也可以影响跨域白名单等。
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),

  // process.env 里的值都是字符串；z.coerce.number() 会把 "3000" 转成 3000。
  PORT: z.coerce.number().int().positive().default(3000),

  // 应用名会进入日志，方便多服务共用日志平台时筛选。
  APP_NAME: z.string().min(1).default("enterprise-node-backend"),

  // 示例接口 token。真实项目会换成 JWT、Session 或网关鉴权。
  API_TOKEN: z.string().min(1).default("dev-secret-token"),

  // MongoDB 连接串。本地 .env 已改成无鉴权 127.0.0.1 连接。
  MONGODB_URI: z
    .string()
    .url()
    .default("mongodb://app_user:app_password@127.0.0.1:27017/enterprise_node_backend?authSource=admin"),

  // 业务数据库名称。MongoDB 一个实例里可以有多个 database。
  MONGODB_DATABASE: z.string().min(1).default("enterprise_node_backend"),

  // 连接池最小连接数，0 表示没有请求时不强制保留连接。
  MONGODB_MIN_POOL_SIZE: z.coerce.number().int().min(0).default(0),

  // 连接池最大连接数，限制服务对 MongoDB 的最大并发连接占用。
  MONGODB_MAX_POOL_SIZE: z.coerce.number().int().positive().default(10),

  // 连接 MongoDB 时选择可用 server 的超时时间，避免数据库挂了以后请求长时间卡住。
  MONGODB_SERVER_SELECTION_TIMEOUT_MS: z.coerce.number().int().positive().default(5000)
});

// 启动时集中校验环境变量，避免服务跑到一半才发现配置缺失。
const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  // flatten 后能看到每个字段具体错在哪里，比直接打印 Error 更适合排查配置问题。
  console.error("Invalid environment variables:", parsed.error.flatten().fieldErrors);

  // 配置不合法时直接退出，避免服务以错误状态继续提供接口。
  process.exit(1);
}

// 后续代码都使用 env，而不是直接使用 process.env。
// 这样能保证拿到的值已经完成校验和类型转换。
export const env = parsed.data;
