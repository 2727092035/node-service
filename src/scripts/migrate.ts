/**
 * MongoDB 初始化脚本。
 *
 * MongoDB 不需要像关系型数据库那样提前 CREATE TABLE，但企业项目仍然需要初始化数据库结构：
 * 1. 创建必要索引；
 * 2. 保证唯一约束，例如 email 唯一；
 * 3. 给常用查询排序字段建立索引，例如 createdAt。
 *
 * 为了保留“数据库初始化”这个学习概念，脚本名仍叫 db:migrate。
 */
import { logger } from "../config/logger.js";
import { closeDatabase, getCollection } from "../shared/database/mongodb.js";

// 初始化索引时只需要知道文档字段结构，不需要完整 User 类型。
type UserDocument = {
  _id: string;
  email: string;
  name: string;
  createdAt: Date;
  updatedAt: Date;
};

// run 是脚本主流程。
const run = async () => {
  // 获取 users 集合。如果集合还不存在，MongoDB 会在首次写入或建索引时创建它。
  const users = await getCollection<UserDocument>("users");

  // 唯一索引是并发安全的最终防线，能防止两个请求同时创建同一个 email。
  await users.createIndex({ email: 1 }, { unique: true, name: "uk_users_email" });

  // 列表接口按 createdAt 倒序查询，所以给 createdAt 建索引。
  await users.createIndex({ createdAt: -1 }, { name: "idx_users_created_at_desc" });
};

// 执行主流程。
run()
  .then(async () => {
    // 初始化成功后关闭 MongoDB 连接。
    await closeDatabase();

    // 打印成功日志。
    logger.info("MongoDB indexes are ready");
  })
  .catch(async (error) => {
    // 初始化失败时记录具体错误。
    logger.error({ error }, "MongoDB initialization failed");

    // 即使失败也要关闭连接。
    await closeDatabase();

    // 用非 0 状态码退出，方便 CI/CD 或脚本调用方判断失败。
    process.exit(1);
  });
