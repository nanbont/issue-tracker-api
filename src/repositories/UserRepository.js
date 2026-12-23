const User = require('../models/User');
const { ROLES } = require('../models/constants');

const ACTIVE = { deletedAt: null };

class UserRepository {
  create(data) { return User.create(data); }
  findById(id) { return User.findOne({ _id: id, ...ACTIVE }); }
  findByEmail(email) { return User.findOne({ email }); }
  findByEmailWithPassword(email) { return User.findOne({ email }).select('+passwordHash'); }
  async list({ filter = {}, skip = 0, limit = 20 } = {}) {
    const activeFilter = { ...filter, ...ACTIVE };
    const [items, total] = await Promise.all([
      User.find(activeFilter).sort({ createdAt: -1 }).skip(skip).limit(limit),
      User.countDocuments(activeFilter),
    ]);
    return { items, total };
  }

  async updateById(id, data) {
    await User.updateOne({ _id: id }, data, { runValidators: true });
    return this.findById(id);
  }

  anonymizeById(id, session) {
    const anonymous = {
      name: 'Deleted user',
      email: `deleted-${id}@deleted.invalid`,
      passwordHash: 'deleted',
      role: ROLES.MEMBER,
      deletedAt: new Date(),
    };
    return User.updateOne({ _id: id }, anonymous, { session });
  }

  countByRole(role) { return User.countDocuments({ role, ...ACTIVE }); }
}

module.exports = UserRepository;
