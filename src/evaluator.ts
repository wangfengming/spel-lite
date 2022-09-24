import type {
  AstNode,
  LiteralNode,
  IdentifierNode,
  UnaryExpressionNode,
  BinaryExpressionNode,
  IndexExpressionNode,
  ArrayLiteralNode,
  InlineCollectionNode,
  ConditionalExpressionNode,
  FunctionCallNode,
  LambdaNode,
  Grammar,
} from './types';

export function Evaluator(grammar: Grammar, context?: any) {
  const handlers = {
    Literal: (ast: LiteralNode) => ast.value,
    Identifier: (ast: IdentifierNode) => context != null ? context[ast.value] : undefined,
    UnaryExpression: (ast: UnaryExpressionNode) => {
      return grammar.unaryOps[ast.operator].fn(evaluate(ast.right));
    },
    BinaryExpression: (ast: BinaryExpressionNode) => {
      const binaryOp = grammar.binaryOps[ast.operator];
      return binaryOp.delay
        ? binaryOp.fn(evaluate(ast.left), () => evaluate(ast.right))
        : binaryOp.fn(evaluate(ast.left), evaluate(ast.right));
    },
    IndexExpression: (ast: IndexExpressionNode) => {
      const left = evaluate(ast.left);
      if (left == null) return undefined;
      const key = evaluate(ast.right);
      if (Array.isArray(left) && key < 0) {
        return left[left.length + key];
      }
      return left[key];
    },
    ArrayLiteral: (ast: ArrayLiteralNode) => ast.value.map((item) => evaluate(item)),
    Collection: (ast: InlineCollectionNode) => {
      if (ast.cType === 'List') {
        return ast.entries.map((item) => evaluate(item.value));
      }
      const result: any = {};
      ast.entries.forEach((entry) => {
        result[entry.key!] = evaluate(entry.value);
      });
      return result;
    },
    ConditionalExpression: (ast: ConditionalExpressionNode) => {
      const test = evaluate(ast.test);
      return test
        ? (ast.consequent ? evaluate(ast.consequent) : test)
        : evaluate(ast.alternate);
    },
    FunctionCall: (ast: FunctionCallNode) => {
      const fn = ast.expr
        ? evaluate(ast.expr)
        : grammar.transforms[ast.name!];
      if (typeof fn !== 'function') {
        throw new Error(`${fn} is not a function`);
      }
      const args = ast.args.map((item) => evaluate(item));
      return fn(...args);
    },
    Lambda: (ast: LambdaNode) => {
      return (..._args: any[]) => {
        const newContext = { ...context };
        _args.forEach((arg, index) => {
          newContext[`@${index}`] = arg;
        });
        newContext['@'] = _args[0];
        const evaluator = Evaluator(grammar, newContext);
        return evaluator.evaluate(ast.expr);
      };
    },
  };

  const evaluate = <T = any>(ast: AstNode): T => {
    return handlers[ast.type](ast as any);
  };

  return { evaluate };
}
