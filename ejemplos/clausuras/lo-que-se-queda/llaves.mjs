const MILLON = 1_000_000;

// region: llaves
function con_llaves() {
  let cuantos;
  {
    const grande = new Array(MILLON).fill(0);
    cuantos = grande.length;
    const vecina = () => grande.length;
    vecina();
  }
  return () => cuantos;
}
// endregion

globalThis.gc();
const antes = process.memoryUsage().heapUsed;
const f = con_llaves();
globalThis.gc();
const quedan = process.memoryUsage().heapUsed - antes;
console.log(`con_llaves: responde ${f()} y quedan ${Math.max(0, Math.round(quedan / 1e6))} millones de bytes`);
