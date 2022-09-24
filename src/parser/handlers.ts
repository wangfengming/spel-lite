import type { Parser } from './index';
import type {
  AstNode,
  UnaryNode,
  BinaryNode,
  CollectionNode,
  ConditionalNode,
  FunctionCallNode,
  Token,
} from '../types';
import { FUNCTION_CALL_PRIORITY, INDEX_PRIORITY } from '../grammar';

export const handlers = {
  literal(this: Parser, token: Token) {
    this._placeAtCursor({ type: 'Literal', value: token.literal! });
  },
  identifier(this: Parser, token: Token) {
    const nodeType = this._cursor && this._cursor.type === 'Binary' && this._cursor.operator === '.'
      ? 'Literal'
      : 'Identifier';
    this._placeAtCursor({ type: nodeType, value: token.value });
  },
  unaryOp(this: Parser, token: Token) {
    this._placeAtCursor({ type: 'Unary', operator: token.value } as UnaryNode);
  },
  binaryOp(this: Parser, token: Token) {
    const binaryOp = this._grammar.binaryOps[token.value];
    this._priority(binaryOp.priority, binaryOp.rtl);
    this._placeBeforeCursor({ type: 'Binary', operator: token.value, left: this._cursor } as BinaryNode);
  },
  collectionStart(this: Parser) {
    this._placeAtCursor({ type: 'Collection', cType: 'List', entries: [] });
  },
  ternaryStart(this: Parser) {
    this._tree = { type: 'Conditional', test: this._tree! } as ConditionalNode;
    this._cursor = this._tree;
  },
  functionCall(this: Parser) {
    this._priority(FUNCTION_CALL_PRIORITY);
    this._placeBeforeCursor({ type: 'FunctionCall', func: this._cursor!, args: [] });
  },
};

export const subHandlers = {
  collectionVal(this: Parser, ast?: AstNode) {
    const collectionNode = this._cursor as CollectionNode;
    const token = this._token!;
    if (!ast) {
      this._raiseUnexpected(!collectionNode.entries.length);
      if (token.type === 'colon') collectionNode.cType = 'Map';
      collectionNode.empty = true;
      return;
    } else if (collectionNode.empty) {
      throw new Error(
        `Empty inline list/map has unexpected value: ${this._exprStr}`,
      );
    }
    if (token.type === 'colon') {
      if (collectionNode.cType === 'List') {
        this._raiseUnexpected(!collectionNode.entries.length);
        collectionNode.cType = 'Map';
      }
      if (ast.type !== 'Literal' && ast.type !== 'Identifier') {
        throw new Error(
          `Inline map key should be Literal or Identifier: ${this._exprStr}`,
        );
      }
      collectionNode.entries.push({ key: `${ast.value}`, value: undefined! });
    } else if (collectionNode.cType === 'List') {
      collectionNode.entries.push({ value: ast });
    } else {
      const entry = collectionNode.entries[collectionNode.entries.length - 1];
      this._raiseUnexpected(!entry.value);
      entry.value = ast;
    }
  },
  ternaryMid(this: Parser, ast: AstNode) {
    (this._cursor as ConditionalNode).consequent = ast;
  },
  ternaryEnd(this: Parser, ast: AstNode) {
    (this._cursor as ConditionalNode).alternate = ast;
  },
  argVal(this: Parser, ast: AstNode) {
    (this._cursor as FunctionCallNode).args.push(ast);
  },
  subExp(this: Parser, ast: AstNode) {
    this._placeAtCursor(ast);
  },
  member(this: Parser, ast: AstNode) {
    this._priority(INDEX_PRIORITY);
    this._placeBeforeCursor({ type: 'Member', left: this._cursor!, right: ast });
  },
};
