const asyncHandler = require('../utils/asyncHandler');

class AuthController {
  constructor({ authService }) {
    this.auth = authService;
    
    this.register = asyncHandler(this.register.bind(this));
    this.login = asyncHandler(this.login.bind(this));
    this.logout = asyncHandler(this.logout.bind(this));
    this.me = this.me.bind(this);
  }

 
  async register(req, res) {
    const { user, token } = await this.auth.register(req.body);
    res.status(201).json({ user, token });
  }

 
  async login(req, res) {
    const { user, token } = await this.auth.login(req.body);
    res.json({ user, token });
  }

  
  async logout(req, res) {
    await this.auth.logout(req.token);
    res.json({ message: 'Logged out' });
  }

 
  me(req, res) {
    res.json({ user: req.user });
  }
}

module.exports = AuthController;