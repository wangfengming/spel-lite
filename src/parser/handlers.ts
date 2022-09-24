import type { Parser } from './index';
import type {
  AstNode,
  LiteralNode,
  UnaryExpressionNode,
  BinaryExpressionNode,
  ArrayLiteralNode,
  InlineCollectionNode,
  ConditionalExpressionNode,
  FunctionCallNode,
  Token,
  LiteralToken,
  IdentifierToken,
  UnaryOpToken,
  BinaryOpToken,
} from '../types';
import { FUNCTION_CALL_PRIORITY, INDEX_PRIORITY, PIPE_PRIORITY } from '../grammar';

export const handlers = {
  literal(this: Parser, token: Token) {
    this._placeAtCursor({ type: 'Literal', value: (token as LiteralToken).value });
  },
  identifier(this: Parser, token: Token) {
    const identifier = (token as IdentifierToken).value;
    let node: AstNode = { type: 'Identifier', value: identifier };
    if (identifier.match(/@(\d?)/)) {
      this._lambda = true;
    } else if (this._cursor && this._cursor.type === 'BinaryExpression' && this._cursor.operator === '.') {
      node = { type: 'Literal', value: identifier } as LiteralNode;
    }
    this._placeAtCursor(node);
  },
  unaryOp(this: Parser, token: Token) {
    this._placeAtCursor({
      type: 'UnaryExpression',
      operator: (token as UnaryOpToken).value,
    } as UnaryExpressionNode);
  },
  binaryOp(this: Parser, token: Token) {
    const binaryOp = this._grammar.binaryOps[(token as BinaryOpToken).value];
    this._priority(binaryOp.priority, binaryOp.rtl);
    this._placeBeforeCursor({
      type: 'BinaryExpression',
      operator: token.value,
      left: this._cursor,
    } as BinaryExpressionNode);
  },
  arrayStart(this: Parser) {
    this._placeAtCursor({ type: 'ArrayLiteral', value: [] });
  },
  collectionStart(this: Parser) {
    this._placeAtCursor({ type: 'Collection', cType: 'List', entries: [] });
  },
  ternaryStart(this: Parser) {
    this._tree = {
      type: 'ConditionalExpression',
      test: this._tree!,
    } as ConditionalExpressionNode;
    this._cursor = this._tree;
  },
  transform(this: Parser, token: Token) {
    this._priority(PIPE_PRIORITY);
    const name = (token as IdentifierToken).value;
    this._placeBeforeCursor({
      type: 'FunctionCall',
      name: name === '(' ? undefined : name,
      args: [this._cursor!],
    });
  },
  functionCall(this: Parser) {
    this._priority(FUNCTION_CALL_PRIORITY);
    this._placeBeforeCursor({
      type: 'FunctionCall',
      expr: this._cursor,
      args: [],
    });
  },
};

export const subHandlers = {
  arrayVal(this: Parser, ast?: AstNode) {
    if (ast) (this._cursor as ArrayLiteralNode).value.push(ast);
  },
  collectionVal(this: Parser, ast?: AstNode) {
    const collectionNode = this._cursor as InlineCollectionNode;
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
    (this._cursor as ConditionalExpressionNode).consequent = ast;
  },
  ternaryEnd(this: Parser, ast: AstNode) {
    (this._cursor as ConditionalExpressionNode).alternate = ast;
  },
  exprTransform(this: Parser, ast: AstNode) {
    this._lambda = false;
    (this._cursor as FunctionCallNode).expr = this._maybeLambda(ast);
  },
  argVal(this: Parser, ast: AstNode) {
    this._lambda = false;
    (this._cursor as FunctionCallNode).args.push(this._maybeLambda(ast));
  },
  subExpression(this: Parser, ast: AstNode) {
    this._placeAtCursor(ast);
  },
  index(this: Parser, ast: AstNode) {
    this._priority(INDEX_PRIORITY);
    this._placeBeforeCursor({
      type: 'IndexExpression',
      left: this._cursor!,
      right: ast,
    });
  },
};
