const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const AppError = require('../utils/AppError');


const DUMMY_HASH = '$2a$12$C6UzMDM.H6dfI/f/IKcEeO8H3mQh0HhP0sD9g0kq7KQjzG7q0Zr1y';

class AuthService {
  constructor({ userRepository, tokenRepository, config }) {
    this.users = userRepository;
    this.tokens = tokenRepository;
    this.config = config;
  }

  async register(data) {
    const existing = await this.users.findByEmail(data.email);
    if (existing) {
      throw AppError.conflict('E-mail is already registered');
    }
    const passwordHash = await bcrypt.hash(data.password, this.config.bcryptRounds);
   
    const user = await this.users.create({
      name: data.name,
      email: data.email,
      passwordHash: passwordHash,
      role: 'member',
    });
    const token = this.signToken(user);
    return { user, token };
  }

  async login(data) {
    const user = await this.users.findByEmailWithPassword(data.email);
    let hashToCompare = DUMMY_HASH;
    if (user) {
      hashToCompare = user.passwordHash;
    }
    const passwordIsCorrect = await bcrypt.compare(data.password, hashToCompare);
    if (!user || !passwordIsCorrect) {
      throw AppError.unauthorized('Invalid e-mail or password');
    }
    const token = this.signToken(user);
    return { user, token };
  }

  async logout(tokenInfo) {
    const expiresAt = new Date(tokenInfo.exp * 1000);
    await this.tokens.revoke(tokenInfo.jti, expiresAt);
    await this.tokens.purgeExpired();
  }

  signToken(user) {
    const payload = { sub: user.id };
    const options = {
      expiresIn: this.config.jwtExpiresIn,
      jwtid: crypto.randomUUID(),
    };
    return jwt.sign(payload, this.config.jwtSecret, options);
  }

  async authenticate(token) {
    let payload;
    try {
      payload = jwt.verify(token, this.config.jwtSecret);
    } catch (error) {
      throw AppError.unauthorized('Invalid or expired token');
    }

    const revoked = await this.tokens.isRevoked(payload.jti);
    if (revoked) {
      throw AppError.unauthorized('Token has been revoked (logged out)');
    }

    const user = await this.users.findById(payload.sub);
    if (!user) {
      throw AppError.unauthorized('User no longer exists');
    }

    return { user, token: { jti: payload.jti, exp: payload.exp } };
  }
}

module.exports = AuthService;