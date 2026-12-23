const STRONG_SECRET = 'a'.repeat(64);
const original = process.env;

function loadEnv(values) {
  process.env = { ...original, CORS_ORIGIN: '', TRUST_PROXY: '', ...values };
  let env;
  jest.isolateModules(function () {
    env = require('../../src/config/env');
  });
  return env;
}

afterEach(function () {
  process.env = original;
});

describe('Environment settings (unit)', function () {
  test('production refuses the example secret and a short secret', function () {
    const example = 'change-me-to-a-long-random-string';
    expect(function () { loadEnv({ NODE_ENV: 'production', JWT_SECRET: example }); }).toThrow(/JWT_SECRET/);
    expect(function () { loadEnv({ NODE_ENV: 'production', JWT_SECRET: 'short' }); }).toThrow(/JWT_SECRET/);
  });

  test('production starts with a strong secret, development also with the example', function () {
    expect(loadEnv({ NODE_ENV: 'production', JWT_SECRET: STRONG_SECRET }).jwtSecret).toBe(STRONG_SECRET);
    expect(loadEnv({ NODE_ENV: 'development', JWT_SECRET: 'change-me-to-a-long-random-string' }).nodeEnv).toBe('development');
  });

  test('CORS_ORIGIN is a list of addresses, and empty means every website', function () {
    const env = loadEnv({ JWT_SECRET: STRONG_SECRET, CORS_ORIGIN: 'https://one.example.com/, https://two.example.com' });
    expect(env.corsOrigin).toEqual(['https://one.example.com', 'https://two.example.com']);
    expect(loadEnv({ JWT_SECRET: STRONG_SECRET }).corsOrigin).toBe('*');
  });

  test('TRUST_PROXY is the number of proxies and defaults to 0', function () {
    expect(loadEnv({ JWT_SECRET: STRONG_SECRET, TRUST_PROXY: '3' }).trustProxy).toBe(3);
    expect(loadEnv({ JWT_SECRET: STRONG_SECRET }).trustProxy).toBe(0);
  });
});
