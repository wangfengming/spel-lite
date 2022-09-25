import type { Grammar } from './types';
import { entriesToMap, findLast, mapToEntries } from './utils';

/**
 * priority:
 * see: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/Operator_Precedence
 *
 * 10 || (logic or)
 * 20 && (logic and)
 * 30 == != (equality)
 * 40 <= < >= > in (compare)
 * 50 + - (add sub)
 * 60 * / // % (mul div rem)
 * 70 ^ (pow)
 * 90 ! + - (unary)
 * 100 [] . () .?[] .![] (member access/function call/collection op)
 */

export const MEMBER_PRIORITY = 100;
export const COLLECTION_OP_PRIORITY = 100;
export const FUNCTION_CALL_PRIORITY = 100;

export const getGrammar = (): Grammar => ({
  symbols: {
    '[': { type: 'openBracket' },
    ']': { type: 'closeBracket' },
    '{': { type: 'openCurly' },
    '}': { type: 'closeCurly' },
    ':': { type: 'colon' },
    ',': { type: 'comma' },
    '(': { type: 'openParen' },
    ')': { type: 'closeParen' },
    '?': { type: 'question' },
  },
  binaryOps: {
    '.': {
      priority: 100,
      delay: true,
      fn: (left, right) => {
        if (left == null) throw new Error('NullPointerException');
        return left[right()];
      },
    },
    /**
     * spel 的 Safe Navigation Operator。需要注意这和 js 的可选链不同。
     * a?.b.c 如果 a 为 null，在 js 上返回 undefined，但是在 spel 上抛出 NullPointerException
     * 需要写成 a?.b?.c。
     * 同时 spel 不支持 ?.() ?.[] 这两个语法。
     */
    '?.': {
      priority: 100,
      delay: true,
      fn: (left, right) => left != null ? left[right()] : undefined,
    },
    '+': {
      priority: 50,
      fn: (left, right) => {
        if (Array.isArray(left)) return left.concat(right);
        return left + right;
      },
    },
    '-': {
      priority: 50,
      fn: (left, right) => left - right,
    },
    '*': {
      priority: 60,
      fn: (left, right) => left * right,
    },
    '/': {
      priority: 60,
      fn: (left, right) => left / right,
    },
    '//': {
      priority: 60,
      fn: (left, right) => Math.floor(left / right),
    },
    '%': {
      priority: 60,
      fn: (left, right) => left % right,
    },
    '^': {
      priority: 70,
      rtl: true,
      fn: (left, right) => Math.pow(left, right),
    },
    '==': {
      priority: 30,
      fn: (left, right) => (left === right || (left == null && right == null)),
    },
    '!=': {
      priority: 30,
      fn: (left, right) => (left !== right) && !(left == null && right == null),
    },
    '>': {
      priority: 40,
      fn: (left, right) => left > right,
    },
    '>=': {
      priority: 40,
      fn: (left, right) => left >= right,
    },
    '<': {
      priority: 40,
      fn: (left, right) => left < right,
    },
    '<=': {
      priority: 40,
      fn: (left, right) => left <= right,
    },
    '&&': {
      priority: 20,
      delay: true,
      fn: (left, right) => left && right(),
    },
    '||': {
      priority: 10,
      delay: true,
      fn: (left, right) => left || right(),
    },
    in: {
      priority: 40,
      fn: (left, right) => {
        if (typeof right === 'string') {
          return right.indexOf(left) !== -1;
        }
        if (Array.isArray(right)) {
          return right.some((i) => i === left);
        }
        return false;
      },
    },
  },
  unaryOps: {
    '!': {
      priority: 90,
      fn: (right) => !right,
    },
    '-': {
      priority: 90,
      fn: (right) => -right || 0,
    },
    '+': {
      priority: 90,
      fn: (right) => +right || 0,
    },
  },
  collectionOps: {
    '.?[': {
      list: (collection, by) => collection.filter(by),
      map: (collection, by) => entriesToMap(mapToEntries(collection).filter(by)),
    },
    '.^[': {
      list: (collection, by) => collection.find(by),
      map: (collection, by) => entriesToMap(mapToEntries(collection).find(by)),
    },
    '.$[': {
      list: (collection, by) => findLast(collection, by),
      map: (collection, by) => entriesToMap(findLast(mapToEntries(collection), by)),
    },
    '.![': {
      list: (collection, by) => collection.map(by),
      map: (collection, by) => mapToEntries(collection).map(by),
    },
  },
});
