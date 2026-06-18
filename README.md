# Enterprise Node Backend

这是一个给前端同学复习后端分层思路的 Node.js + TypeScript 示例项目。

每个源码文件都加了文件级说明。不能直接写注释的 JSON/lock 文件，统一看 [docs/file-guide.md](docs/file-guide.md)。
如果你想逐行复习源码，可以看 [docs/line-by-line-guide.md](docs/line-by-line-guide.md)。

## 启动

```bash
cp .env.example .env
npm install
docker compose up -d mongodb
npm run db:migrate
npm run dev
```

健康检查：

```bash
curl http://localhost:3000/health
curl http://localhost:3000/health/ready
```

创建用户：

```bash
curl -X POST http://localhost:3000/api/v1/users \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer dev-secret-token" \
  -d '{"email":"alice@example.com","name":"Alice"}'
```

分页查询用户：

```bash
curl "http://localhost:3000/api/v1/users?page=1&pageSize=20"
```

## MongoDB 说明

本项目使用官方 `mongodb` Driver，而不是在业务代码里到处创建连接。

```txt
src/config/database.ts          # 从环境变量读取数据库配置
src/shared/database/mongodb.ts  # MongoClient、集合获取、事务模板、ping、关闭连接
src/scripts/migrate.ts          # 初始化 MongoDB 索引
```

常用命令：

```bash
docker compose up -d mongodb    # 启动本地 MongoDB
npm run db:ping                 # 测试数据库连接
npm run db:migrate              # 初始化 users 集合索引
```

`users` 集合里有几个企业项目常见点：

- `_id`：应用层生成 UUID，避免把 MongoDB ObjectId 暴露给业务层。
- `email` 唯一索引：用数据库唯一索引兜底，防止并发请求插入重复邮箱。
- `createdAt / updatedAt`：保留审计时间。
- `createdAt` 倒序索引：支持用户列表按创建时间倒序分页。

## 目录说明

```txt
src/
  main.ts                 # 进程入口：启动 HTTP 服务、监听退出信号
  app.ts                  # Express 应用组装：中间件、路由、错误处理
  config/                 # 配置、日志、数据库配置
  routes/                 # API 路由聚合
  shared/                 # 跨模块复用能力：错误、响应、中间件、数据库连接
  modules/users/          # 用户业务模块：route/controller/service/repository
```

## 分层记忆

- `routes`：只负责声明 URL 和 HTTP method。
- `controller`：把 HTTP 请求转换成业务入参，把业务结果转换成响应。
- `service`：写业务规则，尽量不关心 Express。
- `repository`：负责数据读写。本项目这里调用 MongoDB Driver，Service 不直接碰数据库。
- `middleware`：处理横切能力，比如日志、鉴权、参数校验、错误处理。

## 当前接口

```txt
GET  /health
GET  /health/ready
GET  /api/v1/users?page=1&pageSize=20
GET  /api/v1/users/:id
POST /api/v1/users
```
