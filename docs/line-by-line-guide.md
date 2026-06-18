# 源码逐行讲解

这份文档按源码文件解释每一行或连续几行在做什么。阅读方式建议：

1. 先打开对应源码文件。
2. 对照本文件的行号说明看。
3. 按请求链路阅读：`main.ts -> app.ts -> routes -> controller -> service -> repository -> database`。

## src/main.ts

| 行号 | 说明 |
| --- | --- |
| 1-10 | 文件头注释，说明这是进程入口，只负责启动服务和优雅退出，不写业务逻辑。 |
| 11 | 从 Node 内置 `http` 模块引入 `createServer`，用于把 Express app 包成 HTTP Server。 |
| 13 | 引入 `createApp`，它会创建并配置 Express 应用。 |
| 14 | 引入环境变量配置，比如端口号。 |
| 15 | 引入日志实例。 |
| 16 | 引入关闭 MongoDB 连接的方法，用于服务退出时释放资源。 |
| 18 | 创建 Express app。 |
| 19 | 基于 Express app 创建 HTTP Server。 |
| 21 | 启动 HTTP Server，并监听配置里的端口。 |
| 22 | 服务启动成功后打印结构化日志。 |
| 25 | 注释说明下面是优雅退出逻辑。 |
| 26 | 定义 `shutdown` 函数，参数是收到的系统信号。 |
| 27 | 记录正在关闭服务的日志。 |
| 29 | 调用 `server.close`，停止接受新请求，等待已有请求结束。 |
| 30-33 | 如果关闭 HTTP Server 失败，记录错误并用非 0 状态码退出。 |
| 35 | 关闭 MongoDB 连接。 |
| 36 | 打印服务已停止日志。 |
| 37 | 正常退出进程。 |
| 41 | 监听 `SIGTERM`，常见于部署平台停止进程。 |
| 42 | 监听 `SIGINT`，常见于本地按 `Ctrl+C`。 |

## src/app.ts

| 行号 | 说明 |
| --- | --- |
| 1-15 | 文件头注释，说明这个文件负责 Express 公共中间件、健康检查、路由和错误处理。 |
| 16 | 引入 CORS 中间件。 |
| 17 | 引入 Express 和 `Request` 类型。 |
| 18 | 引入 Helmet，用于设置安全响应头。 |
| 19 | 引入 pino HTTP 日志中间件。 |
| 21 | 引入项目日志实例。 |
| 22 | 引入 API 路由总入口。 |
| 23 | 引入 MongoDB ping 方法，用于 ready 健康检查。 |
| 24 | 引入 async 包装器，让异步错误进入全局错误处理。 |
| 25 | 引入统一成功响应包装函数。 |
| 26 | 引入全局错误处理中间件。 |
| 27 | 引入 404 中间件。 |
| 28 | 引入 requestId 中间件。 |
| 30 | 导出 `createApp` 工厂函数。 |
| 31 | 创建 Express 应用实例。 |
| 33-34 | 注册 Helmet，自动添加常见安全响应头。 |
| 36-37 | 注册 CORS，允许跨域请求。 |
| 39-40 | 注册 requestId，给每个请求生成追踪 ID。 |
| 42-43 | 注册 JSON body 解析，并限制请求体最大 1MB。 |
| 45-53 | 注册 HTTP 请求日志，并把 requestId 放进日志字段。 |
| 55 | 定义 `/health` 存活检查接口。 |
| 56 | 返回统一成功结构 `{ success: true, data: ... }`。 |
| 59-60 | 注释说明 `/health/ready` 用来检查依赖是否可用。 |
| 61-67 | 定义 `/health/ready`，先 ping MongoDB，再返回 ready。 |
| 69 | 把所有业务 API 挂到 `/api/v1` 前缀下。 |
| 71 | 注释说明 404 和错误处理必须放在路由之后。 |
| 72 | 注册 404 处理。 |
| 73 | 注册全局错误处理。 |
| 75 | 返回配置好的 Express app。 |

## src/config/env.ts

