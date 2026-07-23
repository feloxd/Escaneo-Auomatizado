import { Op } from "sequelize";
import { Role, User } from "@/src/models";

export class UserRepository {
  findByIdentifier(identifier: string) {
    const normalized = identifier.toLowerCase();
    return User.findOne({
      where: {
        [Op.or]: [{ email: normalized }, { username: normalized }],
      },
      include: [{ model: Role, as: "role" }],
    });
  }

  findById(id: number) {
    return User.findByPk(id, { include: [{ model: Role, as: "role" }] });
  }

  list() {
    return User.findAll({
      attributes: { exclude: ["passwordHash"] },
      include: [{ model: Role, as: "role", attributes: ["id", "name", "code"] }],
      order: [["createdAt", "DESC"]],
    });
  }
}

export const userRepository = new UserRepository();
