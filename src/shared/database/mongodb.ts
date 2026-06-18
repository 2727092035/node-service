/**
 * MongoDB 基础设施封装。
 *
 * 这个文件是项目访问 MongoDB 的唯一公共入口：
 * - mongoClient：全局 MongoClient，避免每次请求都新建连接；
 * - getDatabase：获取当前业务数据库；
 * - getCollection：按名称获取集合；
 * - withTransaction：统一事务模板；
 * - pingDatabase：健康检查使用；
 * - closeDatabase：服务退出时关闭连接；
 * - isMongoDuplicateKeyError：把唯一索引冲突转换为业务错误时使用。
 *
 * MongoDB Driver 内部会维护连接池，所以应用层只需要复用同一个 MongoClient。
 */
import { MongoClient, MongoServerError, type Collection, type Document } from "mongodb";

import { databaseConfig } from "../../config/database.js";

// 创建 MongoClient。
// MongoClient 本身不是“一个连接”，而是一个带连接池的客户端对象。
export const mongoClient = new MongoClient(databaseConfig.uri, {
  // 最多同时维持多少条 MongoDB 连接。
  maxPoolSize: databaseConfig.maxPoolSize,

  // 最少维持多少条 MongoDB 连接。
  minPoolSize: databaseConfig.minPoolSize,

  // MongoDB 不可用时，等待多久后报错。
  serverSelectionTimeoutMS: databaseConfig.serverSelectionTimeoutMS
});

// 保存连接过程的 Promise。
// 这样多个请求同时第一次访问数据库时，不会同时发起多次 connect。
let connectPromise: Promise<MongoClient> | null = null;

// connectMongo 使用懒连接：第一次访问数据库时才真正建立连接。
// 多个请求同时进来时复用同一个 Promise，避免并发重复连接。
export const connectMongo = async () => {
  // 如果还没有连接过，就开始连接。
  if (!connectPromise) {
    connectPromise = mongoClient.connect();
  }

  // 如果已经连接过，直接复用之前的 Promise。
  return connectPromise;
};

export const getDatabase = async () => {
  // 先确保 MongoClient 已经连上。
  const client = await connectMongo();

  // 根据配置的 databaseName 获取数据库对象。
  // 注意：MongoDB 的 db() 不会立刻创建数据库，真正写入数据后才会出现。
  return client.db(databaseConfig.databaseName);
};

export const getCollection = async <T extends Document>(collectionName: string): Promise<Collection<T>> => {
  // 先拿到 database。
  const database = await getDatabase();

  // 再从 database 拿到指定 collection，并带上 TypeScript 文档类型。
  return database.collection<T>(collectionName);
};

// MongoDB 事务需要副本集或分片集群支持。单机开发环境如果没有启用 replica set，
// 可以先不用事务；这里保留模板，方便你理解企业项目里的事务边界。
export const withTransaction = async <T>(handler: () => Promise<T>) => {
  // 事务必须基于同一个 MongoClient 的 session。
  const client = await connectMongo();

  // session 表示一次 MongoDB 会话，事务依赖它。
  const session = client.startSession();

  try {
    // 用外层变量接住事务内部函数的返回值。
    let result: T | undefined;

    // withTransaction 会自动处理 commit / abort。
    await session.withTransaction(async () => {
      // 执行调用方传进来的业务逻辑。
      result = await handler();
    });

    // TypeScript 不知道 withTransaction 内一定赋值，所以这里断言为 T。
    return result as T;
  } finally {
    // 无论成功失败，都要关闭 session。
    await session.endSession();
  }
};

export const pingDatabase = async () => {
  // 获取数据库对象，过程中会触发懒连接。
  const database = await getDatabase();

  // MongoDB 官方推荐用 ping 命令测试连接是否可用。
  await database.command({ ping: 1 });
};

export const closeDatabase = async () => {
  // 如果服务运行期间从未连接过 MongoDB，就没有需要关闭的连接。
  if (!connectPromise) {
    return;
  }

  // 关闭 MongoClient 内部维护的连接池。
  await mongoClient.close();

  // 清空连接 Promise，方便测试或重启时重新连接。
  connectPromise = null;
};

export const isMongoDuplicateKeyError = (error: unknown) => {
  // MongoDB 唯一索引冲突的错误码是 11000。
  // Service 层用这个函数把底层数据库错误翻译成业务错误。
  return error instanceof MongoServerError && error.code === 11000;
};
