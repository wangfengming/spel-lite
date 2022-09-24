import { expect } from 'chai';
import SpelLite from '../src';

describe('SpelLite', () => {
  let spel: ReturnType<typeof SpelLite>;
  beforeEach(() => {
    spel = SpelLite();
  });

  it('should evaluate', () => {
    expect(spel.evaluate('2+2')).to.equal(4);
  });
  it('should throw', () => {
    expect(() => spel.evaluate('2**2')).to.throw();
  });
  it('should pass context', () => {
    expect(spel.evaluate('foo', { foo: 'bar' })).to.equal('bar');
  });
  it('should allow binaryOps to be defined', () => {
    spel.addBinaryOps({
      '_=': {
        priority: 20,
        fn: (left: string, right: string) => left.toLowerCase() === right.toLowerCase(),
      },
    });
    expect(spel.evaluate('"FoO" _= "fOo"')).to.equal(true);
  });
  it('should observe weight on binaryOps', () => {
    spel.addBinaryOps({
      '**': {
        priority: 0,
        fn: (left, right) => left * 2 + right * 2,
      },
      '***': {
        priority: 1000,
        fn: (left, right) => left * 2 + right * 2,
      },
    });
    expect([
      spel.evaluate('1 + 2 ** 3 + 4'),
      spel.evaluate('1 + 2 *** 3 + 4'),
    ]).to.deep.equal([20, 15]);
  });
  it('should allow unaryOps to be defined', () => {
    spel.addUnaryOps({
      '~': {
        priority: 10000,
        fn: (right: number) => Math.floor(right),
      },
    });
    expect(spel.evaluate('~5.7 + 5')).to.equal(10);
  });
  it('should allow binaryOps to be removed', () => {
    spel.removeOp('+');
    expect(() => spel.evaluate('1+2')).to.throw();
  });
  it('should allow unaryOps to be removed', () => {
    spel.removeOp('!');
    expect(() => spel.evaluate('!true')).to.throw();
  });
  it('should allow compile result to be reused', () => {
    const expr = spel.compile('{x: y, y: x}');
    expect(expr.evaluate({ x: 1, y: 2 })).to.deep.equal({ x: 2, y: 1 });
    expect(expr.evaluate({ x: 3, y: 4 })).to.deep.equal({ x: 4, y: 3 });
  });
  it('should handle priority correctly', () => {
    expect(spel.evaluate('3 + 4 * 5')).to.equal(23);
    expect(spel.evaluate('(3 + 4) * 5')).to.equal(35);
    expect(spel.evaluate('4 * 3 ^ 2')).to.equal(36);
    expect(spel.evaluate('4 / 3 / 2')).to.equal(4 / 3 / 2);
  });
  it('should index array', () => {
    expect(spel.evaluate('a[0]', { a: [1, 2, 3] })).to.equal(1);
    expect(spel.evaluate('a[-1]', { a: [1, 2, 3] })).to.equal(3);
    expect(spel.evaluate('a[1+1]', { a: [1, 2, 3] })).to.equal(3);
  });
  it('should access member', () => {
    expect(spel.evaluate('a.x', { a: { x: 1 } })).to.equal(1);
    expect(spel.evaluate('a["x"]', { a: { x: 1 } })).to.equal(1);
  });

  describe('Grammars', () => {
    it('+', () => {
      expect(spel.evaluate('+1')).to.equal(1);
      expect(spel.evaluate('2+1')).to.equal(2 + 1);
      expect(spel.evaluate('+x.y', { x: { y: '1' } })).to.equal(1);
      expect(spel.evaluate('{1,2}+{3,4}')).to.deep.equal([1, 2, 3, 4]);
    });
    it('-', () => {
      expect(spel.evaluate('-1')).to.equal(-1);
      expect(spel.evaluate('2-1')).to.equal(2 - 1);
      expect(spel.evaluate('-x.y', { x: { y: 1 } })).to.equal(-1);
    });
    it('%', () => {
      expect(spel.evaluate('4%3')).to.equal(4 % 3);
    });
    it('^', () => {
      expect(spel.evaluate('4^3')).to.equal(Math.pow(4, 3));
    });
    it('==', () => {
      expect(spel.evaluate('4==4')).to.equal(true);
      expect(spel.evaluate('4=="4"')).to.equal(false);
      expect(spel.evaluate('a==b', { a: null, b: undefined })).to.equal(true);
    });
    it('!=', () => {
      expect(spel.evaluate('4!=3')).to.equal(true);
      expect(spel.evaluate('4!="4"')).to.equal(true);
      expect(spel.evaluate('a!=b', { a: null, b: undefined })).to.equal(false);
    });
    it('<', () => {
      expect(spel.evaluate('4<3')).to.equal(false);
    });
    it('in', () => {
      expect(spel.evaluate('4 in "1234"')).to.equal(true);
      expect(spel.evaluate('4 in {1,2,3,4}')).to.equal(true);
      expect(spel.evaluate('4 in {x:4}')).to.equal(false);
    });
    it('!', () => {
      expect(spel.evaluate('!3')).to.equal(false);
    });
    it('||', () => {
      expect(spel.evaluate('true||false')).to.equal(true);
    });
  });
});
