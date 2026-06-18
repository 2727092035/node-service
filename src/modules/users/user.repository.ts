/**
 * 用户 Repository。
 *
 * Repository 是“数据访问层”，只处理数据库读写：
 * - MongoDB 查询写在这里；
 * - MongoDB 文档字段 _id 转成业务字段 id；
 * - 通过 findOne/insertOne/countDocuments 等 Driver API 操作集合；
 * - 不处理 HTTP 请求，也尽量不写复杂业务规则。
 *
 * 真实企业项目中，这一层也可能用 Mongoose / Prisma MongoDB / Typegoose 替代原生 Driver。
 */
import { randomUUID } from "node:crypto";

import type { Document } from "mongodb";

import { getCollection } from "../../shared/database/mongodb.js";
import type { CreateUserInput, ListUsersInput, ListUsersResult, User } from "./user.model.js";

// MongoDB 里真实存储的用户文档结构。
// 这里用 _id，因为 MongoDB 默认主键字段名就是 _id。
type UserDocument = Document & {
  _id: string;
  email: string;
  name: string;
  createdAt: Date;
  updatedAt: Date;
};

// 集合名集中成常量，避免后续多个地方手写 "users"。
const USERS_COLLECTION = "users";

// 把数据库文档转换成业务层 User。
// 这样 Controller/Service 不需要知道 MongoDB 用的是 _id。
const toUser = (document: UserDocument): User => ({
  id: document._id,
  email: document.email,
  name: document.name,
  createdAt: document.createdAt,
  updatedAt: document.updatedAt
});

export class UserRepository {
  // 获取 users 集合。
  // 单独封装这个方法，是为了避免每个函数都重复写 getCollection<UserDocument>("users")。
  private async collection() {
    return getCollection<UserDocument>(USERS_COLLECTION);
  }

  async findPage(input: ListUsersInput): Promise<ListUsersResult> {
    // 分页查询必须带 skip/limit，避免用户集合变大后一次性查出所有文档。
    const offset = (input.page - 1) * input.pageSize;

    // 获取 users 集合，后面所有 MongoDB 查询都基于它。
    const collection = await this.collection();

    // Promise.all 并发执行：
    // 1. 查询当前页用户列表；
    // 2. 查询总条数。
    // 这两个查询互不依赖，并发可以减少总耗时。
    const [documents, total] = await Promise.all([
      // find({}) 表示查询全部用户。
      // sort({ createdAt: -1 }) 表示按创建时间倒序。
      // skip(offset) 表示跳过前面多少条。
      // limit(pageSize) 表示最多返回多少条。
      // toArray() 把 MongoDB Cursor 转成数组。
      collection.find({}).sort({ createdAt: -1 }).skip(offset).limit(input.pageSize).toArray(),

      // countDocuments({}) 统计满足条件的文档总数，这里条件为空表示统计全部。
      collection.countDocuments({})
    ]);

    // 把数据库结果组装成前端常用的分页结构。
    return {
      // 数据库文档转业务对象。
      items: documents.map(toUser),

      // 数据总数。
      total,

      // 当前页码。
      page: input.page,

      // 每页条数。
      pageSize: input.pageSize,

      // 总页数，向上取整，比如 21 条数据 pageSize=20 时 totalPages=2。
      totalPages: Math.ceil(total / input.pageSize)
    };
  }

  async findById(id: string): Promise<User | null> {
    // 获取 users 集合。
    const collection = await this.collection();

    // 根据 MongoDB 主键 _id 查询一条用户文档。
    const document = await collection.findOne({ _id: id });

    // 查到就转成业务对象；查不到就返回 null，让 Service 决定怎么处理。
    return document ? toUser(document) : null;
  }

  async findByEmail(email: string): Promise<User | null> {
    // 获取 users 集合。
    const collection = await this.collection();

    // 根据 email 查询一条用户文档。
    // email 有唯一索引，所以最多只会有一条。
    const document = await collection.findOne({ email });

    // 查到就转成业务对象；查不到就返回 null。
    return document ? toUser(document) : null;
  }

  async create(input: CreateUserInput): Promise<User> {
    // 应用层生成 UUID 作为 _id，便于多实例写入，也避免把 MongoDB ObjectId 暴露给业务层。
    const now = new Date();

    // 组装准备写入 MongoDB 的文档。
    const document: UserDocument = {
      // _id 是 MongoDB 主键，这里使用 UUID 字符串。
      _id: randomUUID(),

      // 来自接口 body，已经被 zod 校验过。
      email: input.email,
      name: input.name,

      // 创建和更新时间初始相同。
      createdAt: now,
      updatedAt: now
    };

    // 获取 users 集合。
    const collection = await this.collection();

    // 插入文档。如果 email 唯一索引冲突，这里会抛 MongoServerError 11000。
    await collection.insertOne(document);

    // 插入成功后直接返回业务对象，不需要再次查询数据库。
    return toUser(document);
  }
}

// 简化依赖注入：在模块内导出单例。更大型项目可以换成 Awilix、Inversify 或框架内置 DI。
export const userRepository = new UserRepository();