| 行号 | 说明 |
| --- | --- |
| 1-9 | 文件头注释，说明环境变量集中校验的原因。 |
| 10 | 加载 `.env` 文件，把里面的配置注入 `process.env`。 |
| 12 | 引入 zod，用于声明和校验环境变量结构。 |
| 14 | 创建环境变量 schema。 |
| 15 | 校验 `NODE_ENV` 只能是开发、测试、生产，默认开发。 |
| 16 | 把 `PORT` 转成正整数，默认 3000。 |
| 17 | 校验应用名，默认 `enterprise-node-backend`。 |
| 18 | 校验接口 token，默认本地开发 token。 |
| 19-22 | 校验 MongoDB 连接串，必须是 URL，并给出默认值。 |
| 23 | 校验 MongoDB 数据库名。 |
| 24 | 校验 MongoDB 最小连接池大小。 |
| 25 | 校验 MongoDB 最大连接池大小。 |
| 26 | 校验 MongoDB 选择服务器的超时时间。 |
| 27 | 结束 schema 定义。 |
| 29 | 注释说明启动时校验配置的价值。 |
| 30 | 用 schema 校验 `process.env`。 |
| 32 | 如果校验失败，进入错误分支。 |
| 33 | 打印具体哪个环境变量不合法。 |
| 34 | 退出进程，避免错误配置继续运行。 |
| 37 | 导出校验后的配置，后续代码只使用这个对象。 |

## src/config/database.ts

| 行号 | 说明 |
| --- | --- |
| 1-10 | 文件头注释，说明这是数据库配置聚合层。 |
| 11 | 引入已校验的环境变量。 |
| 13 | 导出 MongoDB 配置对象。 |
| 14 | 设置连接串。 |
| 15 | 设置数据库名。 |
| 16 | 设置最小连接池大小。 |
| 17 | 设置最大连接池大小。 |
| 18 | 设置连接 MongoDB 的超时时间。 |
| 19 | 结束配置对象。 |

## src/config/logger.ts

| 行号 | 说明 |
| --- | --- |
| 1-9 | 文件头注释，说明为什么使用结构化日志。 |
| 10 | 引入 pino 日志库。 |
| 12 | 引入环境配置。 |
| 14 | 创建并导出 logger。 |
| 15 | 设置日志中的应用名。 |
| 16 | 生产环境用 info 级别，其他环境用 debug。 |
| 17-26 | 开发环境启用 `pino-pretty`，让日志在终端更易读；生产环境不启用。 |
| 27 | 结束 logger 配置。 |

## src/shared/database/mongodb.ts

| 行号 | 说明 |
| --- | --- |
| 1-14 | 文件头注释，说明 MongoDB 连接层的职责。 |
| 15 | 引入 MongoDB Driver 里的客户端、错误类型和 TypeScript 类型。 |
| 17 | 引入数据库配置。 |
| 19-23 | 创建全局 MongoClient，配置连接池和超时时间。 |
| 25 | 保存连接 Promise，避免重复连接。 |
| 27-28 | 注释说明懒连接和并发复用。 |
| 29 | 导出连接 MongoDB 的方法。 |
| 30-32 | 如果还没连接，就发起连接并保存 Promise。 |
| 34 | 返回连接 Promise。 |
| 37 | 导出获取数据库对象的方法。 |
| 38 | 确保 MongoDB 已连接。 |
| 39 | 根据数据库名拿到 database 实例。 |
| 42 | 导出获取集合的方法，并支持传入文档类型。 |
| 43 | 先获取 database。 |
| 44 | 返回指定集合。 |
| 47-48 | 注释说明 MongoDB 事务需要副本集支持。 |
| 49 | 导出事务模板函数。 |
| 50 | 获取 MongoClient。 |
| 51 | 创建 session。 |
| 53-63 | 用 `try/finally` 保证 session 最后一定关闭。 |
| 54 | 声明变量保存事务里的返回值。 |
| 56-58 | 在事务中执行调用方传进来的业务函数。 |
| 60 | 返回事务执行结果。 |
| 62 | 结束 session。 |
| 66 | 导出数据库 ping 方法。 |
| 67 | 获取 database。 |
| 68 | 执行 MongoDB `ping` 命令。 |
| 71 | 导出关闭数据库连接的方法。 |
| 72-74 | 如果从未连接过，直接返回。 |
| 76 | 关闭 MongoClient。 |
| 77 | 清空连接 Promise，方便后续重新连接。 |
| 80-82 | 判断某个错误是否是 MongoDB 唯一索引冲突。 |

