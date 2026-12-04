
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-secret-only-for-automated-tests';
process.env.BCRYPT_ROUNDS = '4'; 