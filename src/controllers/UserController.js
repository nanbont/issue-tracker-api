const asyncHandler = require('../utils/asyncHandler');

class UserController {
  constructor({ userService }) {
    this.users = userService;
    // Wrap the async methods so errors go to the error handler, and bind "this"
    this.list = asyncHandler(this.list.bind(this));
    this.get = asyncHandler(this.get.bind(this));
    this.update = asyncHandler(this.update.bind(this));
    this.remove = asyncHandler(this.remove.bind(this));
  }

  
  async list(req, res) {
    const { items, meta } = await this.users.list(req.validatedQuery);
    res.json({ data: items, meta });
  }

  
  async get(req, res) {
    const user = await this.users.get(req.params.id);
    res.json({ data: user });
  }

  async update(req, res) {
    const user = await this.users.update(req.user, req.params.id, req.body);
    res.json({ data: user });
  }

  
  async remove(req, res) {
    await this.users.remove(req.user, req.params.id);
    res.status(204).end();
  }
}

module.exports = UserController;