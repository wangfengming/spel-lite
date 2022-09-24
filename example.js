const Spel = require('./lib').default;
const spel = Spel();

const variables = {
  name: { first: 'AAA', last: 'aaa' },
  assoc: [
    { first: 'BBB', last: 'bbb' },
    { first: 'CCC', last: 'ccc' },
    { first: 'DDD', last: 'ddd' },
  ],
  age: 36,
};

let res;

// 运算
res = spel.evaluate('age * (3 - 1)', variables);
console.log(res); // Output: 72

// 拼接
res = spel.evaluate('name.first + " " + name["la" + "st"]', variables);
console.log(res); // Output: AAA aaa

// 计算
res = spel.evaluate('assoc[0].first == "BBB" && assoc[1].first == "CCC"', variables);
console.log(res); // Output: true

// 三元表达式
res = spel.evaluate('age > 62 ? "retired" : "working"', variables);
console.log(res); // Output: working

// 新增三元表达式：字符串忽略大小写比较
spel.addBinaryOps({
  '_=': {
    priority: 30,
    fn: (left, right) => left.toLowerCase() === right.toLowerCase(),
  },
});
res = spel.evaluate('"HELLO" _= "Hello"');
console.log(res); // Output: true
