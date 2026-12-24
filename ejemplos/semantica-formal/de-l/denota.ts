// Lo que significa un bucle «mientras», sacado de sus aproximaciones.

// region: denota
/** Un significado es una función. Da `undefined` donde no hay resultado. */
type Estado = { x: number; pasos: number };
type Significado = (s: Estado) => Estado | undefined;

const nada: Significado = () => undefined;
const cuerpo: Significado = ({ x, pasos }) => ({
  x: x - 2,
  pasos: pasos + 1,
});

/** mientras x != 0 { x = x - 2; pasos = pasos + 1; } */
const unaVueltaMas =
  (elResto: Significado): Significado =>
  (s) => {
    if (s.x === 0) return s;
    const despues = cuerpo(s);
    return despues && elResto(despues);
  };
// endregion

const casos = [0, 1, 2, 3, 4, 5, 6, 7, 8];
const fila = (dice: string, celdas: (number | string)[]) =>
  console.log(
    `${dice.padEnd(12)}${celdas.map((c) => `${c}`.padStart(3)).join('')}`,
  );
fila('x', casos);
// region: aproxima
let f = nada;
for (let k = 0; k <= 5; k += 1) {
  fila(
    `f${k}`,
    casos.map((x) => f({ x, pasos: 0 })?.pasos ?? '·'),
  );
  f = unaVueltaMas(f);
}
// endregion