## src/modules/users/user.repository.ts

| 行号 | 说明 |
| --- | --- |
| 1-11 | 文件头注释，说明 Repository 只负责 MongoDB 数据访问。 |
| 12 | 引入 UUID 生成函数。 |
| 14 | 引入 MongoDB 文档类型。 |
| 16 | 引入获取集合的工具函数。 |
| 17 | 引入用户模块类型。 |
| 19-25 | 定义 MongoDB 中 `users` 文档的 TypeScript 类型。 |
| 27 | 定义集合名常量，避免字符串散落各处。 |
| 29 | 定义文档转业务模型的函数。 |
| 30 | 把 MongoDB `_id` 转成业务层 `id`。 |
| 31-34 | 复制 email、name、createdAt、updatedAt 字段。 |
| 37 | 定义用户 Repository 类。 |
| 38-40 | 私有方法：获取 `users` 集合。 |
| 42 | 定义分页查询方法。 |
| 43 | 注释说明为什么要分页。 |
| 44 | 计算 MongoDB `skip` 偏移量。 |
| 45 | 获取 users 集合。 |
| 47-50 | 并发执行两个查询：查当前页数据、查总数。 |
| 48 | 查询所有用户，按创建时间倒序，跳过 offset，限制 pageSize。 |
| 49 | 统计总文档数。 |
| 52-58 | 组装分页返回结果。 |
| 53 | 把 MongoDB 文档数组转成业务用户数组。 |
| 54-57 | 返回总数、页码、每页数量、总页数。 |
| 61 | 定义按 id 查询用户的方法。 |
| 62 | 获取集合。 |
| 63 | 按 `_id` 查询一条文档。 |
| 65 | 找到则转换成 User，找不到返回 null。 |
| 68 | 定义按 email 查询用户的方法。 |
| 69 | 获取集合。 |
| 70 | 按 email 查询一条文档。 |
| 72 | 找到则转换成 User，找不到返回 null。 |
| 75 | 定义创建用户方法。 |
| 76 | 注释说明为什么用 UUID 作为 `_id`。 |
| 77 | 创建当前时间。 |
| 78-84 | 组装要插入 MongoDB 的用户文档。 |
| 79 | 生成 UUID 作为 `_id`。 |
| 80-83 | 写入 email、name、createdAt、updatedAt。 |
| 86 | 获取集合。 |
| 88 | 插入文档。 |
| 90 | 返回转换后的业务用户对象。 |
| 94 | 注释说明这里用单例模拟简单依赖注入。 |
| 95 | 创建并导出 Repository 单例。 |

## src/modules/users/user.service.ts

| 行号 | 说明 |
| --- | --- |
| 1-9 | 文件头注释，说明 Service 是业务规则层。 |
| 10 | 引入 MongoDB 唯一索引错误判断函数。 |
| 11 | 引入业务错误类。 |
| 12 | 引入用户相关类型。 |
| 13 | 引入用户 Repository 单例和类型。 |
| 15 | 定义用户 Service 类。 |
| 16 | 通过构造函数注入 Repository，方便未来测试替换。 |
| 18-20 | 列表查询直接交给 Repository。 |
| 22 | 定义按 id 获取用户。 |
| 23 | 调用 Repository 查询。 |
| 25-30 | 如果用户不存在，抛出 404 业务错误。 |
| 32 | 返回用户。 |
| 35 | 定义创建用户方法。 |
| 36 | 注释说明先查邮箱只是提前给业务提示。 |
| 37 | 查询 email 是否已存在。 |
| 39-44 | 已存在则抛 409 业务冲突。 |
| 46 | 开始 try/catch，处理并发插入冲突。 |
| 47 | 调用 Repository 创建用户。 |
| 48 | 捕获底层错误。 |
| 49 | 注释说明唯一索引是最终兜底。 |
| 50-55 | 如果是 MongoDB 唯一索引冲突，转换成业务错误。 |
| 57 | 不是已知业务错误就继续抛出。 |
| 62 | 创建并导出 Service 单例。 |

