const { text } = require('../../src/validators/common');

function clean(value) {
  return text().validate(value).value;
}

describe('text() HTML cleaner (unit)', function () {
  test('normal text with < and > is kept', function () {
    expect(clean('5 < 6 and 7 > 2')).toBe('5 < 6 and 7 > 2');
    expect(clean('Home -> Settings, i <3 it')).toBe('Home -> Settings, i <3 it');
  });

  test('HTML tags and HTML notes are removed', function () {
    expect(clean('<b>bold</b> text')).toBe('bold text');
    expect(clean('a<!-- hidden -->b')).toBe('ab');
    expect(clean('<img src=x onerror=alert(1)>photo')).toBe('photo');
  });

  test('broken or nested tags can never become a real tag', function () {
    const attacks = ['<scr<b>ipt>alert(1)', '<<b>script>alert(1)</<b>script>', '<img src=x onerror=alert(1)', '<b <i>onclick=x>', '</p', '<!doctype'];
    for (const attack of attacks) {
      expect(clean(attack)).not.toMatch(/<[a-z\/!?]/i);
    }
  });
});
