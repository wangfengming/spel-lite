import { expect } from 'chai';
import { getGrammar } from '../src/grammar';
import { Tokenizer } from '../src/tokenizer';
import { Parser } from '../src/parser';
import { Evaluator } from '../src/evaluator';

describe('Evaluator', () => {
  let grammar: ReturnType<typeof getGrammar>;
  let tokenizer: ReturnType<typeof Tokenizer>;
  beforeEach(() => {
    grammar = getGrammar();
    tokenizer = Tokenizer(grammar);
  });

  function toTree(exp: string) {
    const p = new Parser(grammar);
    p.addTokens(tokenizer.tokenize(exp));
    return p.complete();
  }

  it('should evaluate an arithmetic expression', () => {
    const e = Evaluator(grammar);
    expect(e.evaluate(toTree('(2 + 3) * 4'))).to.equal(20);
  });
  it('should evaluate right-to-left for ^', () => {
    const e = Evaluator(grammar);
    expect(e.evaluate(toTree('2 ^ 3 ^ 2'))).to.equal(2 ** 3 ** 2);
    expect(e.evaluate(toTree('2 ^ 3 ^ 2'))).to.equal(2 ** (3 ** 2));
    expect(e.evaluate(toTree('(2 ^ 3) ^ 2'))).to.equal((2 ** 3) ** 2);
  });
  it('should evaluate a string concat', () => {
    const e = Evaluator(grammar);
    expect(e.evaluate(toTree('"Hello" + (4+4) + "Wo\\"rld"')))
      .to.equal('Hello8Wo"rld');
  });
  it('should evaluate a true comparison expression', () => {
    const e = Evaluator(grammar);
    expect(e.evaluate(toTree('2 > 1'))).to.equal(true);
  });
  it('should evaluate a false comparison expression', () => {
    const e = Evaluator(grammar);
    expect(e.evaluate(toTree('2 <= 1'))).to.equal(false);
  });
  it('should evaluate a complex expression', () => {
    const e = Evaluator(grammar);
    expect(e.evaluate(toTree('"foo" && 6 >= 6 && 0 + 1 && true'))).to.equal(true);
  });
  it('should evaluate an identifier chain', () => {
    const context = { foo: { baz: { bar: 'tek' } } };
    const e = Evaluator(grammar, context);
    expect(e.evaluate(toTree('foo.baz.bar'))).to.equal(context.foo.baz.bar);
  });
  it('should call function', () => {
    const context = { foo: 10, fns: { half: (v: number) => v / 2 } };
    const e = Evaluator(grammar, context);
    const tree1 = toTree('fns.half(foo) + 3');
    expect(e.evaluate(tree1)).to.equal(8);
    const tree2 = toTree('fns["half"](foo) + 3');
    expect(e.evaluate(tree2)).to.equal(8);
    const tree3 = toTree('fns["ha" + "lf"](foo) + 3');
    expect(e.evaluate(tree3)).to.equal(8);
  });
  it('should throw if call not a function', () => {
    const context = { foo: 10, bar: 20 };
    const e = Evaluator(grammar, context);
    const tree = toTree('foo(bar)');
    expect(() => e.evaluate(tree)).to.throw();
  });
  it('should make array elements addressable by index', () => {
    const context = {
      foo: {
        bar: [{ tek: 'tok' }, { tek: 'baz' }, { tek: 'foz' }],
      },
    };
    const e = Evaluator(grammar, context);
    expect(e.evaluate(toTree('foo.bar[1].tek'))).to.equal('baz');
  });
  it('should allow index object properties', () => {
    const context = { foo: { baz: { bar: 'tek' } } };
    const e = Evaluator(grammar, context);
    expect(e.evaluate(toTree('foo["ba" + "z"].bar'))).to.equal(context.foo.baz.bar);
  });
  it('should allow safe index on undefined objects', () => {
    const context = { foo: {} };
    const e = Evaluator(grammar, context);
    return expect(e.evaluate(toTree('foo?.bar?.baz?.tok'))).to.equal(undefined);
  });
  it('should throw if index on undefined objects', () => {
    const context = { foo: {} };
    const e = Evaluator(grammar, context);
    return expect(() => e.evaluate(toTree('foo.bar["baz"].tok'))).to.throw();
  });
  it('should allow index on string literal', () => {
    const e = Evaluator(grammar);
    return expect(e.evaluate(toTree('"abc"[0]'))).to.equal('a');
  });
  it('should apply the DivFloor operator', () => {
    const e = Evaluator(grammar);
    expect(e.evaluate(toTree('7 // 2'))).to.equal(3);
  });
  it('should evaluate an object literal', () => {
    const e = Evaluator(grammar);
    expect(e.evaluate(toTree('{foo: {bar: "tek"}}'))).to.deep.equal({ foo: { bar: 'tek' } });
  });
  it('should evaluate an empty inline list', () => {
    const e = Evaluator(grammar);
    expect(e.evaluate(toTree('{}'))).to.deep.equal([]);
  });
  it('should evaluate an empty inline map', () => {
    const e = Evaluator(grammar);
    expect(e.evaluate(toTree('{:}'))).to.deep.equal({});
  });
  it('should evaluate inline list', () => {
    const e = Evaluator(grammar);
    expect(e.evaluate(toTree('{"foo", 1+2}'))).to.deep.equal(['foo', 3]);
  });
  it('should evaluate inline map', () => {
    const e = Evaluator(grammar);
    expect(e.evaluate(toTree('{"foo": 1+2, bar: 4+5}'))).to.deep.equal({ foo: 3, bar: 9 });
  });
  it('should evaluate dot notation for object literals', () => {
    const e = Evaluator(grammar);
    expect(e.evaluate(toTree('{foo: "bar"}.foo'))).to.equal('bar');
  });
  it('should allow access to literal properties', () => {
    const e = Evaluator(grammar);
    expect(e.evaluate(toTree('"foo".length'))).to.equal(3);
  });
  it('should allow get inline list size', () => {
    const e = Evaluator(grammar);
    expect(e.evaluate(toTree('{1,2,3}.length'))).to.equal(3);
  });
  it('should evaluate array literals', () => {
    const e = Evaluator(grammar);
    expect(e.evaluate(toTree('{"foo", 1+2}'))).to.deep.equal(['foo', 3]);
  });
  it('should allow properties on empty arrays', () => {
    const context = { foo: {} };
    const e = Evaluator(grammar, context);
    return expect(e.evaluate(toTree('{}.baz'))).to.equal(undefined);
  });
  it('should apply the "in" operator to strings', () => {
    const e = Evaluator(grammar);
    expect(e.evaluate(toTree('"bar" in "foobartek"'))).to.equal(true);
    expect(e.evaluate(toTree('"baz" in "foobartek"'))).to.equal(false);
  });
  it('should apply the "in" operator to arrays', () => {
    const e = Evaluator(grammar);
    expect(e.evaluate(toTree('"bar" in {"foo","bar","tek"}'))).to.equal(true);
    expect(e.evaluate(toTree('"baz" in {"foo","bar","tek"}'))).to.equal(false);
  });
  it('should evaluate a conditional expression', () => {
    const e = Evaluator(grammar);
    expect(e.evaluate(toTree('"foo" ? 1 : 2'))).to.equal(1);
    expect(e.evaluate(toTree('"" ? 1 : 2'))).to.equal(2);
  });
  it('should allow missing consequent in ternary', () => {
    const e = Evaluator(grammar);
    expect(e.evaluate(toTree('"foo" ?: "bar"'))).to.equal('foo');
  });
  it('should handle an expression with arbitrary whitespace', () => {
    const e = Evaluator(grammar);
    expect(e.evaluate(toTree('(\t2\n+\n3) *\n4\n\r\n'))).to.equal(20);
  });
});
