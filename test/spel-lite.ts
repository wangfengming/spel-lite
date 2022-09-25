import { expect } from 'chai';
import SpelLite, { mapToEntries } from '../src';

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
  it('should pass variables', () => {
    expect(spel.evaluate('#foo', { foo: 'bar' }, { foo: 'baz' })).to.equal('baz');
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
  it('should allow collectionOps to be defined', () => {
    spel.addCollectionOps({
      '.^index[': {
        list: (collection, by) => collection.findIndex(by),
        map: (collection, by) => mapToEntries(collection).findIndex(by),
      },
    });
    expect(spel.evaluate('foo.^index[#this>1]', { foo: [1, 2, 3] })).to.equal(1);
    expect(spel.evaluate('foo.^index[value>1]', { foo: { x: 1, y: 2, z: 3 } })).to.equal(1);
  });
  it('should allow binaryOps to be removed', () => {
    spel.removeOp('+');
    expect(() => spel.evaluate('1+2')).to.throw();
  });
  it('should allow unaryOps to be removed', () => {
    spel.removeOp('!');
    expect(() => spel.evaluate('!true')).to.throw();
  });
  it('should allow collectionOps to be removed', () => {
    spel.removeOp('.?[');
    expect(() => spel.evaluate('x.?[#this>1]', { x: [1, 2, 3] })).to.throw();
  });
  it('should allow compile result to be reused', () => {
    const expr = spel.compile('{x: y, y: x}');
    expect(expr.evaluate({ x: 1, y: 2 })).to.deep.equal({ x: 2, y: 1 });
    expect(expr.evaluate({ x: 3, y: 4 })).to.deep.equal({ x: 4, y: 3 });
  });
});
