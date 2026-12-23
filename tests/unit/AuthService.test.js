const bcrypt = require('bcryptjs');
const AuthService = require('../../src/services/AuthService');

const config = { jwtSecret: 'unit-secret', jwtExpiresIn: '1h', bcryptRounds: 4 };

function build(users) {
  if (!users) {
    users = [];
  }

  function findUserByEmail(email) {
    for (const u of users) {
      if (u.email === email) {
        return u;
      }
    }
    return null;
  }

  const userRepository = {
    findByEmail: async function (email) {
      return findUserByEmail(email);
    },
    findByEmailWithPassword: async function (email) {
      return findUserByEmail(email);
    },
    create: async function (data) {
      const u = Object.assign({ id: 'u1', _id: 'u1' }, data);
      users.push(u);
      return u;
    },
    findById: async function (id) {
      for (const u of users) {
        if (u.id === id) {
          return u;
        }
      }
      return null;
    },
  };

  const revoked = new Set();
  const tokenRepository = {
    revoke: async function (jti) {
      revoked.add(jti);
    },
    isRevoked: async function (jti) {
      return revoked.has(jti);
    },
    purgeExpired: async function () {},
  };

  return new AuthService({ userRepository, tokenRepository, config });
}

describe('AuthService (unit)', function () {
  test('register hashes the password and forces the member role', async function () {
    const svc = build();
    const result = await svc.register({ name: 'A', email: 'a@a.com', password: 'Secret123', role: 'admin' });
    expect(result.user.role).toBe('member');
    expect(await bcrypt.compare('Secret123', result.user.passwordHash)).toBe(true);
    expect(result.token).toEqual(expect.any(String));
  });

  test('register rejects duplicate e-mails with 409', async function () {
    const svc = build([{ id: 'x', email: 'a@a.com' }]);
    await expect(svc.register({ name: 'A', email: 'a@a.com', password: 'Secret123' })).rejects.toMatchObject({ statusCode: 409 });
  });

  test('login rejects a wrong password with 401', async function () {
    const passwordHash = await bcrypt.hash('Right123', 4);
    const svc = build([{ id: 'u1', email: 'a@a.com', passwordHash: passwordHash }]);
    await expect(svc.login({ email: 'a@a.com', password: 'Wrong123' })).rejects.toMatchObject({ statusCode: 401 });
    await expect(svc.login({ email: 'a@a.com', password: 'Right123' })).resolves.toHaveProperty('token');
  });

  test('revoked tokens are refused', async function () {
    const svc = build([{ id: 'u1', email: 'a@a.com', passwordHash: 'x' }]);
    const token = svc.signToken({ id: 'u1' });
    const result = await svc.authenticate(token);
    await svc.logout(result.token);
    await expect(svc.authenticate(token)).rejects.toMatchObject({ statusCode: 401 });
  });
});
