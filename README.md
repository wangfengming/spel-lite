# SpelLite

简单的表达式解析，简版 [SpEL](https://docs.spring.io/spring-framework/docs/current/reference/html/core.html#expressions)

> SpelLite is a fork of [Jexl](https://github.com/TomFrost/Jexl).

## 快速开始

```javascript
import Spel from 'spel-lite';

const spel = Spel();

spel.evaluate('1+x', { x: 2 });

const exp = spel.compile('1+x');
exp.evalute({ x: 2 });
```

调用方式是 `spel.evalute(表达式, 变量上下文)` 或 `spel.compile(表达式).evalute(变量上下文)`

## 示例

```javascript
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
```

## 安装

```bash
yarn add spel-lite
```

## 参考

> 注意：
>
> - 文档中标记 **spel-lite 不支持** 的表示 spel 有的功能而 spel-lite 没有的功能。
> - 文档中标记 **spel-lite 额外支持** 的表示 spel-lite 有的功能而 spel 没有的功能，为保证互通性，请不要使用。

### 常量表达式 Literal

支持 `string` `number` `boolean` 常量。

- **spel-lite 不支持**，科学计数法数字。
- **spel-lite 不支持**，十六进制。
- **没有** `null`/`undefined`, 但是可以在表达式中写 `null`/`undefined`，会视为未定义的变量，结果为 `undefined`。

### 属性访问 Properties and Indexers

支持形如 `a.b.c` `a['b'].c` `a.b[0][1]` 等等。

- **spel-lite 额外支持**，`a[-1]` 表示 `a[a.length - 1]`。
- **spel-lite 额外支持**，`null['x']`/`null[1]` 等方式调用不会报错，而是返回 `undefined`。

### 安全属性访问 Safe Navigation Operator

`?.` 可以在访问变量时，避免 `NullPointerException`。

> **注意**，spel 中的 `?.` 不等同于 js 的可选链。`a?.b.c` 中如果 `a` 为 `null`，
> 在 js 上返回 `undefined`，但是在 spel 上会抛出 `NullPointerException`
> ，需要写成 `a?.b?.c`。同时 spel 不支持 `?.()` `?.[]` 这两种语法。

### 内联列表 Inline Lists

使用 `{}` 可以定义数组。如 `{1,2,3,4}` 计算结果为 `[1,2,3,4]`。`{}` 为空数组 `[]`。

> (奇葩的 spel 语法 😒，不用 `[]` 表示数组)

- **spel-lite 不支持**，spel 的内联列表在表达式都是常量时会复用对象。spel-lite 没有做这个优化。

### 内联对象 Inline Maps

使用 `{key: value}` 可以定义对象。如 `{name:'Nikola',dob:'10-July-1856'}`。`{:}` 为空对象 `{}`。

- **spel-lite 不支持**，spel 的内联对象在表达式都是常量时会复用对象。spel-lite 没有做这个优化。
- **注意**，`{}` 表示空数组 `[]` 而不是空对象 `{}`；因此空对象需要用 `{:}`。(奇葩的 spel 语法 😒)

### 方法调用 Methods

支持方法调用，如：

```javascript
const context = {
  repeat: (s, n) => s.repeat(n),
}
spel.evaluate('repeat("a", 10)', context);
// => 'aaaaaaaaaa'
```

- 需要注意，方法需要定义在 `变量上下文` 中。

- 为保证互通性，不要调用宿主语言中的属性，
  如表达式 `'a'.repeat(10)` 中 `repeat` 在 js 中属于字符串的方法，因此在 spel-lite 中可以符合预期调用；
  而在低版本 java 中不存在 `repeat` 方法，因此在 spel 中调用将抛出异常。

### 操作符

#### 一元操作符

| 操作符 | 符号  |
|-----|:---:|
| 取反  | `!` |
| `+` | `+` |
| `-  | `-` |

#### 二元操作符

| 操作符          |      符号      |
|--------------|:------------:|
| 加，拼接字符串、拼接数组 |     `+`      |
| 减            |     `-`      |
| 乘            |     `*`      |
| 除            |     `/`      |
| 整除           |     `//`     |
| 取模           |     `%`      |
| 指数           |     `^`      |
| 逻辑与          |     `&&`     |
| 逻辑或          | &#124;&#124; |

- **spel-lite 额外支持**，`+` 支持数组拼接，如 `{1,2}+{3,4}` 结果为 `[1,2,3,4]`。

#### 比较

| 操作符        |  符号  |
|------------|:----:|
| 相等         | `==` |
| 不等         | `!=` |
| 大于         | `>`  |
| 大于等于       | `>=` |
| 小于         | `<`  |
| 小于等于       | `<=` |
| 判断元组是否在数组中 | `in` |

- **注意**，使用 `==`，`!=` 时，`null` `undefined` 认为是相等，其他情况相当于使用 `===` `!==`。
- **spel-lite 额外支持**，`in` 操作符，相当于 `includes`。

#### 三元表达式

如 `a ? b : c`。同时 `a ?: b` 相当于 js 的 `a || b`。

### 变量上下文 Variables

您可以使用 `variableName` 语法来引用表达式中的变量。

### **不支持** 的功能点

- 科学计数法数字。
- 十六进制。
- `null`。spel-lite 将任何未定义的变量视为 `undefined`，同时如果 **变量上下文** 中给的值就是 `null` 计算结果也可以是 `null`。
- Inline List / Inline Map 如果内容是固定的字面值常量组件，则会优化为常量，而不会每次新建。但是 spel-lite 没有做这个优化。
- 数组构造 Array Construction。如 `new int[]{1,2,3}`。
- `instanceof` `matches`。
- 赋值运算符 `=`。spel-lite 是只读的。
- 类型 Types。如 `T(java.util.Date)`。
- 构造函数 Constructors。如 `new org.spring.samples.spel.inventor.Inventor('Albert Einstein', 'German')`。
- Bean References。如 `@something`。
- Expression templating。如 `number is #{value}`。

### **额外支持** 的功能点

- `a[-1]` 表示 `a[a.length - 1]`。
- `null['x']`/`null[1]` 等方式调用不会报错，而是返回 `undefined`
- `+` 支持数组拼接，如 `{1,2}+{3,4}` 结果为 `[1,2,3,4]`。
- `in` 操作符，相当于 `includes`。

TODO：Collection Selection / Collection Projection / 变量用 #

### API

#### Spel

```javascript
const spel = Spel()
```

#### evaluate

```typescript
evaluate: (exp: string, context?: any) => any
```

#### compile

```typescript
compile: (exp: string) => {
  evaluate: (context?: any) => any;
}
```

#### addBinaryOps

```typescript
addBinaryOps: (binaryOps: Record<string, {
  priority: number;
  fn: (left: any, right: any) => any;
}>) => void
```

在 spel 实例中新增二元操作符。二元运算符是一种同时考虑其 `left` 值和 `right` 值以计算结果的运算符，比如 `+`、`==`。
`priority` 决定了操作符的优先级。

内置的操作符优先级如下 (参考源码 `src/grammar.ts`).

| 优先级 |           符号           | 操作符        |
|:---:|:----------------------:|------------|
| 10  |      &#124;&#124;      | 逻辑或        |
| 20  |          `&&`          | 逻辑与        |
| 30  |       `==`  `!=`       | 相等         |
| 40  | `<=` `<` `>=` `>` `in` | 比较         |
| 50  |        `+` `-`         | 加、减、拼接     |
| 60  |    `*` `/` `//` `%`    | 乘、除、整除、取余数 |
| 70  |          `^`           | 指数         |
| 90  |      `!` `+` `-`       | 一元操作符      |
| 100 |     `[]` `.` `?.`      | 成员访问       |

#### addUnaryOps

```typescript
addUnaryOps: (unaryOps: Record<string, {
  priority: number;
  fn: (left: any) => any;
}>) => void
```

在 spel 实例中新增一元操作符。一元运算符是一种只考虑其 `right` 值以计算结果的运算符，比如 `+`、`-`、`!`。
`priority` 决定了操作符的优先级。

#### removeOp

```typescript
removeOp: (operator: string) => void
```

移除操作符。
