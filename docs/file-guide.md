# 文件说明总览

这个文档补充说明那些不能直接写注释的文件，例如 `package.json`、`tsconfig.json`、`package-lock.json`、`yarn.lock`。

## 根目录文件

- `.env.example`：环境变量示例，复制成 `.env` 后用于本地开发。真正的 `.env` 不应提交。
- `.gitignore`：告诉 Git 忽略依赖、构建产物、本地环境变量和日志。
- `README.md`：项目启动、接口调用、目录结构和 MongoDB 使用说明。
- `docker-compose.yml`：本地开发用 MongoDB 容器配置。
- `package.json`：项目元信息、依赖、启动脚本、构建脚本、数据库脚本。
- `package-lock.json`：npm 自动生成的依赖锁文件，保证不同机器安装到一致版本。
- `yarn.lock`：如果使用 Yarn 会读取它；当前项目主要使用 npm，保留它不影响运行。
- `tsconfig.json`：TypeScript 编译配置，规定源码目录、输出目录、严格类型检查和 ESM 模块规则。

## 数据库初始化

- `src/scripts/migrate.ts`：初始化 `users` 集合索引，包括邮箱唯一索引和创建时间排序索引。

## 应用入口

- `src/main.ts`：进程入口，负责启动 HTTP Server 和优雅退出。
- `src/app.ts`：Express 应用组装，负责中间件、健康检查、业务路由、404 和错误处理。

## 配置层

- `src/config/env.ts`：集中读取、校验、转换环境变量。
- `src/config/database.ts`：把数据库环境变量整理成 MongoClient 配置。
- `src/config/logger.ts`：创建结构化日志实例。

## 路由层

- `src/routes/index.ts`：API 路由总入口，把各业务模块挂到 `/api/v1` 下。

## 用户模块

- `src/modules/users/user.routes.ts`：用户接口路径和中间件顺序。
- `src/modules/users/user.controller.ts`：HTTP 适配层，负责从请求取参数并返回响应。
- `src/modules/users/user.service.ts`：业务规则层，负责用户不存在、邮箱重复等业务判断。
- `src/modules/users/user.repository.ts`：数据访问层，负责 MongoDB 查询和文档字段转换。
- `src/modules/users/user.schemas.ts`：请求参数校验规则。
- `src/modules/users/user.model.ts`：用户模块的 TypeScript 数据模型。

## 共享能力

- `src/shared/database/mongodb.ts`：MongoClient、集合获取、事务模板、健康检查、关闭连接。
- `src/shared/errors/app-error.ts`：业务错误基类。
- `src/shared/http/async-handler.ts`：统一捕获 async Controller 异常。
- `src/shared/http/response.ts`：统一成功/失败响应结构。
- `src/shared/middleware/auth.ts`：示例鉴权中间件。
- `src/shared/middleware/error-handler.ts`：全局错误处理。
- `src/shared/middleware/not-found-handler.ts`：404 处理。
- `src/shared/middleware/request-id.ts`：请求追踪 ID。
- `src/shared/middleware/validate-request.ts`：zod 参数校验中间件。

## 脚本

- `src/scripts/migrate.ts`：初始化 MongoDB 索引。
- `src/scripts/ping-db.ts`：测试 MongoDB 是否可连接。

## 类型声明

- `src/types/express.d.ts`：扩展 Express Request 类型，让 TypeScript 认识 `req.requestId`。
