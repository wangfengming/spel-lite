import type { Grammar, Token } from './types';

export function Tokenizer(grammar: Grammar) {
  let _grammar = grammar;
  let _regexp: RegExp | undefined;

  const tokenize = (str: string) => {
    if (!_regexp) {
      const tokenNames = Object.keys(_grammar.symbols)
        .concat(Object.keys(_grammar.binaryOps))
        .concat(Object.keys(_grammar.unaryOps))
        .concat(Object.keys(_grammar.collectionOps));
      _regexp = createRegexp(tokenNames);
    }
    const elements = str.split(_regexp).filter((i) => i);
    const tokens = getTokens(elements, _grammar);
    return tokens;
  };

  const updateGrammar = (newGrammar: Grammar) => {
    _grammar = newGrammar;
    _regexp = undefined;
  };

  return {
    tokenize,
    updateGrammar,
  };
}

function getTokens(elements: string[], grammar: Grammar) {
  const tokens: Token[] = [];

  elements.forEach((element) => {
    if (/^\s*$/.test(element)) { // is whitespace
      if (tokens.length) tokens[tokens.length - 1].raw += element;
    } else {
      const token = createToken(element, grammar, isPreferUnaryOp(tokens));
      tokens.push(token);
    }
  });

  return tokens;
}

function createToken(element: string, grammar: Grammar, preferUnaryOp: boolean) {
  const token: Token = { type: 'literal', value: element, raw: element };

  if (element[0] == '"' || element[0] == '\'') {
    token.literal = unquote(element);
  } else if (element.match(/^-?(?:(\d*\.\d+)|\d+)$/)) {
    token.literal = parseFloat(element);
  } else if (element === 'true' || element === 'false') {
    token.literal = element === 'true';
  } else if (grammar.symbols[element]) {
    token.type = grammar.symbols[element].type;
  } else if (grammar.binaryOps[element] || grammar.unaryOps[element]) {
    token.type = preferUnaryOp && grammar.unaryOps[element] ? 'unaryOp' : 'binaryOp';
  } else if (grammar.collectionOps[element]) {
    token.type = 'collectionOp';
  } else if (element.match(/^#?[a-zA-Z_$][a-zA-Z\d_$]*$/)) {
    token.type = 'identifier';
    if (element.startsWith('#')) token.variable = element.substring(1);
  } else {
    throw new Error(`Invalid expression token: ${element}`);
  }

  return token;
}

function isPreferUnaryOp(tokens: Token[]) {
  if (!tokens.length) return true;
  const lastTokenType = tokens[tokens.length - 1].type;
  return [
    'openBracket',
    'openCurly',
    'openParen',
    'colon',
    'comma',
    'question',
    'binaryOp',
    'unaryOp',
    'collectionOp',
  ].some((type) => type === lastTokenType);
}

function unquote(str: string) {
  const quote = str[0];
  return str
    .substring(1, str.length - 1)
    .replace(new RegExp('\\\\' + quote, 'g'), quote)
    .replace(/\\\\/g, '\\');
}

function createRegexp(tokenNames: string[]) {
  const preOpRegexElems = [
    // Strings
    /'(?:\\'|[^'])*'/.source,
    /"(?:\\"|[^"])*"/.source,
    // Whitespace
    /\s+/.source,
    // Booleans
    /\btrue\b/.source,
    /\bfalse\b/.source,
  ];
  const postOpRegexElems = [
    // Identifiers
    /#?[a-zA-Z_$][a-zA-Z\d_$]*/.source,
    // Numerics (without negative symbol)
    /\d*\.\d+|\d+/.source,
  ];

  const _tokenNames = tokenNames
    .sort((a, b) => b.length - a.length)
    .map((item) => escapeRegExp(item));

  const regexp = new RegExp(
    `(${preOpRegexElems.join('|')}|${_tokenNames.join('|')}|${postOpRegexElems.join('|')})`,
  );

  return regexp;
}

function escapeRegExp(str: string) {
  let result = str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  if (result.match(/^[a-zA-Z_$][a-zA-Z\d_$]*$/)) result = '\\b' + result + '\\b';
  return result;
}
