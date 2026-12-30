// Las leyes de la aritmética, con números de 0 a 3 y tres maneras de desbordar.
type Numero = number | undefined; // sin número, cuando el resultado no existe
const MAX = 3;

// region: maneras
const MANERAS: Record<string, (n: number) => Numero> = {
  estricta: (n) => (n < 0 || n > MAX ? undefined : n),
  'con tope': (n) => Math.min(Math.max(n, 0), MAX),
  modular: (n) => (n + MAX + 1) % (MAX + 1),
};
// endregion

type Cuenta = (a: Numero, b: Numero) => Numero;
type Ley = [
  escrita: string,
  lados: (
    mas: Cuenta,
    menos: Cuenta,
    por: Cuenta,
    x: number,
    y: number,
    z: number,
  ) => [Numero, Numero],
];
const LEYES: Ley[] = [
  ['x + y == y + x', (mas, _, __, x, y) => [mas(x, y), mas(y, x)]],
  ['x * y == y * x', (_, __, por, x, y) => [por(x, y), por(y, x)]],
  [
    '(x + y) + z == x + (y + z)',
    (mas, _, __, x, y, z) => [mas(mas(x, y), z), mas(x, mas(y, z))],
  ],
  [
    '(x * y) * z == x * (y * z)',
    (_, __, por, x, y, z) => [por(por(x, y), z), por(x, por(y, z))],
  ],
  [
    'x * (y + z) == x * y + x * z',
    (mas, _, por, x, y, z) => [
      por(x, mas(y, z)),
      mas(por(x, y), por(x, z)),
    ],
  ],
  ['(x + y) - y == x', (mas, menos, _, x, y) => [menos(mas(x, y), y), x]],
  ['x + 1 > x', (mas, _, __, x) => [siendo(mas(x, 1), x), 1]],
];

/** Un 1 si el primero es mayor y un 0 si no, para poder compararlo. */
function siendo(a: Numero, b: number): Numero {
  return a === undefined ? undefined : Number(a > b);
}

// region: prueba
const TODOS = [0, 1, 2, 3];
function prueba([, lados]: Ley, ajusta: (n: number) => Numero): string {
  const con =
    (haz: (a: number, b: number) => number): Cuenta =>
    (a, b) =>
      a === undefined || b === undefined ? undefined : ajusta(haz(a, b));
  const [mas, menos, por] = [
    con((a, b) => a + b),
    con((a, b) => a - b),
    con((a, b) => a * b),
  ];
  let falta = '';
  for (const x of TODOS)
    for (const y of TODOS)
      for (const z of TODOS) {
        const [uno, otro] = lados(mas, menos, por, x, y, z);
        if (uno === otro) continue;
        if (uno !== undefined && otro !== undefined)
          return `no: ${uno} y ${otro}, con ${x} ${y} ${z}`;
        falta ||= `falta un lado, ${x} ${y} ${z}`;
      }
  return falta === '' ? 'sí' : falta;
}
// endregion

const anchas = Object.keys(MANERAS).map((m) => m.padEnd(22));
console.log(`${''.padEnd(29)}${anchas.join('')}`.trimEnd());
for (const ley of LEYES) {
  const dicen = Object.values(MANERAS).map((ajusta) =>
    prueba(ley, ajusta).padEnd(22),
  );
  console.log(`${ley[0].padEnd(29)}${dicen.join('')}`.trimEnd());
}
