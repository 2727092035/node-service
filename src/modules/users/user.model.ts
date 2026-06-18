/**
 * 用户模块的数据模型。
 *
 * 这里放 TypeScript 类型，不放业务逻辑。
 * 这些类型描述 Service / Repository / Controller 之间传递的数据结构。
 *
 * 注意：
 * - User 是业务层看到的字段命名，使用 id / createdAt；
 * - MongoDB 里是 _id / createdAt，转换逻辑放在 repository。
 */
export type User = {
  // 对外暴露的用户 ID。MongoDB 里对应 _id。
  id: string;

  // 用户邮箱，数据库中有唯一索引。
  email: string;

  // 用户展示名。
  name: string;

  // 创建时间。
  createdAt: Date;

  // 更新时间。
  updatedAt: Date;
};

export type CreateUserInput = {
  // 创建用户时传入的邮箱。
  email: string;

  // 创建用户时传入的展示名。
  name: string;
};

export type ListUsersInput = {
  // 当前页码，从 1 开始。
  page: number;

  // 每页条数。
  pageSize: number;
};

export type ListUsersResult = {
  // 当前页的数据列表。
  items: User[];

  // 满足查询条件的数据总数。
  total: number;

  // 当前页码。
  page: number;

  // 每页条数。
  pageSize: number;

  // 总页数。
  totalPages: number;
};
