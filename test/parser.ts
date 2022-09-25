import { expect } from 'chai';
import { getGrammar } from '../src/grammar';
import { Tokenizer } from '../src/tokenizer';
import { Parser } from '../src/parser';

describe('Parser', () => {
  let tokenizer: ReturnType<typeof Tokenizer>;
  let parser: Parser;

  beforeEach(() => {
    let grammar = getGrammar();
    tokenizer = Tokenizer(grammar);
    parser = new Parser(grammar);
  });

  describe('Literal', () => {
    it('literal boolean', () => {
      parser.addTokens(tokenizer.tokenize('true'));
      expect(parser.complete()).to.deep.equal({ type: 'Literal', value: true });
    });
    it('literal string', () => {
      parser.addTokens(tokenizer.tokenize('"Hello \\""'));
      expect(parser.complete()).to.deep.equal({ type: 'Literal', value: 'Hello "' });
    });
    it('literal number', () => {
      parser.addTokens(tokenizer.tokenize('10'));
      expect(parser.complete()).to.deep.equal({ type: 'Literal', value: 10 });
    });
  });
  describe('Identifier', () => {
    it('identifier', () => {
      parser.addTokens(tokenizer.tokenize('x'));
      expect(parser.complete()).to.deep.equal({ type: 'Identifier', value: 'x' });
    });
    it('identifier from variables', () => {
      parser.addTokens(tokenizer.tokenize('#x'));
      expect(parser.complete()).to.deep.equal({ type: 'Identifier', value: 'x', hash: true });
    });
  });
  describe('Unary Expression', () => {
    it('unary expression', () => {
      parser.addTokens(tokenizer.tokenize('1*!!true-2'));
      expect(parser.complete()).to.deep.equal({
        type: 'Binary',
        operator: '-',
        left: {
          type: 'Binary',
          operator: '*',
          left: { type: 'Literal', value: 1 },
          right: {
            type: 'Unary',
            operator: '!',
            right: {
              type: 'Unary',
              operator: '!',
              right: { type: 'Literal', value: true },
            },
          },
        },
        right: { type: 'Literal', value: 2 },
      });
    });
  });
  describe('Binary Expression', () => {
    it('binary expression 1+2', () => {
      parser.addTokens(tokenizer.tokenize('1+2'));
      expect(parser.complete()).to.deep.equal({
        type: 'Binary',
        operator: '+',
        left: { type: 'Literal', value: 1 },
        right: { type: 'Literal', value: 2 },
      });
    });
    it('binary expression priority 2+3*4', () => {
      parser.addTokens(tokenizer.tokenize('2+3*4'));
      expect(parser.complete()).to.deep.equal({
        type: 'Binary',
        operator: '+',
        left: { type: 'Literal', value: 2 },
        right: {
          type: 'Binary',
          operator: '*',
          left: { type: 'Literal', value: 3 },
          right: { type: 'Literal', value: 4 },
        },
      });
    });
    it('binary expression priority 2*3+4', () => {
      parser.addTokens(tokenizer.tokenize('2*3+4'));
      expect(parser.complete()).to.deep.equal({
        type: 'Binary',
        operator: '+',
        left: {
          type: 'Binary',
          operator: '*',
          left: { type: 'Literal', value: 2 },
          right: { type: 'Literal', value: 3 },
        },
        right: { type: 'Literal', value: 4 },
      });
    });
    it('binary expression 2+3*4==5/6-7', () => {
      parser.addTokens(tokenizer.tokenize('2+3*4==5/6-7'));
      expect(parser.complete()).to.deep.equal({
        type: 'Binary',
        operator: '==',
        left: {
          type: 'Binary',
          operator: '+',
          left: { type: 'Literal', value: 2 },
          right: {
            type: 'Binary',
            operator: '*',
            left: { type: 'Literal', value: 3 },
            right: { type: 'Literal', value: 4 },
          },
        },
        right: {
          type: 'Binary',
          operator: '-',
          left: {
            type: 'Binary',
            operator: '/',
            left: { type: 'Literal', value: 5 },
            right: { type: 'Literal', value: 6 },
          },
          right: { type: 'Literal', value: 7 },
        },
      });
    });
    it('sub expression (2+3)*4', () => {
      parser.addTokens(tokenizer.tokenize('(2+3)*4'));
      expect(parser.complete()).to.deep.equal({
        type: 'Binary',
        operator: '*',
        left: {
          type: 'Binary',
          operator: '+',
          left: { type: 'Literal', value: 2 },
          right: { type: 'Literal', value: 3 },
        },
        right: { type: 'Literal', value: 4 },
      });
    });
    it('nested sub expression (4*(2+3))/5', () => {
      parser.addTokens(tokenizer.tokenize('(4*(2+3))/5'));
      expect(parser.complete()).to.deep.equal({
        type: 'Binary',
        operator: '/',
        left: {
          type: 'Binary',
          operator: '*',
          left: { type: 'Literal', value: 4 },
          right: {
            type: 'Binary',
            operator: '+',
            left: { type: 'Literal', value: 2 },
            right: { type: 'Literal', value: 3 },
          },
        },
        right: { type: 'Literal', value: 5 },
      });
    });
    it('should correctly balance a binary op between complex identifiers', () => {
      parser.addTokens(tokenizer.tokenize('a.b == c.d'));
      expect(parser.complete()).to.deep.equal({
        type: 'Binary',
        operator: '==',
        left: {
          type: 'Binary',
          operator: '.',
          left: { type: 'Identifier', value: 'a' },
          right: { type: 'Literal', value: 'b' },
        },
        right: {
          type: 'Binary',
          operator: '.',
          left: { type: 'Identifier', value: 'c' },
          right: { type: 'Literal', value: 'd' },
        },
      });
    });
  });
  describe('Ternary Expression', () => {
    it('ternary expression', () => {
      parser.addTokens(tokenizer.tokenize('foo ? 1 : 0'));
      expect(parser.complete()).to.deep.equal({
        type: 'Conditional',
        test: { type: 'Identifier', value: 'foo' },
        consequent: { type: 'Literal', value: 1 },
        alternate: { type: 'Literal', value: 0 },
      });
    });
    it('nested and grouped ternary expressions', () => {
      parser.addTokens(tokenizer.tokenize('foo ? (bar ? 1 : 2) : 3'));
      expect(parser.complete()).to.deep.equal({
        type: 'Conditional',
        test: { type: 'Identifier', value: 'foo' },
        consequent: {
          type: 'Conditional',
          test: { type: 'Identifier', value: 'bar' },
          consequent: { type: 'Literal', value: 1 },
          alternate: { type: 'Literal', value: 2 },
        },
        alternate: { type: 'Literal', value: 3 },
      });
    });
    it('nested, non-grouped ternary expressions', () => {
      parser.addTokens(tokenizer.tokenize('foo ? bar ? 1 : 2 : 3'));
      expect(parser.complete()).to.deep.equal({
        type: 'Conditional',
        test: { type: 'Identifier', value: 'foo' },
        consequent: {
          type: 'Conditional',
          test: { type: 'Identifier', value: 'bar' },
          consequent: { type: 'Literal', value: 1 },
          alternate: { type: 'Literal', value: 2 },
        },
        alternate: { type: 'Literal', value: 3 },
      });
    });
    it('ternary expression with objects', () => {
      parser.addTokens(tokenizer.tokenize('foo ? {bar: "tek"} : "baz"'));
      expect(parser.complete()).to.deep.equal({
        type: 'Conditional',
        test: { type: 'Identifier', value: 'foo' },
        consequent: {
          type: 'Collection',
          cType: 'Map',
          entries: [
            {
              key: 'bar',
              value: { type: 'Literal', value: 'tek' },
            },
          ],
        },
        alternate: { type: 'Literal', value: 'baz' },
      });
    });
  });
  describe('Member Access', () => {
    it('member access .', () => {
      const tokens = tokenizer.tokenize('foo.bar.baz + 1');
      parser.addTokens(tokens);
      expect(parser.complete()).to.deep.equal({
        type: 'Binary',
        operator: '+',
        left: {
          type: 'Binary',
          operator: '.',
          left: {
            type: 'Binary',
            operator: '.',
            left: {
              type: 'Identifier',
              value: 'foo',
            },
            right: {
              type: 'Literal',
              value: 'bar',
            },
          },
          right: {
            type: 'Literal',
            value: 'baz',
          },
        },
        right: { type: 'Literal', value: 1 },
      });
    });
    it('member access ?.', () => {
      const tokens = tokenizer.tokenize('foo?.bar?.baz + 1');
      parser.addTokens(tokens);
      expect(parser.complete()).to.deep.equal({
        type: 'Binary',
        operator: '+',
        left: {
          type: 'Binary',
          operator: '?.',
          left: {
            type: 'Binary',
            operator: '?.',
            left: {
              type: 'Identifier',
              value: 'foo',
            },
            right: {
              type: 'Literal',
              value: 'bar',
            },
          },
          right: {
            type: 'Literal',
            value: 'baz',
          },
        },
        right: { type: 'Literal', value: 1 },
      });
    });
    it('member access []', () => {
      parser.addTokens(tokenizer.tokenize('foo.bar[1 + 1][0].baz[2]'));
      expect(parser.complete()).to.deep.equal({
        type: 'Member',
        left: {
          type: 'Binary',
          operator: '.',
          left: {
            type: 'Member',
            left: {
              type: 'Member',
              left: {
                type: 'Binary',
                operator: '.',
                left: { type: 'Identifier', value: 'foo' },
                right: { type: 'Literal', value: 'bar' },
              },
              right: {
                type: 'Binary',
                operator: '+',
                left: { type: 'Literal', value: 1 },
                right: { type: 'Literal', value: 1 },
              },
            },
            right: { type: 'Literal', value: 0 },
          },
          right: { type: 'Literal', value: 'baz' },
        },
        right: { type: 'Literal', value: 2 },
      });
    });
    it('member access . for all operands', () => {
      parser.addTokens(tokenizer.tokenize('"foo".length + {foo: "bar"}.foo'));
      expect(parser.complete()).to.deep.equal({
        type: 'Binary',
        operator: '+',
        left: {
          type: 'Binary',
          operator: '.',
          left: { type: 'Literal', value: 'foo' },
          right: { type: 'Literal', value: 'length' },
        },
        right: {
          type: 'Binary',
          operator: '.',
          left: {
            type: 'Collection',
            cType: 'Map',
            entries: [
              {
                key: 'foo',
                value: { type: 'Literal', value: 'bar' },
              },
            ],
          },
          right: { type: 'Literal', value: 'foo' },
        },
      });
    });
    it('member access . on subexpressions', () => {
      parser.addTokens(tokenizer.tokenize('("foo" + "bar").length'));
      expect(parser.complete()).to.deep.equal({
        type: 'Binary',
        operator: '.',
        left: {
          type: 'Binary',
          operator: '+',
          left: { type: 'Literal', value: 'foo' },
          right: { type: 'Literal', value: 'bar' },
        },
        right: { type: 'Literal', value: 'length' },
      });
    });
  });
  describe('Collection', () => {
    it('inline map', () => {
      parser.addTokens(tokenizer.tokenize('{foo: "bar", tek: 1+2}'));
      expect(parser.complete()).to.deep.equal({
        type: 'Collection',
        cType: 'Map',
        entries: [
          {
            key: 'foo',
            value: { type: 'Literal', value: 'bar' },
          },
          {
            key: 'tek',
            value: {
              type: 'Binary',
              operator: '+',
              left: { type: 'Literal', value: 1 },
              right: { type: 'Literal', value: 2 },
            },
          },
        ],
      });
    });
    it('nested inline map', () => {
      parser.addTokens(tokenizer.tokenize('{foo: {bar: "tek"}}'));
      expect(parser.complete()).to.deep.equal({
        type: 'Collection',
        cType: 'Map',
        entries: [
          {
            key: 'foo',
            value: {
              type: 'Collection',
              cType: 'Map',
              entries: [
                {
                  key: 'bar',
                  value: { type: 'Literal', value: 'tek' },
                },
              ],
            },
          },
        ],
      });
    });
    it('empty inline map', () => {
      parser.addTokens(tokenizer.tokenize('{:}'));
      expect(parser.complete()).to.deep.equal({
        type: 'Collection',
        cType: 'Map',
        empty: true,
        entries: [],
      });
    });
    it('inline list', () => {
      parser.addTokens(tokenizer.tokenize('{"bar", 1+2}'));
      expect(parser.complete()).to.deep.equal({
        type: 'Collection',
        cType: 'List',
        entries: [
          {
            value: { type: 'Literal', value: 'bar' },
          },
          {
            value: {
              type: 'Binary',
              operator: '+',
              left: { type: 'Literal', value: 1 },
              right: { type: 'Literal', value: 2 },
            },
          },
        ],
      });
    });
    it('nested inline list', () => {
      parser.addTokens(tokenizer.tokenize('{ "foo", {"bar", 1+2}}'));
      expect(parser.complete()).to.deep.equal({
        type: 'Collection',
        cType: 'List',
        entries: [
          {
            value: { type: 'Literal', value: 'foo' },
          },
          {
            value: {
              type: 'Collection',
              cType: 'List',
              entries: [
                {
                  value: { type: 'Literal', value: 'bar' },
                },
                {
                  value: {
                    type: 'Binary',
                    operator: '+',
                    left: { type: 'Literal', value: 1 },
                    right: { type: 'Literal', value: 2 },
                  },
                },
              ],
            },
          },
        ],
      });
    });
    it('empty inline list', () => {
      parser.addTokens(tokenizer.tokenize('{}'));
      expect(parser.complete()).to.deep.equal({
        type: 'Collection',
        cType: 'List',
        empty: true,
        entries: [],
      });
    });
  });
  describe('Collection Operation', () => {
    it('collection selection', () => {
      parser.addTokens(tokenizer.tokenize('data.?[#this>x]'));
      expect(parser.complete()).to.deep.equal({
        type: 'CollectionOp',
        operator: '.?[',
        left: { type: 'Identifier', value: 'data' },
        right: {
          type: 'Binary',
          operator: '>',
          left: { type: 'Identifier', value: 'this', hash: true },
          right: { type: 'Identifier', value: 'x' },
        },
      });
    });
    it('collection selection find', () => {
      parser.addTokens(tokenizer.tokenize('data.^[#this>x]'));
      expect(parser.complete()).to.deep.equal({
        type: 'CollectionOp',
        operator: '.^[',
        left: { type: 'Identifier', value: 'data' },
        right: {
          type: 'Binary',
          operator: '>',
          left: { type: 'Identifier', value: 'this', hash: true },
          right: { type: 'Identifier', value: 'x' },
        },
      });
    });
    it('collection projection', () => {
      parser.addTokens(tokenizer.tokenize('data.![value]'));
      expect(parser.complete()).to.deep.equal({
        type: 'CollectionOp',
        operator: '.![',
        left: { type: 'Identifier', value: 'data' },
        right: { type: 'Identifier', value: 'value' },
      });
    });
  });
  describe('Whitespaces', () => {
    it('Whitespaces in expression', () => {
      parser.addTokens(tokenizer.tokenize('\t2\r\n+\n\r3\n\n'));
      expect(parser.complete()).to.deep.equal({
        type: 'Binary',
        operator: '+',
        left: { type: 'Literal', value: 2 },
        right: { type: 'Literal', value: 3 },
      });
    });
  });
  describe('Throws', () => {
    it('should throw if addToken after complete', () => {
      parser.addTokens(tokenizer.tokenize('a.b == c.d'));
      parser.complete();
      expect(() => parser.addTokens(tokenizer.tokenize('a.b == c.d'))).to.throw();
    });
    it('should throw if add unexpected token', () => {
      expect(() => parser.addTokens(tokenizer.tokenize('a.b =+= c.d'))).to.throw();
    });
    it('should throw if token is not complete', () => {
      parser.addTokens(tokenizer.tokenize('a.b == c.d +'));
      expect(() => parser.complete()).to.throw();
    });
    it('should throw if add empty value on inline list', () => {
      expect(() => parser.addTokens(tokenizer.tokenize('{1,}'))).to.throw();
    });
    it('should throw if add empty value on inline map', () => {
      expect(() => parser.addTokens(tokenizer.tokenize('{a:1,}'))).to.throw();
    });
    it('should throw if add value on empty inline list', () => {
      expect(() => parser.addTokens(tokenizer.tokenize('{,1}'))).to.throw();
    });
    it('should throw if add key on empty inline map', () => {
      expect(() => parser.addTokens(tokenizer.tokenize('{:,a}'))).to.throw();
    });
    it('should throw if add value on empty inline map', () => {
      expect(() => parser.addTokens(tokenizer.tokenize('{:1}'))).to.throw();
    });
    it('should throw if mix inline list and map', () => {
      expect(() => parser.addTokens(tokenizer.tokenize('{1,x:1}'))).to.throw();
    });
    it('should throw if mix inline map and list', () => {
      expect(() => parser.addTokens(tokenizer.tokenize('{x:1,2}'))).to.throw();
    });
    it('should throw if use expressions in inline map key', () => {
      expect(() => parser.addTokens(tokenizer.tokenize('{1+1:1}'))).to.throw();
    });
  });
});
