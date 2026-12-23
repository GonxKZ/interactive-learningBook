function contador() {
  let n = 0;
  return () => {
    n = n + 1;
    return n;
  };
}
const a = contador();
const b = contador();
a();
a();
console.log(`a: ${a()}, b: ${b()}`);