## src/modules/users/user.controller.ts

| 行号 | 说明 |
| --- | --- |
| 1-10 | 文件头注释，说明 Controller 是 HTTP 适配层。 |
| 11 | 引入 Express 请求和响应类型。 |
| 13 | 引入统一成功响应函数。 |
| 14 | 引入用户 Service 单例和类型。 |
| 16 | 定义用户 Controller 类。 |
| 17 | 构造函数注入 Service。 |
| 19 | 定义列表接口处理函数。 |
| 20 | 从 query 中读取 page，默认 1。 |
| 21 | 从 query 中读取 pageSize，默认 20。 |
| 22 | 调用 Service 查询分页用户。 |
| 24 | 返回统一成功响应。 |
| 27 | 定义详情接口处理函数。 |
| 28 | 从 params 中取 id，调用 Service 查询。 |
| 30 | 返回 `{ user }`。 |
| 33 | 定义创建接口处理函数。 |
| 34 | 把校验后的 body 传给 Service 创建用户。 |
| 36 | 返回 201 状态码和创建后的用户。 |
| 40 | 创建并导出 Controller 单例。 |

## src/modules/users/user.routes.ts

| 行号 | 说明 |
| --- | --- |
| 1-8 | 文件头注释，说明路由层只声明路径、中间件顺序和 Controller。 |
| 9 | 引入 Express Router。 |
| 11 | 引入 asyncHandler。 |
| 12 | 引入鉴权中间件。 |
| 13 | 引入请求校验中间件。 |
| 14 | 引入用户 Controller。 |
| 15 | 引入用户模块的 zod schema。 |
| 17 | 创建用户路由实例。 |
| 19-23 | 定义 `GET /users`，先校验 query，再进入列表 Controller。 |
| 25-29 | 定义 `GET /users/:id`，先校验 params，再进入详情 Controller。 |
| 31-36 | 定义 `POST /users`，先鉴权，再校验 body，最后创建用户。 |

## 共享工具和中间件

| 文件 | 行号 | 说明 |
| --- | --- | --- |
| `src/shared/http/async-handler.ts` | 1-7 | 文件头说明 async 包装器的作用。 |
| `src/shared/http/async-handler.ts` | 8 | 引入 Express 类型。 |
| `src/shared/http/async-handler.ts` | 10-15 | 把 async handler 包装成 Express middleware，并把异常交给 `next`。 |
| `src/shared/http/response.ts` | 1-10 | 文件头说明统一响应结构。 |
| `src/shared/http/response.ts` | 11-14 | 定义成功响应类型。 |
| `src/shared/http/response.ts` | 16-23 | 定义失败响应类型。 |
| `src/shared/http/response.ts` | 25-29 | `ok` 用来包装成功响应。 |
| `src/shared/http/response.ts` | 31-34 | `fail` 用来包装失败响应。 |
| `src/shared/errors/app-error.ts` | 1-9 | 文件头说明业务错误和未知错误的区别。 |
| `src/shared/errors/app-error.ts` | 10-22 | 定义 `AppError`，保存 HTTP 状态码、业务错误码和错误详情。 |
| `src/shared/middleware/auth.ts` | 1-10 | 文件头说明 Bearer Token 鉴权流程。 |
| `src/shared/middleware/auth.ts` | 11-14 | 引入 Express 类型、环境变量和业务错误类。 |
| `src/shared/middleware/auth.ts` | 17-29 | 读取 Authorization，校验 token，不通过则抛 401，通过则 `next()`。 |
| `src/shared/middleware/error-handler.ts` | 1-8 | 文件头说明全局错误处理策略。 |
| `src/shared/middleware/error-handler.ts` | 9-13 | 引入类型、日志、业务错误和失败响应函数。 |
| `src/shared/middleware/error-handler.ts` | 15-25 | 如果是 AppError，按业务状态码返回。 |
| `src/shared/middleware/error-handler.ts` | 27-35 | 未知错误记录日志，对前端返回通用 500。 |
| `src/shared/middleware/not-found-handler.ts` | 1-6 | 文件头说明 404 中间件位置。 |
| `src/shared/middleware/not-found-handler.ts` | 7-18 | 返回统一 404 错误结构。 |
| `src/shared/middleware/request-id.ts` | 1-9 | 文件头说明 requestId 的用途。 |
| `src/shared/middleware/request-id.ts` | 10-12 | 引入 UUID 和 Express 类型。 |
| `src/shared/middleware/request-id.ts` | 14-21 | 生成或沿用 requestId，写入 req 和响应头，然后继续请求链路。 |
| `src/shared/middleware/validate-request.ts` | 1-9 | 文件头说明 zod 参数校验。 |
| `src/shared/middleware/validate-request.ts` | 10-13 | 引入 Express 类型、zod 类型和 AppError。 |
| `src/shared/middleware/validate-request.ts` | 15-19 | 定义可校验 body/query/params。 |
| `src/shared/middleware/validate-request.ts` | 21-38 | 按传入 schema 校验请求，失败时抛 400。 |

