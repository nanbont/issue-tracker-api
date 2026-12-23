const Project = require('../models/Project');

class ProjectRepository {
  create(data) { return Project.create(data); }
  findById(id) { return Project.findById(id).populate('owner members', 'name email role'); }
  findByIdRaw(id) { return Project.findById(id); }
  async list({ filter = {}, skip = 0, limit = 20 }) {
    const [items, total] = await Promise.all([
      Project.find(filter).populate('owner', 'name email').sort({ createdAt: -1 }).skip(skip).limit(limit),
      Project.countDocuments(filter),
    ]);
    return { items, total };
  }

  async idsVisibleTo(userId) {
    const rows = await Project.find({ $or: [{ owner: userId }, { members: userId }] }).select('_id');
    return rows.map((r) => r._id);
  }

  updateById(id, data) {
    return Project.findByIdAndUpdate(id, data, { returnDocument: 'after', runValidators: true }).populate('owner members', 'name email role');
  }

  addMember(id, userId) {
    return Project.findByIdAndUpdate(id, { $addToSet: { members: userId } }, { returnDocument: 'after' }).populate('owner members', 'name email role');
  }

  removeMember(id, userId, session) {
    return Project.findByIdAndUpdate(id, { $pull: { members: userId } }, { returnDocument: 'after', session }).populate('owner members', 'name email role');
  }

  deleteById(id, session) { return Project.findByIdAndDelete(id, { session }); }
  findByOwner(userId) { return Project.find({ owner: userId }).select('_id'); }
  removeMemberEverywhere(userId, session) { return Project.updateMany({ members: userId }, { $pull: { members: userId } }, { session }); }
}

module.exports = ProjectRepository;
