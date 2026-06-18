/**
 * 数据库连接测试脚本。
 *
 * 本地开发或部署排查时，可以先运行：
 * npm run db:ping
 *
 * 如果这里失败，说明接口服务即使启动，也无法正常访问依赖的 MongoDB。
 */
import { logger } from "../config/logger.js";
import { closeDatabase, pingDatabase } from "../shared/database/mongodb.js";

// 执行 MongoDB ping。
pingDatabase()
  .then(async () => {
    // ping 成功说明连接串、网络、数据库服务都正常。
    logger.info("Database connection is ready");

    // 脚本结束前关闭连接。
    await closeDatabase();
  })
  .catch(async (error) => {
    // ping 失败时输出错误，常见原因：MongoDB 没启动、端口不对、鉴权失败。
    logger.error({ error }, "Database connection failed");

    // 失败也要关闭可能已经创建的连接。
    await closeDatabase();

    // 非 0 退出，方便命令行判断失败。
    process.exit(1);
  });
