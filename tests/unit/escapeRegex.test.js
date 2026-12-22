const escapeRegex = require('../../src/utils/escapeRegex');

describe('escapeRegex (unit)', function () {
  test('special characters are searched as plain text', function () {
    const pattern = new RegExp(escapeRegex('a.b*(c)?'));
    expect(pattern.test('a.b*(c)?')).toBe(true);
    expect(pattern.test('aXbbc')).toBe(false);
  });

  test('normal text is not changed', function () {
    expect(escapeRegex('Login page 2')).toBe('Login page 2');
  });
});
