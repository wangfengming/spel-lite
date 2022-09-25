import { expect } from 'chai';
import SpelLite from '../src';

// 迁移 spel2js 测试用例，移除了赋值、类型、matches 等不支持的功能。

describe('Spel2js', () => {
  let spel: ReturnType<typeof SpelLite>;
  beforeEach(() => {
    spel = SpelLite();
  });

  describe('primitives', () => {
    it('should evaluate a number', () => {
      //when
      const numberInt = spel.evaluate('123');
      const numberFloat = spel.evaluate('123.4');
      const negativeNumberInt = spel.evaluate('-123');
      const negativeNumberFloat = spel.evaluate('-123.4');

      //then
      expect(numberInt).to.equals(123);
      expect(numberFloat).to.equals(123.4);
      expect(negativeNumberInt).to.equals(-123);
      expect(negativeNumberFloat).to.equals(-123.4);
    });

    it('should evaluate a string', () => {
      //when
      const stringSingle = spel.evaluate('\'hello world!\'');
      const stringDouble = spel.evaluate('"hello world!"');

      //then
      expect(stringSingle).to.equals('hello world!');
      expect(stringDouble).to.equals('hello world!');
    });

    // TODO SpEL 是转义方式不一样？之前的单测是这样 'Hello ''world''!' "Hello ""Hello""!"
    it('should evaluate a string with embedded escaped single quotes', () => {
      //when
      const stringSingle = spel.evaluate('\'hello \\\'world\\\'!\'');
      const stringDouble = spel.evaluate('"hello \'world\'!"');

      //then
      expect(stringSingle).to.equals('hello \'world\'!');
      expect(stringDouble).to.equals('hello \'world\'!');
    });

    it('should evaluate a string with embedded escaped double quotes', () => {
      //when
      const stringSingle = spel.evaluate('\'hello "world"!\'');
      const stringDouble = spel.evaluate('"hello \\"world\\"!"');

      //then
      expect(stringSingle).to.equals('hello "world"!');
      expect(stringDouble).to.equals('hello "world"!');
    });

    it('should evaluate a boolean', () => {
      //when
      const boolTrue = spel.evaluate('true');
      const boolFalse = spel.evaluate('false');

      //then
      expect(boolTrue).to.equals(true);
      expect(boolFalse).to.equals(false);
    });

  });

  describe('lookups', () => {
    let context: any;

    beforeEach(() => {
      context = {
        iAmANumber: 1,
        iAmANestedPropertyName: 'propLookup',
        nested: {
          iAmAString: 'hi',
          reallyNested: {
            iAmTrue: true,
            hi: 'bye',
          },
          propLookup: 'Found!',
        },
      };
    });

    it('should look up a primitive in the context', () => {
      //when
      const number = spel.evaluate('iAmANumber', context);

      //then
      expect(number).to.equals(1);
    });

    it('should look up a nested primitive in the context using dot notation', () => {
      //when
      const string = spel.evaluate('nested.iAmAString', context);

      //then
      expect(string).to.equals('hi');
    });

    it('should look up a doubly nested primitive in the context using dot notation', () => {
      //when
      const bool = spel.evaluate('nested.reallyNested.iAmTrue', context);

      //then
      expect(bool).to.equals(true);
    });

    it('should look up a nested primitive in the context using bracket notation literal', () => {
      //when
      const string = spel.evaluate('nested["iAmAString"]', context);

      //then
      expect(string).to.equals('hi');
    });

    it('should look up a nested primitive in the context using bracket notation', () => {
      //when
      const string = spel.evaluate('nested[iAmANestedPropertyName]', context);

      //then
      expect(string).to.equals('Found!');
    });

    it('should look up a really nested primitive in the context using bracket notation', () => {
      //when
      const string = spel.evaluate('nested.reallyNested[nested.iAmAString]', context);

      //then
      expect(string).to.equals('bye');
    });

    it('should return null instead of throw error when using safe navigation', () => {
      //when
      const willThrow = () => {spel.evaluate('nested.doesNotExist');};
      const willBeNull = spel.evaluate('nested?.doesNotExist', context);

      //then
      expect(willThrow).to.throw();
      expect(willBeNull).to.equals(undefined);
    });
  });

  describe('comparisons', () => {
    it('should evaluate an equality', () => {
      //when
      const comp1 = spel.evaluate('1 == 1');
      const comp2 = spel.evaluate('1 == 2');

      //then
      expect(comp1).to.equals(true);
      expect(comp2).to.equals(false);
    });

    it('should evaluate an equality with lookups', () => {
      //given
      const context = {
        left: 1,
        right: 1,
      };

      //when
      const comp = spel.evaluate('left == right', context);

      //then
      expect(comp).to.equals(true);
    });

    it('should evaluate an inequality (not equal)', () => {
      //when
      const comp1 = spel.evaluate('1 != 2');
      const comp2 = spel.evaluate('1 != 1');

      //then
      expect(comp1).to.equals(true);
      expect(comp2).to.equals(false);
    });

    it('should evaluate an inequality (greater than)', () => {
      //when
      const comp1 = spel.evaluate('2 > 1');
      const comp2 = spel.evaluate('1 > 1');

      //then
      expect(comp1).to.equals(true);
      expect(comp2).to.equals(false);
    });

    it('should evaluate an inequality (greater than or equal to)', () => {
      //when
      const comp1 = spel.evaluate('1 >= 1');
      const comp2 = spel.evaluate('2 >= 1');
      const comp3 = spel.evaluate('1 >= 2');

      //then
      expect(comp1).to.equals(true);
      expect(comp2).to.equals(true);
      expect(comp3).to.equals(false);
    });

    it('should evaluate an inequality (less than)', () => {
      //when
      const comp1 = spel.evaluate('1 < 2');
      const comp2 = spel.evaluate('1 < 1');

      //then
      expect(comp1).to.equals(true);
      expect(comp2).to.equals(false);
    });

    it('should evaluate an inequality (less than or equal to)', () => {
      //when
      const comp1 = spel.evaluate('1 <= 2');
      const comp2 = spel.evaluate('1 <= 2');
      const comp3 = spel.evaluate('2 <= 1');

      //then
      expect(comp1).to.equals(true);
      expect(comp2).to.equals(true);
      expect(comp3).to.equals(false);
    });

    it('should evaluate a complex inequality', () => {
      //when
      const comp = spel.evaluate('"abc".length <= "abcde".length');

      //then
      expect(comp).to.equals(true);
    });
  });

  describe('method invocation', () => {
    const context = {
      funky: () => 'fresh',
      argumentative: (arg: any) => arg,
      name: 'ben',
    };

    it('should look up and invoke a function', () => {
      //when
      const ret = spel.evaluate('funky()', context);

      //then
      expect(ret).to.equals('fresh');
    });

    it('should look up and invoke a function with arguments', () => {
      //when
      const ret = spel.evaluate('argumentative("i disagree!")', context);

      //then
      expect(ret).to.equals('i disagree!');
    });
  });

  describe('locals', () => {
    it('should refer to a local variable', () => {
      //given
      const context = {
          myString: 'global context',
        },
        locals = {
          myString: 'hello world!',
        };

      //when
      const local = spel.evaluate('#myString == "hello world!"', context, locals);

      //then
      expect(local).to.equals(true);
    });

    it('should refer to the root context', () => {
      //given
      const context = {
          myString: 'global context',
        },
        locals = {
          myString: 'hello world!',
        };

      //when
      const root = spel.evaluate('#root', context, locals);

      //then
      expect(root).to.equals(context);
    });

    it('should refer the "this" context', () => {
      //given
      const context = {
          myString: 'global context',
        },
        locals = {
          myString: 'hello world!',
        };

      //when
      const that = spel.evaluate('#this', context, locals);

      //then
      expect(that).to.equals(context);
    });

    it('should call a local function', () => {
      //given
      const context = {};
      const locals = {
        foo: (echo: any) => echo,
      };

      //when
      const result = spel.evaluate('#foo("123") == "123"', context, locals);

      //then
      expect(result).to.equals(true);
    });

  });

  describe('math', () => {
    it('should add 2 numbers', () => {
      //when
      const sum = spel.evaluate('1 + 1');

      //then
      expect(sum).to.equals(2);
    });

    it('should add 3 numbers', () => {
      //when
      const sum = spel.evaluate('1 + 1 + 1');

      //then
      expect(sum).to.equals(3);
    });

    it('should subtract 2 numbers', () => {
      //when
      const difference = spel.evaluate('1 + 1');

      //then
      expect(difference).to.equals(2);
    });

    it('should multiply 2 numbers', () => {
      //when
      const product = spel.evaluate('1 + 1');

      //then
      expect(product).to.equals(2);
    });

    it('should divide 2 numbers', () => {
      //when
      const quotient = spel.evaluate('1 + 1');

      //then
      expect(quotient).to.equals(2);
    });

    it('should find the modulus of 2 numbers', () => {
      //when
      const mod = spel.evaluate('10 % 8');

      //then
      expect(mod).to.equals(2);
    });

    it('should evaluate an exponent', () => {
      //when
      const mod = spel.evaluate('10^2');

      //then
      expect(mod).to.equals(100);
    });

    it('should honor standard order of operations', () => {
      //when
      const math = spel.evaluate('8 + 4 * 6 - 2 * 3 / 2'); //8+(4*6)-(2*3/2) = 29

      //then
      expect(math).to.equals(29);
    });
  });

  describe('ternary', () => {
    it('should return first argument if true', () => {
      //when
      const tern = spel.evaluate('true ? "yes" : "no"');

      //then
      expect(tern).to.equals('yes');
    });

    it('should return second argument if false', () => {
      //when
      const tern = spel.evaluate('false ? "yes" : "no"');

      //then
      expect(tern).to.equals('no');
    });

    it('should return expression if truthy, or ifFalseExpression if null ', () => {
      //when
      const elvisTruthy = spel.evaluate('"Thank you." ?: "Thank you very much."');
      const elvisFalsy = spel.evaluate('null ?: "Thank you very much."');

      //then
      expect(elvisTruthy).to.equals('Thank you.');
      expect(elvisFalsy).to.equals('Thank you very much.');
    });
  });

  describe('complex literals', () => {
    it('should create an array', () => {
      //when
      const arr = spel.evaluate('{1, 2, 3, 4}');

      //then
      expect(arr).to.deep.equals([1, 2, 3, 4]);
    });

    it('should create a map', () => {
      //when
      const map = spel.evaluate('{name:"Nikola",dob:"10-July-1856"}');

      //then
      expect(map).to.deep.equals({ name: 'Nikola', dob: '10-July-1856' });
    });
  });

  describe('unary', () => {
    it('should invert a boolean', () => {
      //when
      const bool = spel.evaluate('!true');

      //then
      expect(bool).to.equals(false);
    });
  });

  describe('logical operators', () => {
    it('should evaluate "and" expressions', () => {
      //when
      const and1 = spel.evaluate('true && true');
      const and2 = spel.evaluate('true && false');
      const and3 = spel.evaluate('false && true');
      const and4 = spel.evaluate('false && false');

      //then
      expect(and1).to.equals(true);
      expect(and2).to.equals(false);
      expect(and3).to.equals(false);
      expect(and4).to.equals(false);
    });

    it('should evaluate "and" expressions', () => {
      //when
      const or1 = spel.evaluate('true || true');
      const or2 = spel.evaluate('true || false');
      const or3 = spel.evaluate('false || true');
      const or4 = spel.evaluate('false || false');

      //then
      expect(or1).to.equals(true);
      expect(or2).to.equals(true);
      expect(or3).to.equals(true);
      expect(or4).to.equals(false);
    });
  });

  describe('selection/projection', () => {
    it('should return a new list based on selection expression', () => {
      //given
      const context = {
        collection: [1, 2, 3, 4, 5, 6],
      };

      //when
      const newCollection = spel.evaluate('collection.?[#this <= 3]', context);

      //then
      expect(newCollection).to.deep.equals([1, 2, 3]);
    });

    it('should return a new map based on selection expression', () => {
      //given
      const context = {
        collection: {
          a: 1,
          b: 2,
          c: 3,
          d: 4,
          e: 5,
        },
      };

      //when
      const newCollection1 = spel.evaluate('collection.?[value <= 3]', context);
      const newCollection2 = spel.evaluate('collection.?[key == "a"]', context);

      //then
      expect(newCollection1).to.deep.equals({ a: 1, b: 2, c: 3 });
      expect(newCollection2).to.deep.equals({ a: 1 });
    });

    it('should return the first element of list or map', () => {
      //given
      const context = {
        list: [1, 2, 3, 4, 5, 6],
        map: {
          a: 1,
          b: 2,
          c: 3,
          d: 4,
          e: 5,
        },
      };

      //when
      const listFirst = spel.evaluate('list.^[#this <= 3]', context);
      const mapFirst = spel.evaluate('map.^[value <= 3]', context);

      //then
      expect(listFirst).to.equals(1);
      expect(mapFirst).to.deep.equals({ a: 1 });
    });

    it('should return the last element of list or map', () => {
      //given
      const context = {
        list: [1, 2, 3, 4, 5, 6],
        map: {
          a: 1,
          b: 2,
          c: 3,
          d: 4,
          e: 5,
        },
      };

      //when
      const listFirst = spel.evaluate('list.$[#this <= 3]', context);
      const mapFirst = spel.evaluate('map.$[value <= 3]', context);

      //then
      expect(listFirst).to.equals(3);
      expect(mapFirst).to.deep.equals({ c: 3 });
    });

    it('should return a list of projected values from a list of objects', () => {
      //given
      const context = {
        list: [
          {
            name: 'Ben',
          },
          {
            name: 'Kris',
          },
          {
            name: 'Ansy',
          },
        ],
      };

      //when
      const names = spel.evaluate('list.![name]', context);

      //then
      expect(names).to.deep.equals(['Ben', 'Kris', 'Ansy']);
    });

    it('should return a list of entries from a map (not quite like in Java because key must be a string)', () => {
      //given
      const context = {
        map: {
          ben: {
            hometown: 'Newton',
          },
          kris: {
            hometown: 'Peabody',
          },
          ansy: {
            hometown: 'Brockton',
          },
        },
      };

      //when
      const hometowns = spel.evaluate('map.![value.hometown]', context);

      //then
      expect(hometowns).to.deep.equals(['Newton', 'Peabody', 'Brockton']);
    });
  });
});
