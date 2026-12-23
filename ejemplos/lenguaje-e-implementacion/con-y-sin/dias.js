// region: bucle
function dias(n) {
  let s = 0;
  for (let i = 0; i < n; i += 1) s += i % 7;
  return s;
}
// endregion

// Lo que gasta el proceso en todos sus hilos, también en el que compila.
const gastado = () => {
  const { user, system } = process.cpuUsage();
  return user + system;
};
const antes = gastado();
const s = dias(Number(process.argv[2]));
console.log(gastado() - antes, s);
