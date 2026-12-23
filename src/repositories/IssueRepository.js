const Issue = require('../models/Issue');

const POPULATE = [
  { path: 'reporter', select: 'name email' },
  { path: 'assignee', select: 'name email' },
  { path: 'labels', select: 'name color' },
  { path: 'project', select: 'name key' },
];

class IssueRepository {
  create(data) { return Issue.create(data); }
  findById(id) { return Issue.findById(id).populate(POPULATE); }
  findByIdRaw(id) { return Issue.findById(id); }
  updateById(id, data) { return Issue.findByIdAndUpdate(id, data, { returnDocument: 'after', runValidators: true }).populate(POPULATE); }
  deleteById(id, session) { return Issue.findByIdAndDelete(id, { session }); }

  async list({ filter = {}, skip = 0, limit = 20, sort = { createdAt: -1 } }) {
    const [items, total] = await Promise.all([
      Issue.find(filter).populate(POPULATE).sort(sort).skip(skip).limit(limit),
      Issue.countDocuments(filter),
    ]);
    return { items, total };
  }

  idsByProject(projectId, session) { return Issue.find({ project: projectId }, '_id', { session }); }
  deleteByProject(projectId, session) { return Issue.deleteMany({ project: projectId }, { session }); }
  unassignUserInProject(projectId, userId, session) {
    return Issue.updateMany({ project: projectId, assignee: userId }, { $set: { assignee: null } }, { session });
  }

  unassignUserEverywhere(userId, session) { return Issue.updateMany({ assignee: userId }, { $set: { assignee: null } }, { session }); }
  pullLabel(labelId, session) { return Issue.updateMany({ labels: labelId }, { $pull: { labels: labelId } }, { session }); }
  addAttachment(id, attachment) {
    return Issue.findByIdAndUpdate(id, { $push: { attachments: attachment } }, { returnDocument: 'after', runValidators: true }).populate(POPULATE);
  }

  async removeAttachment(id, attachmentId) {
    const issue = await Issue.findById(id);
    issue.attachments = issue.attachments.filter((a) => String(a._id) !== String(attachmentId));
    await issue.save();
    return this.findById(id);
  }
}

module.exports = IssueRepository;