## 用户类型和校验

| 文件 | 行号 | 说明 |
| --- | --- | --- |
| `src/modules/users/user.model.ts` | 1-10 | 文件头说明这里存放模块间传递的数据类型。 |
| `src/modules/users/user.model.ts` | 11-17 | 定义完整用户对象。 |
| `src/modules/users/user.model.ts` | 19-22 | 定义创建用户入参。 |
| `src/modules/users/user.model.ts` | 24-27 | 定义分页查询入参。 |
| `src/modules/users/user.model.ts` | 29-35 | 定义分页查询返回结构。 |
| `src/modules/users/user.schemas.ts` | 1-10 | 文件头说明 schema 的职责。 |
| `src/modules/users/user.schemas.ts` | 11 | 引入 zod。 |
| `src/modules/users/user.schemas.ts` | 13-16 | 定义创建用户 body 校验规则。 |
| `src/modules/users/user.schemas.ts` | 18-21 | 定义分页 query 校验规则。 |
| `src/modules/users/user.schemas.ts` | 23-25 | 定义用户 id params 校验规则。 |

## 路由、脚本和类型声明

| 文件 | 行号 | 说明 |
| --- | --- | --- |
| `src/routes/index.ts` | 1-10 | 文件头说明这里是 API 路由总入口。 |
| `src/routes/index.ts` | 11 | 引入 Router。 |
| `src/routes/index.ts` | 13 | 引入用户模块路由。 |
| `src/routes/index.ts` | 15 | 创建 API 路由。 |
| `src/routes/index.ts` | 17-18 | 把用户模块挂到 `/users`。 |
| `src/scripts/migrate.ts` | 1-10 | 文件头说明 MongoDB 初始化索引的目的。 |
| `src/scripts/migrate.ts` | 11-12 | 引入日志和 MongoDB 工具。 |
| `src/scripts/migrate.ts` | 14-20 | 定义用户文档类型。 |
| `src/scripts/migrate.ts` | 22-30 | 获取 users 集合并创建 email、createdAt 索引。 |
| `src/scripts/migrate.ts` | 32-41 | 执行初始化，成功关闭连接，失败记录错误并退出。 |
| `src/scripts/ping-db.ts` | 1-8 | 文件头说明这是数据库连接测试脚本。 |
| `src/scripts/ping-db.ts` | 9-10 | 引入日志和 MongoDB ping/close 方法。 |
| `src/scripts/ping-db.ts` | 12-21 | 执行 ping，成功打印日志，失败打印错误并退出。 |
| `src/types/express.d.ts` | 1-8 | 文件头说明这是 Express 类型扩展。 |
| `src/types/express.d.ts` | 9-15 | 给 Express Request 增加 `requestId` 字段。 |
| `src/types/express.d.ts` | 17 | 导出空对象，让这个文件按模块处理。 |

