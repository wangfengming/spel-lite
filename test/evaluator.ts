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

  describe('Grammars', () => {
    it('+', () => {
      const e = Evaluator(grammar, { x: { y: '1' } });
      expect(e.evaluate(toTree('+1'))).to.equal(1);
      expect(e.evaluate(toTree('2+1'))).to.equal(2 + 1);
      expect(e.evaluate(toTree('+x.y'))).to.equal(1);
    });
    it('-', () => {
      const e = Evaluator(grammar, { x: { y: '1' } });
      expect(e.evaluate(toTree('-1'))).to.equal(-1);
      expect(e.evaluate(toTree('2-1'))).to.equal(1);
      expect(e.evaluate(toTree('-x.y'))).to.equal(-1);
    });
    it('%', () => {
      const e = Evaluator(grammar);
      expect(e.evaluate(toTree('4%3'))).to.equal(1);
    });
    it('^', () => {
      const e = Evaluator(grammar);
      expect(e.evaluate(toTree('4^3'))).to.equal(4 ** 3);
    });
    it('==', () => {
      const e = Evaluator(grammar, { a: null, b: undefined });
      expect(e.evaluate(toTree('4 == 3'))).to.equal(false);
      expect(e.evaluate(toTree('4 == "4"'))).to.equal(false);
      expect(e.evaluate(toTree('a == a'))).to.equal(true);
    });
    it('!=', () => {
      const e = Evaluator(grammar, { a: null, b: undefined });
      expect(e.evaluate(toTree('4 != 3'))).to.equal(true);
      expect(e.evaluate(toTree('4 != "4"'))).to.equal(true);
      expect(e.evaluate(toTree('a != a'))).to.equal(false);
    });
    it('<', () => {
      const e = Evaluator(grammar);
      expect(e.evaluate(toTree('4<3'))).to.equal(false);
    });
    it('in', () => {
      const e = Evaluator(grammar, { foo: [1, 2, 3, 4], bar: { x: 4 } });
      expect(e.evaluate(toTree('4 in "1234"'))).to.equal(true);
      expect(e.evaluate(toTree('4 in foo'))).to.equal(true);
      expect(e.evaluate(toTree('4 in bar'))).to.equal(false);
    });
    it('!', () => {
      const e = Evaluator(grammar);
      expect(e.evaluate(toTree('!3'))).to.equal(false);
    });
    it('||', () => {
      const e = Evaluator(grammar);
      expect(e.evaluate(toTree('true||false'))).to.equal(true);
    });
  });
  describe('Unary Expression', () => {
    it('should convert string to number by +', () => {
      const context = { x: { y: '1' } };
      const e = Evaluator(grammar, context);
      expect(e.evaluate(toTree('+x.y'))).to.equal(1);
    });
    it('should convert string to number by -', () => {
      const context = { x: { y: '1' } };
      const e = Evaluator(grammar, context);
      expect(e.evaluate(toTree('-x.y'))).to.equal(-1);
    });
    it('should convert boolean to number by !', () => {
      const context = { x: { y: '1' } };
      const e = Evaluator(grammar, context);
      expect(e.evaluate(toTree('!!x.y'))).to.equal(true);
    });
  });
  describe('Binary Expression', () => {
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
    it('should handle priority correctly', () => {
      const e = Evaluator(grammar);
      expect(e.evaluate(toTree('3 + 4 * 5'))).to.equal(23);
      expect(e.evaluate(toTree('(3 + 4) * 5'))).to.equal(35);
      expect(e.evaluate(toTree('4 * 3 ^ 2'))).to.equal(36);
      expect(e.evaluate(toTree('4 / 3 / 2'))).to.equal(4 / 3 / 2);
    });
    it('should apply the // operator', () => {
      const e = Evaluator(grammar);
      expect(e.evaluate(toTree('7 // 2'))).to.equal(3);
    });
    it('should evaluate a string concat', () => {
      const e = Evaluator(grammar);
      expect(e.evaluate(toTree('"Hello" + (4+4) + "Wo\\"rld"'))).to.equal('Hello8Wo"rld');
    });
    it('should evaluate a list concat', () => {
      const e = Evaluator(grammar, { a: [1, 2], b: [3, 4] });
      expect(e.evaluate(toTree('a+b'))).to.deep.equal([1, 2, 3, 4]);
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
  });
  describe('Ternary Expression', () => {
    it('should evaluate a conditional expression', () => {
      const e = Evaluator(grammar);
      expect(e.evaluate(toTree('"foo" ? 1 : 2'))).to.equal(1);
      expect(e.evaluate(toTree('"" ? 1 : 2'))).to.equal(2);
    });
    it('should allow missing consequent in ternary', () => {
      const e = Evaluator(grammar);
      expect(e.evaluate(toTree('"foo" ?: "bar"'))).to.equal('foo');
    });
  });
  describe('Member Access', () => {
    it('should evaluate an identifier chain', () => {
      const context = { foo: { baz: { bar: 'tek' } } };
      const e = Evaluator(grammar, context);
      expect(e.evaluate(toTree('foo.baz.bar'))).to.equal(context.foo.baz.bar);
    });
    it('should make array elements addressable by index', () => {
      const context = {
        foo: {
          bar: [{ tek: 'tok' }, { tek: 'baz' }, { tek: 'foz' }],
        },
        a: [1, 2, 3],
      };
      const e = Evaluator(grammar, context);
      expect(e.evaluate(toTree('foo.bar[1].tek'))).to.equal('baz');
      expect(e.evaluate(toTree('a[0]'))).to.equal(1);
      expect(e.evaluate(toTree('a[-1]'))).to.equal(3);
      expect(e.evaluate(toTree('a[1+1]'))).to.equal(3);
    });
    it('should allow index object properties', () => {
      const context = { foo: { baz: { bar: 'tek' } } };
      const e = Evaluator(grammar, context);
      expect(e.evaluate(toTree('foo["ba" + "z"].bar'))).to.equal(context.foo.baz.bar);
    });
    it('should allow safe index on undefined objects', () => {
      const context = { foo: {} };
      const e = Evaluator(grammar, context);
      expect(e.evaluate(toTree('foo?.bar?.baz?.tok'))).to.equal(undefined);
    });
    it('should throw if index on undefined objects', () => {
      const context = { foo: {} };
      const e = Evaluator(grammar, context);
      expect(() => e.evaluate(toTree('foo.bar["baz"].tok'))).to.throw();
    });
    it('should allow index on string literal', () => {
      const e = Evaluator(grammar);
      expect(e.evaluate(toTree('"abc"[0]'))).to.equal('a');
    });
    it('should allow access to literal properties', () => {
      const e = Evaluator(grammar);
      expect(e.evaluate(toTree('"foo".length'))).to.equal(3);
    });
  });
  describe('Collection', () => {
    it('should evaluate a inline map', () => {
      const e = Evaluator(grammar);
      expect(e.evaluate(toTree('{"foo": 1+2, bar: 4+5}'))).to.deep.equal({ foo: 3, bar: 9 });
    });
    it('should evaluate an empty inline map', () => {
      const e = Evaluator(grammar);
      expect(e.evaluate(toTree('{:}'))).to.deep.equal({});
    });
    it('should evaluate a inline list', () => {
      const e = Evaluator(grammar);
      expect(e.evaluate(toTree('{"foo", 1+2}'))).to.deep.equal(['foo', 3]);
    });
    it('should evaluate an empty inline list', () => {
      const e = Evaluator(grammar);
      expect(e.evaluate(toTree('{}'))).to.deep.equal([]);
    });
    it('should evaluate dot notation for object literals', () => {
      const e = Evaluator(grammar);
      expect(e.evaluate(toTree('{foo: "bar"}.foo'))).to.equal('bar');
    });
    it('should allow get inline list size', () => {
      const e = Evaluator(grammar);
      expect(e.evaluate(toTree('{1,2,3}.length'))).to.equal(3);
    });
    it('should allow properties on empty arrays', () => {
      const context = { foo: {} };
      const e = Evaluator(grammar, context);
      expect(e.evaluate(toTree('{}.baz'))).to.equal(undefined);
    });
  });
  describe('Collection Selection', () => {
    it('filter on list', () => {
      const context = { foo: [1, 2, 3] };
      const e = Evaluator(grammar, context);
      expect(e.evaluate(toTree('foo.?[#this>1]'))).to.deep.equal([2, 3]);
    });
    it('find on list', () => {
      const context = { foo: [1, 2, 3] };
      const e = Evaluator(grammar, context);
      expect(e.evaluate(toTree('foo.^[#this>1]'))).to.deep.equal(2);
    });
    it('find last on list', () => {
      const context = { foo: [1, 2, 3] };
      const e = Evaluator(grammar, context);
      expect(e.evaluate(toTree('foo.$[#this>1]'))).to.deep.equal(3);
    });
    it('does not exists in list', () => {
      const context = { foo: [1, 2, 3] };
      const e = Evaluator(grammar, context);
      expect(e.evaluate(toTree('foo.^[#this>3]'))).to.deep.equal(undefined);
    });
    it('filter on map', () => {
      const context = { foo: { x: 1, y: 2, z: 3 } };
      const e = Evaluator(grammar, context);
      expect(e.evaluate(toTree('foo.?[value>1]'))).to.deep.equal({ y: 2, z: 3 });
    });
    it('filter on map use #this', () => {
      const context = { foo: { x: 1, y: 2, z: 3 } };
      const e = Evaluator(grammar, context);
      expect(e.evaluate(toTree('foo.?[#this.value>1]'))).to.deep.equal({ y: 2, z: 3 });
    });
    it('find on map', () => {
      const context = { foo: { x: 1, y: 2, z: 3 } };
      const e = Evaluator(grammar, context);
      expect(e.evaluate(toTree('foo.^[value>1]'))).to.deep.equal({ y: 2 });
    });
    it('find last on map', () => {
      const context = { foo: { x: 1, y: 2, z: 3 } };
      const e = Evaluator(grammar, context);
      expect(e.evaluate(toTree('foo.$[value>1]'))).to.deep.equal({ z: 3 });
    });
    it('does not exists in map', () => {
      const context = { foo: { x: 1, y: 2, z: 3 } };
      const e = Evaluator(grammar, context);
      expect(e.evaluate(toTree('foo.^[value>3]'))).to.deep.equal({});
    });
    it('safe for null/undefined', () => {
      const context = { bar: null };
      const e = Evaluator(grammar, context);
      expect(e.evaluate(toTree('foo.^[value>3]'))).to.deep.equal(undefined);
      expect(e.evaluate(toTree('bar.^[value>3]'))).to.deep.equal(undefined);
    });
  });
  describe('Collection Projection', () => {
    it('on list', () => {
      const context = { foo: [{ x: 1 }, { x: 2 }, { x: 3 }] };
      const e = Evaluator(grammar, context);
      expect(e.evaluate(toTree('foo.![x+1]'))).to.deep.equal([2, 3, 4]);
    });
    it('on map', () => {
      const context = { foo: { x: 1, y: 2, z: 3 } };
      const e = Evaluator(grammar, context);
      expect(e.evaluate(toTree('foo.![value+1]'))).to.deep.equal([2, 3, 4]);
    });
  });
  describe('Context and variables', () => {
    it('root', () => {
      const context = { foo: [{ x: 1 }, { x: 2 }, { x: 3 }], x: 1 };
      const e = Evaluator(grammar, context);
      expect(e.evaluate(toTree('foo.![x+#root.x]'))).to.deep.equal([2, 3, 4]);
      // #root === context
      expect(e.evaluate(toTree('#root'))).to.equal(context);
    });
    it('this', () => {
      const context = { foo: [{ x: 1 }, { x: 2 }, { x: 3 }], x: 1 };
      const e = Evaluator(grammar, context);
      expect(e.evaluate(toTree('foo.![#this.x+#root.x]'))).to.deep.equal([2, 3, 4]);
      // 在集合操作符外，#this === context
      expect(e.evaluate(toTree('#this'))).to.equal(context);
    });
    it('variable', () => {
      const context = { foo: [{ x: 1 }, { x: 2 }, { x: 3 }] };
      const variable = { x: 1 };
      const e = Evaluator(grammar, context, variable);
      expect(e.evaluate(toTree('foo.![x+#x]'))).to.deep.equal([2, 3, 4]);
    });
    it('variable function', () => {
      const context = { foo: [{ x: 1 }, { x: 2 }, { x: 3 }] };
      const variable = { half: (v: number) => v / 2 };
      const e = Evaluator(grammar, context, variable);
      expect(e.evaluate(toTree('foo.![#half(x+1)]'))).to.deep.equal([1, 1.5, 2]);
    });
  });
  describe('Call function', () => {
    it('should call function', () => {
      const context = { foo: 10, fns: { half: (v: number) => v / 2 } };
      const e = Evaluator(grammar, context);
      const tree = toTree('fns.half(foo) + 3');
      expect(e.evaluate(tree)).to.equal(8);
    });
    it('should call function dynamically', () => {
      const context = { foo: 10, fns: { half: (v: number) => v / 2 } };
      const e = Evaluator(grammar, context);
      const tree = toTree('fns["ha" + "lf"](foo) + 3');
      expect(e.evaluate(tree)).to.equal(8);
    });
    it('should throw if not a function ', () => {
      const context = { foo: 10, bar: 20 };
      const e = Evaluator(grammar, context);
      const tree = toTree('foo(bar)');
      expect(() => e.evaluate(tree)).to.throw();
    });
  });
  describe('Whitespaces', () => {
    it('should handle an expression with arbitrary whitespace', () => {
      const e = Evaluator(grammar);
      expect(e.evaluate(toTree('(\t2\n+\n3) *\n4\n\r\n'))).to.equal(20);
    });
  });
});
