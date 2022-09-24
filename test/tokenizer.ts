import { expect } from 'chai';
import { getGrammar } from '../src/grammar';
import { Tokenizer } from '../src/tokenizer';

describe('tokenizer', () => {
  let tokenizer: ReturnType<typeof Tokenizer>;
  beforeEach(() => {
    const grammar = getGrammar();
    tokenizer = Tokenizer(grammar);
  });

  describe('Tokenize', () => {
    it('should unquote string elements', () => {
      const tokens = tokenizer.tokenize('"foo \\"bar\\\\"');
      expect(tokens).to.deep.equal([
        {
          type: 'literal',
          value: '"foo \\"bar\\\\"',
          raw: '"foo \\"bar\\\\"',
          literal: 'foo "bar\\',
        },
      ]);
    });
    it('should recognize booleans', () => {
      const tokens = tokenizer.tokenize('true false');
      expect(tokens).to.deep.equal([
        {
          type: 'literal',
          value: 'true',
          raw: 'true ',
          literal: true,
        },
        {
          type: 'literal',
          value: 'false',
          raw: 'false',
          literal: false,
        },
      ]);
    });
    it('should recognize numerics', () => {
      const tokens = tokenizer.tokenize('-7.6 20');
      expect(tokens).to.deep.equal([
        {
          type: 'unaryOp',
          value: '-',
          raw: '-',
        },
        {
          type: 'literal',
          value: '7.6',
          raw: '7.6 ',
          literal: 7.6,
        },
        {
          type: 'literal',
          value: '20',
          raw: '20',
          literal: 20,
        },
      ]);
    });
    it('should recognize binary operators', () => {
      const tokens = tokenizer.tokenize('/');
      expect(tokens).to.deep.equal([
        {
          type: 'binaryOp',
          value: '/',
          raw: '/',
        },
      ]);
    });
    it('should recognize unary operators', () => {
      const tokens = tokenizer.tokenize('!');
      expect(tokens).to.deep.equal([
        {
          type: 'unaryOp',
          value: '!',
          raw: '!',
        },
      ]);
    });
    it('should recognize control characters', () => {
      const tokens = tokenizer.tokenize('(');
      expect(tokens).to.deep.equal([
        {
          type: 'openParen',
          value: '(',
          raw: '(',
        },
      ]);
    });
    it('should recognize identifiers', () => {
      const tokens = tokenizer.tokenize('_foo9_bar');
      expect(tokens).to.deep.equal([
        {
          type: 'identifier',
          value: '_foo9_bar',
          raw: '_foo9_bar',
        },
      ]);
    });
    it('should tokenize a full expression', () => {
      const tokens = tokenizer.tokenize('6+x -  -17.55*y<= !foo.bar["baz\\"foz"]');
      expect(tokens).to.deep.equal([
        { type: 'literal', value: '6', raw: '6', literal: 6 },
        { type: 'binaryOp', value: '+', raw: '+' },
        { type: 'identifier', value: 'x', raw: 'x ' },
        { type: 'binaryOp', value: '-', raw: '-  ' },
        { type: 'unaryOp', value: '-', raw: '-' },
        { type: 'literal', value: '17.55', raw: '17.55', literal: 17.55 },
        { type: 'binaryOp', value: '*', raw: '*' },
        { type: 'identifier', value: 'y', raw: 'y' },
        { type: 'binaryOp', value: '<=', raw: '<= ' },
        { type: 'unaryOp', value: '!', raw: '!' },
        { type: 'identifier', value: 'foo', raw: 'foo' },
        { type: 'binaryOp', value: '.', raw: '.' },
        { type: 'identifier', value: 'bar', raw: 'bar' },
        { type: 'openBracket', value: '[', raw: '[' },
        { type: 'literal', value: '"baz\\"foz"', raw: '"baz\\"foz"', literal: 'baz"foz' },
        { type: 'closeBracket', value: ']', raw: ']' },
      ]);
    });
    it('should consider minus to be negative appropriately', () => {
      expect(tokenizer.tokenize('-1?-2:-3')).to.deep.equal([
        { type: 'unaryOp', value: '-', raw: '-' },
        { type: 'literal', value: '1', raw: '1', literal: 1 },
        { type: 'question', value: '?', raw: '?' },
        { type: 'unaryOp', value: '-', raw: '-' },
        { type: 'literal', value: '2', raw: '2', literal: 2 },
        { type: 'colon', value: ':', raw: ':' },
        { type: 'unaryOp', value: '-', raw: '-' },
        { type: 'literal', value: '3', raw: '3', literal: 3 },
      ]);
    });
  });

  it('should throw with invalid token', () => {
    expect(() => tokenizer.tokenize('~')).to.throw();
  });
});
