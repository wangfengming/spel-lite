import type {
  AstNode,
  BinaryNode,
  UnaryNode,
  MemberNode,
  Token,
  TokenType,
  StateType,
  Grammar,
} from '../types';
import { states } from './states';
import { CollectionOpNode } from '../types';

export class Parser {
  _grammar: Grammar;
  _exprStr: string;
  _stopMap: Partial<Record<TokenType, StateType>>;

  _state: StateType;
  _token?: Token;
  _tree?: AstNode;
  _cursor?: AstNode;
  _subParser?: Parser;
  _parentStop?: boolean;
  _collectionOp?: string;

  constructor(
    grammar: Grammar,
    prefix?: string,
    stopMap?: Record<string, StateType>,
  ) {
    this._grammar = grammar;
    this._exprStr = prefix || '';
    this._stopMap = stopMap || {};
    this._state = 'expectOperand';
  }

  addToken(token: Token): StateType | undefined {
    if (this._state == 'complete') {
      throw new Error('Cannot add a new token to a completed Parser');
    }
    const state = states[this._state];
    const startExpr = this._exprStr;
    this._token = token;
    this._exprStr += token.raw;
    if (state.subHandler) {
      if (!this._subParser) this._startSubExp(startExpr);
      const stopState = this._subParser!.addToken(token);
      if (stopState) {
        this._endSubExp(state.subHandler);
        if (this._parentStop) return stopState;
        this._state = stopState;
      }
    } else if (state.tokenTypes && state.tokenTypes[token.type]) {
      const tokenType = state.tokenTypes[token.type]!;
      if (tokenType.handler) tokenType.handler.call(this, token);
      if (tokenType.toState) this._state = tokenType.toState;
    } else if (this._stopMap[token.type]) {
      return this._stopMap[token.type];
    } else {
      this._raiseUnexpected(false);
    }
  }

  addTokens(tokens: Token[]) {
    tokens.forEach(this.addToken, this);
  }

  complete() {
    if (this._cursor && !states[this._state].completable) {
      throw new Error(`Unexpected end of expression: ${this._exprStr}`);
    }
    if (this._subParser) {
      this._endSubExp(states[this._state].subHandler!);
    }
    this._state = 'complete';
    return this._tree!;
  }

  _placeAtCursor(node: AstNode) {
    if (!this._cursor) {
      this._tree = node;
    } else {
      (this._cursor as BinaryNode | UnaryNode | CollectionOpNode | MemberNode).right = node;
      this._setParent(node, this._cursor);
    }
    this._cursor = node;
  }

  _setParent(node: AstNode, parent?: AstNode) {
    Object.defineProperty(node, '_parent', { value: parent, writable: true });
  }

  _placeBeforeCursor(node: AstNode) {
    this._cursor = this._cursor!._parent;
    this._placeAtCursor(node);
  }

  _startSubExp(exprStr: string) {
    let endStates = states[this._state].endStates;
    if (!endStates) {
      this._parentStop = true;
      endStates = this._stopMap;
    }
    this._subParser = new Parser(this._grammar, exprStr, endStates);
  }

  _endSubExp(subHandler: (this: Parser, ast: AstNode) => void) {
    const ast = this._subParser!.complete();
    subHandler.call(this, ast);
    this._subParser = undefined;
  }

  _priority(priority: number, rtl?: boolean) {
    let parent = this._cursor && this._cursor._parent;
    while (parent) {
      const parentPriority = this._getPriority(parent);
      if (rtl ? (parentPriority <= priority) : (parentPriority < priority)) break;
      this._cursor = parent;
      parent = parent._parent;
    }
  }

  _getPriority(ast: AstNode) {
    if (ast.type === 'Binary') {
      return this._grammar.binaryOps[ast.operator].priority;
    }
    if (ast.type === 'Unary') {
      return this._grammar.unaryOps[ast.operator].priority;
    }
    /* istanbul ignore next */
    return 0;
  }

  _raiseUnexpected(condition: any): asserts condition {
    if (!condition) {
      throw new Error(
        `Token ${this._token!.raw} unexpected in expression: ${this._exprStr}`,
      );
    }
  }
}
