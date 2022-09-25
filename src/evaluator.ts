import type {
  AstNode,
  LiteralNode,
  IdentifierNode,
  UnaryNode,
  BinaryNode,
  MemberNode,
  CollectionNode,
  CollectionOpNode,
  ConditionalNode,
  FunctionCallNode,
  Grammar,
} from './types';

export function Evaluator(grammar: Grammar, context?: any, variables?: any, rootContext = context) {
  const handlers = {
    Literal: (ast: LiteralNode) => ast.value,
    Identifier: (ast: IdentifierNode) => {
      if (ast.hash) {
        if (ast.value === 'root') return rootContext;
        if (ast.value === 'this') return context;
        // #variableName 从 variables 取值
        return variables != null ? variables[ast.value] : undefined;
      }
      // 非 #variableName 从 context 取值
      return context != null ? context[ast.value] : undefined;
    },
    Unary: (ast: UnaryNode) => {
      return grammar.unaryOps[ast.operator].fn(evaluate(ast.right));
    },
    Binary: (ast: BinaryNode) => {
      const binaryOp = grammar.binaryOps[ast.operator];
      return binaryOp.delay
        ? binaryOp.fn(evaluate(ast.left), () => evaluate(ast.right))
        : binaryOp.fn(evaluate(ast.left), evaluate(ast.right));
    },
    CollectionOp: (ast: CollectionOpNode) => {
      const collection = evaluate(ast.left);
      if (!collection) return;
      const collectionOp = grammar.collectionOps[ast.operator];
      const fn = Array.isArray(collection) ? collectionOp.list : collectionOp.map;
      return fn(collection, (newContext) => {
        // 生成新的变量上下文。newContext 是数组的每一项，或者 map 的 entry。
        const evaluator = Evaluator(grammar, newContext, variables, rootContext);
        return evaluator.evaluate(ast.right);
      });
    },
    Member: (ast: MemberNode) => {
      const left = evaluate(ast.left);
      if (left == null) return undefined;
      const key = evaluate(ast.right);
      if (Array.isArray(left) && key < 0) {
        return left[left.length + key];
      }
      return left[key];
    },
    Collection: (ast: CollectionNode) => {
      if (ast.cType === 'List') {
        return ast.entries.map((item) => evaluate(item.value));
      }
      const result: any = {};
      ast.entries.forEach((entry) => {
        result[entry.key!] = evaluate(entry.value);
      });
      return result;
    },
    Conditional: (ast: ConditionalNode) => {
      const test = evaluate(ast.test);
      return test
        ? (ast.consequent ? evaluate(ast.consequent) : test)
        : evaluate(ast.alternate);
    },
    FunctionCall: (ast: FunctionCallNode) => {
      const fn = evaluate(ast.func);
      if (typeof fn !== 'function') {
        throw new Error(`${fn} is not a function`);
      }
      const args = ast.args.map((item) => evaluate(item));
      return fn(...args);
    },
  };

  const evaluate = <T = any>(ast: AstNode): T => {
    return handlers[ast.type](ast as any);
  };

  return { evaluate };
}
