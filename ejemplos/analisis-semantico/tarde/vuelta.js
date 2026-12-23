let f = (n) => n;
f = (n) => f(n) + 1;
console.log(f(1));
