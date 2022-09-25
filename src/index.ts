import type { BinaryOpGrammar, CollectionOpGrammar, DelayBinaryOpGrammar, UnaryOpGrammar } from './types';
import { getGrammar } from './grammar';
import { Tokenizer } from './tokenizer';
import { Parser } from './parser';
import { Evaluator } from './evaluator';
import { assign } from './utils';

export type { BinaryOpGrammar, DelayBinaryOpGrammar, UnaryOpGrammar } from './types';

export default function SpelLite() {
  let grammar = getGrammar();
  let tokenizer = Tokenizer(grammar);

  const compile = <T = any>(exp: string) => {
    const _grammar = grammar;
    const tokens = tokenizer.tokenize(exp);
    const parser = new Parser(_grammar);
    parser.addTokens(tokens);
    const ast = parser.complete();
    const evaluate = (context?: any, variables?: any): T => {
      const evaluator = Evaluator(_grammar, context, variables, context);
      return evaluator.evaluate(ast);
    };
    return { ast, evaluate };
  };

  const evaluate = <T = any>(exp: string, context?: any, variables?: any) => {
    return compile<T>(exp).evaluate(context, variables);
  };

  const addBinaryOps = (binaryOps: Record<string, BinaryOpGrammar | DelayBinaryOpGrammar>) => {
    assign(grammar.binaryOps, binaryOps);
    tokenizer.updateGrammar(grammar);
  };

  const addUnaryOps = (unaryOps: Record<string, UnaryOpGrammar>) => {
    assign(grammar.unaryOps, unaryOps);
    tokenizer.updateGrammar(grammar);
  };

  const addCollectionOps = (collectionOps: Record<string, CollectionOpGrammar>) => {
    assign(grammar.collectionOps, collectionOps);
    tokenizer.updateGrammar(grammar);
  };

  const removeOp = (operator: string) => {
    if (grammar.binaryOps[operator] || grammar.unaryOps[operator] || grammar.collectionOps[operator]) {
      delete grammar.unaryOps[operator];
      delete grammar.binaryOps[operator];
      delete grammar.collectionOps[operator];
      tokenizer.updateGrammar(grammar);
    }
  };

  return {
    compile,
    evaluate,
    addBinaryOps,
    addUnaryOps,
    removeOp,
    addCollectionOps,
  };
}

export { mapToEntries, entriesToMap } from './utils';
