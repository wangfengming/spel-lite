import type { Parser } from './parser';

export interface SymbolGrammar {
  type:
    | 'openBracket'
    | 'closeBracket'
    | 'openCurly'
    | 'closeCurly'
    | 'openParen'
    | 'closeParen'
    | 'colon'
    | 'comma'
    | 'question';
}

export interface BinaryOpGrammar {
  priority: number;
  rtl?: boolean;
  delay?: false;
  fn: (left: any, right: any) => any;
}

export interface DelayBinaryOpGrammar {
  priority: number;
  rtl?: boolean;
  delay: true;
  fn: (left: any, right: () => any) => any;
}

export interface UnaryOpGrammar {
  priority: number;
  fn: (left: any) => any;
}

export interface CollectionOpGrammar {
  list: (collection: any[], by: (item: any) => any) => any;
  map: (collection: Record<string, any>, by: (item: { key: string; value: any }) => any) => any;
}

export interface Grammar {
  symbols: Record<string, SymbolGrammar>;
  unaryOps: Record<string, UnaryOpGrammar>;
  binaryOps: Record<string, BinaryOpGrammar | DelayBinaryOpGrammar>;
  collectionOps: Record<string, CollectionOpGrammar>;
}

export type TokenType =
  | 'openBracket'
  | 'closeBracket'
  | 'openCurly'
  | 'closeCurly'
  | 'openParen'
  | 'closeParen'
  | 'colon'
  | 'comma'
  | 'question'
  | 'binaryOp'
  | 'unaryOp'
  | 'collectionOp'
  | 'identifier'
  | 'literal';

export interface Token {
  type: TokenType;
  value: string;
  raw: string;
  // for literal token.
  literal?: string | number | boolean;
  // for identifier token. 如果是 #variableName，则 root=variableName
  variable?: string;
}

export type AstNode =
  | LiteralNode
  | IdentifierNode
  | UnaryNode
  | BinaryNode
  | CollectionOpNode
  | MemberNode
  | CollectionNode
  | ConditionalNode
  | FunctionCallNode;

interface AstNodeBase {
  type: AstNodeType;
  _parent?: AstNode;
}

export type AstNodeType =
  | 'Literal'
  | 'Identifier'
  | 'Binary'
  | 'Unary'
  | 'CollectionOp'
  | 'Member'
  | 'Collection'
  | 'Conditional'
  | 'FunctionCall';

export interface LiteralNode extends AstNodeBase {
  type: 'Literal';
  value: string | number | boolean;
}

export interface IdentifierNode extends AstNodeBase {
  type: 'Identifier';
  // 是否为 #variableName 形式
  hash?: boolean;
  value: string;
}

export interface BinaryNode extends AstNodeBase {
  type: 'Binary';
  operator: string;
  left: AstNode;
  right: AstNode;
}

export interface UnaryNode extends AstNodeBase {
  type: 'Unary';
  operator: string;
  right: AstNode;
}

export interface CollectionOpNode extends AstNodeBase {
  type: 'CollectionOp';
  operator: string;
  left: AstNode;
  right: AstNode;
}

export interface MemberNode extends AstNodeBase {
  type: 'Member';
  left: AstNode;
  right: AstNode;
}

export interface CollectionNode extends AstNodeBase {
  type: 'Collection';
  cType: 'Map' | 'List';
  empty?: boolean;
  entries: { key?: string; value: AstNode }[];
}

export interface ConditionalNode extends AstNodeBase {
  type: 'Conditional';
  test: AstNode;
  consequent?: AstNode;
  alternate: AstNode;
}

export interface FunctionCallNode extends AstNodeBase {
  type: 'FunctionCall';
  func: AstNode;
  args: AstNode[];
}

export type StateType =
  | 'expectOperand'
  | 'expectBinOp'
  | 'member'
  | 'collectionOp'
  | 'subExp'
  | 'argVal'
  | 'collectionVal'
  | 'ternaryMid'
  | 'ternaryEnd'
  | 'complete';

export interface State {
  tokenTypes?: Partial<Record<TokenType, StateTypeOpts>>;
  completable?: boolean;
  subHandler?: (this: Parser, ast: AstNode) => void;
  endStates?: Partial<Record<TokenType, StateType>>;
}

export interface StateTypeOpts {
  toState?: StateType;
  handler?: (this: Parser, token: Token) => void;
}
