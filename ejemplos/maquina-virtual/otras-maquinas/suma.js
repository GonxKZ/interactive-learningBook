function suma(n) {
  let s = 0;
  for (let i = 0; i < n; i++) s = s + i * i;
  return s;
}
console.log(suma(1000));
