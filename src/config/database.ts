/**
 * 数据库配置聚合。
 *
 * env.ts 负责“读取并校验环境变量”，这个文件负责把数据库相关配置整理成
 * MongoClient 能直接使用的结构。
 *
 * 单独拆出来的好处是：
 * - 数据库连接层不用关心环境变量细节；
 * - 将来如果要支持读写分离、多数据库，可以从这里扩展。
 */
import { env } from "./env.js";

// 把 env 中和数据库有关的字段整理成一个更贴近 MongoClient 的配置对象。
// 这样 mongodb.ts 不需要知道环境变量叫什么。
export const databaseConfig = {
  // MongoDB 连接地址，例如 mongodb://127.0.0.1:27017/dbname。
  uri: env.MONGODB_URI,

  // 当前服务使用的业务数据库名。
  databaseName: env.MONGODB_DATABASE,

  // MongoDB Driver 连接池参数。
  minPoolSize: env.MONGODB_MIN_POOL_SIZE,
  maxPoolSize: env.MONGODB_MAX_POOL_SIZE,

  // 连接不可用时最多等待多久。
  serverSelectionTimeoutMS: env.MONGODB_SERVER_SELECTION_TIMEOUT_MS
};
