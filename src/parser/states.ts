import type { State, StateType } from '../types';
import { handlers, subHandlers } from './handlers';

export const states: Record<StateType, State> = {
  expectOperand: {
    tokenTypes: {
      literal: { toState: 'expectBinOp', handler: handlers.literal },
      identifier: { toState: 'expectBinOp', handler: handlers.identifier },
      unaryOp: { handler: handlers.unaryOp },
      openParen: { toState: 'subExpression' },
      openCurly: { toState: 'expectObjKey', handler: handlers.objStart },
      openBracket: { toState: 'arrayVal', handler: handlers.arrayStart },
    },
  },
  expectBinOp: {
    tokenTypes: {
      binaryOp: { toState: 'expectOperand', handler: handlers.binaryOp },
      openBracket: { toState: 'index' },
      pipe: { toState: 'expectTransform' },
      question: { toState: 'ternaryMid', handler: handlers.ternaryStart },
      openParen: { toState: 'argVal', handler: handlers.functionCall },
    },
    completable: true,
  },
  expectObjKey: {
    tokenTypes: {
      identifier: { toState: 'expectKeyValSep', handler: handlers.objKey },
      openBracket: { toState: 'objKey' },
      closeCurly: { toState: 'expectBinOp' },
    },
  },
  expectKeyValSep: {
    tokenTypes: {
      colon: { toState: 'objVal' },
    },
  },
  expectTransform: {
    tokenTypes: {
      identifier: { toState: 'postTransform', handler: handlers.transform },
      openParen: { toState: 'exprTransform', handler: handlers.transform },
    },
  },
  postTransform: {
    tokenTypes: {
      openParen: { toState: 'argVal' },
      binaryOp: { toState: 'expectOperand', handler: handlers.binaryOp },
      openBracket: { toState: 'index' },
      pipe: { toState: 'expectTransform' },
      question: { toState: 'ternaryMid', handler: handlers.ternaryStart },
    },
    completable: true,
  },
  exprTransform: {
    subHandler: subHandlers.exprTransform,
    endStates: {
      closeParen: 'postTransform',
    },
  },
  argVal: {
    subHandler: subHandlers.argVal,
    endStates: {
      comma: 'argVal',
      closeParen: 'expectBinOp',
    },
  },
  index: {
    subHandler: subHandlers.index,
    endStates: {
      closeBracket: 'expectBinOp',
    },
  },
  subExpression: {
    subHandler: subHandlers.subExpression,
    endStates: {
      closeParen: 'expectBinOp',
    },
  },
  objKey: {
    subHandler: subHandlers.objKey,
    endStates: {
      closeBracket: 'expectKeyValSep',
    },
  },
  objVal: {
    subHandler: subHandlers.objVal,
    endStates: {
      comma: 'expectObjKey',
      closeCurly: 'expectBinOp',
    },
  },
  arrayVal: {
    subHandler: subHandlers.arrayVal,
    endStates: {
      comma: 'arrayVal',
      closeBracket: 'expectBinOp',
    },
  },
  ternaryMid: {
    subHandler: subHandlers.ternaryMid,
    endStates: {
      colon: 'ternaryEnd',
    },
  },
  ternaryEnd: {
    subHandler: subHandlers.ternaryEnd,
    completable: true,
  },
  complete: {},
};
