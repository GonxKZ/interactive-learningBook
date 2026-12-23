const MILLON = 1_000_000;

// region: dos
function sola() {
  const grande = new Array(MILLON).fill(0);
  const cuantos = grande.length;
  return () => cuantos;
}

function con_vecina() {
  const grande = new Array(MILLON).fill(0);
  const cuantos = grande.length;
  const vecina = () => grande.length;
  vecina();
  return () => cuantos;
}
// endregion

function mide(nombre, crea) {
  globalThis.gc();
  const antes = process.memoryUsage().heapUsed;
  const f = crea();
  globalThis.gc();
  const quedan = process.memoryUsage().heapUsed - antes;
  console.log(`${nombre}: responde ${f()} y quedan ${Math.max(0, Math.round(quedan / 1e6))} millones de bytes`);
}

mide("sola", sola);
mide("con_vecina", con_vecina);
