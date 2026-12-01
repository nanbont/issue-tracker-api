const asyncHandler = require('../utils/asyncHandler');

class CommentController {
  constructor({ commentService }) {
    this.comments = commentService;

    const methodNames = ['list', 'create', 'update', 'remove'];
    for (const name of methodNames) {
      const methodWithBadge = this[name].bind(this);
      this[name] = asyncHandler(methodWithBadge);
    }
  }

  
  async list(req, res) {
    const { items, meta } = await this.comments.list(req.user, req.params.issueId, req.validatedQuery);
    res.json({ data: items, meta });
  }

 
  async create(req, res) {
    const comment = await this.comments.create(req.user, req.params.issueId, req.body);
    res.status(201).json({ data: comment });
  }


  async update(req, res) {
    const comment = await this.comments.update(req.user, req.params.id, req.body);
    res.json({ data: comment });
  }

   async remove(req, res) {
    await this.comments.remove(req.user, req.params.id);
    res.status(204).end();
  }
}

module.exports = CommentController;