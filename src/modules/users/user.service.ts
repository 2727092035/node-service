/**
 * 用户 Service。
 *
 * Service 是“业务规则层”，它不关心 Express 的 req/res，也不直接写 SQL。
 * 当前示例里的业务规则包括：
 * - 查询用户不存在时返回 USER_NOT_FOUND；
 * - 创建用户前检查 email 是否重复；
 * - 并发重复插入时，把 MongoDB 唯一索引错误转换成 EMAIL_ALREADY_EXISTS。
 */
import { isMongoDuplicateKeyError } from "../../shared/database/mongodb.js";
import { AppError } from "../../shared/errors/app-error.js";
import type { CreateUserInput, ListUsersInput, ListUsersResult, User } from "./user.model.js";
import { userRepository, type UserRepository } from "./user.repository.js";

export class UserService {
  // repository 通过构造函数传入，而不是在方法里直接 import 使用。
  // 这样以后写单元测试时，可以传一个假的 repository。
  constructor(private readonly repository: UserRepository) {}

  async listUsers(input: ListUsersInput): Promise<ListUsersResult> {
    // 当前列表接口没有额外业务规则，所以直接委托 Repository。
    return this.repository.findPage(input);
  }

  async getUserById(id: string): Promise<User> {
    // Repository 找不到时返回 null，不直接决定 HTTP 状态码。
    const user = await this.repository.findById(id);

    // Service 负责把“用户不存在”翻译成业务错误。
    if (!user) {
      throw new AppError("User not found", {
        // 404 表示资源不存在。
        statusCode: 404,

        // code 是给前端或调用方做逻辑判断用的稳定错误码。
        code: "USER_NOT_FOUND"
      });
    }

    // 找到用户就返回业务对象。
    return user;
  }

  async createUser(input: CreateUserInput): Promise<User> {
    // 先查一次可以给出更清晰的业务语义，但不能只依赖这一步防重。
    const existing = await this.repository.findByEmail(input.email);

    // 如果 email 已存在，返回 409 冲突。
    if (existing) {
      throw new AppError("Email already exists", {
        statusCode: 409,
        code: "EMAIL_ALREADY_EXISTS"
      });
    }

    try {
      // 真正创建用户。
      return await this.repository.create(input);
    } catch (error) {
      // 即使前面查过邮箱，两个并发请求仍可能同时通过检查；唯一索引是最终兜底。
      if (isMongoDuplicateKeyError(error)) {
        // 把数据库唯一索引错误转换成前端能理解的业务错误。
        throw new AppError("Email already exists", {
          statusCode: 409,
          code: "EMAIL_ALREADY_EXISTS"
        });
      }

      // 其他未知错误继续抛出，交给全局 errorHandler 处理成 500。
      throw error;
    }
  }
}

// 导出单例，路由/Controller 直接使用这个默认实例。
export const userService = new UserService(userRepository);
