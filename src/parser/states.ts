import type { State, StateType } from '../types';
import { handlers, subHandlers } from './handlers';

export const states: Record<StateType, State> = {
  expectOperand: {
    tokenTypes: {
      literal: { toState: 'expectBinOp', handler: handlers.literal },
      identifier: { toState: 'expectBinOp', handler: handlers.identifier },
      unaryOp: { handler: handlers.unaryOp },
      openParen: { toState: 'subExp' },
      openCurly: { toState: 'collectionVal', handler: handlers.collectionStart },
    },
  },
  expectBinOp: {
    tokenTypes: {
      binaryOp: { toState: 'expectOperand', handler: handlers.binaryOp },
      openBracket: { toState: 'member' },
      collectionOp: { toState: 'collectionOp', handler: handlers.collectionOp },
      question: { toState: 'ternaryMid', handler: handlers.ternaryStart },
      openParen: { toState: 'argVal', handler: handlers.functionCall },
    },
    completable: true,
  },
  argVal: {
    subHandler: subHandlers.argVal,
    endStates: {
      comma: 'argVal',
      closeParen: 'expectBinOp',
    },
  },
  member: {
    subHandler: subHandlers.member,
    endStates: {
      closeBracket: 'expectBinOp',
    },
  },
  collectionOp: {
    subHandler: subHandlers.collectionOp,
    endStates: {
      closeBracket: 'expectBinOp',
    },
  },
  subExp: {
    subHandler: subHandlers.subExp,
    endStates: {
      closeParen: 'expectBinOp',
    },
  },
  collectionVal: {
    subHandler: subHandlers.collectionVal,
    endStates: {
      colon: 'collectionVal',
      comma: 'collectionVal',
      closeCurly: 'expectBinOp',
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
