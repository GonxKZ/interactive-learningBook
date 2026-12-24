/**
 * El sumador de `ejemplos/viaje-de-una-suma/nand/sumador.h`, puerta a puerta, para saber qué transistores cambian de
 * estado en la suma que cuenta la lámina.
 *
 * Una puerta NAND son cuatro transistores, dos por entrada. Cuando una entrada cambia, de los suyos uno empieza a
 * conducir y el otro deja de hacerlo. Si no cambia, los dos se quedan como estaban.
 */
type Cables = number;

export const ETAPAS = ['ordenar', 'alinear', 'sumar', 'redondear'] as const;
export type Etapa = (typeof ETAPAS)[number];

export interface Suma {
  /** Los 32 bits que salen. */
  readonly total: Cables;
  /** Las dos entradas de cada puerta, seguidas y en el orden en que se conectan. */
  readonly entradas: readonly number[];
  /** Cuántas puertas hay antes de cada etapa. */
  readonly empieza: Readonly<Record<Etapa, number>>;
}

const FRACCION = 0x7fffff;

/** Suma dos `float` positivos o cero, dados por sus bits. */
export function sumarConPuertas(a: Cables, b: Cables): Suma {
  const entradas: number[] = [];
  const cuantas = (): number => entradas.length / 2;

  const nand = (uno: Cables, otro: Cables, ancho = 1): Cables => {
    for (let i = 0; i < ancho; i += 1) entradas.push((uno >>> i) & 1, (otro >>> i) & 1);
    return ~(uno & otro) & (2 ** ancho - 1);
  };
  const no = (uno: Cables, ancho = 1): Cables => nand(uno, uno, ancho);
  const y = (uno: Cables, otro: Cables, ancho = 1): Cables => no(nand(uno, otro, ancho), ancho);
  const o = (uno: Cables, otro: Cables): Cables => nand(no(uno), no(otro));
  const repartido = (cable: Cables, ancho: number): Cables => (cable === 1 ? 2 ** ancho - 1 : 0);
  const elige = (cual: Cables, siUno: Cables, siCero: Cables, ancho = 1): Cables => {
    const suyo = repartido(cual, ancho);
    return nand(nand(siUno, suyo, ancho), nand(siCero, no(suyo, ancho), ancho), ancho);
  };
  const alguno = (de: Cables, cuantos: number): Cables => {
    let hay = de & 1;
    for (let i = 1; i < cuantos; i += 1) hay = o(hay, (de >>> i) & 1);
    return hay;
  };
  /** Un sumador completo por columna. Lo que sale por la última va aparte. */
  const cascada = (uno: Cables, otro: Cables, entra: Cables, columnas: number) => {
    let [total, acarreo] = [0, entra];
    for (let i = 0; i < columnas; i += 1) {
      const [x, z] = [(uno >>> i) & 1, (otro >>> i) & 1];
      const n1 = nand(x, z);
      const media = nand(nand(x, n1), nand(z, n1));
      const n2 = nand(media, acarreo);
      total += nand(nand(media, n2), nand(acarreo, n2)) * 2 ** i;
      acarreo = nand(n1, n2);
    }
    return { total, acarreo };
  };
  const conSuUno = (numero: Cables): Cables =>
    (numero & FRACCION) + alguno(numero >>> 23, 8) * (FRACCION + 1);

  const cabe = cascada(a, no(b, 31), 1, 31).acarreo;
  const [mayor, menor] = [elige(cabe, a, b, 31), elige(cabe, b, a, 31)];

  const alinear = cuantas();
  const distancia = cascada(mayor >>> 23, no(menor >>> 23, 8), 1, 8).total;
  const grande = conSuUno(mayor);
  let chico = conSuUno(menor) * 2;
  let resto = 0;
  for (let k = 0; k < 5; k += 1) {
    const [mover, salta] = [(distancia >>> k) & 1, 2 ** k];
    resto = o(resto, y(mover, alguno(chico, salta)));
    chico = elige(mover, chico >>> salta, chico, 25);
  }
  const lejos = alguno(distancia >>> 5, 3);
  resto = o(resto, y(lejos, alguno(chico, 25)));
  chico = y(chico, no(repartido(lejos, 25), 25), 25);

  const sumar = cuantas();
  const { total: suma, acarreo: pasa } = cascada(grande, chico >>> 1, 0, 24);

  const redondear = cuantas();
  const fuera = chico & 1;
  const mitad = elige(pasa, suma & 1, fuera);
  resto = elige(pasa, o(fuera, resto), resto);
  const fraccion = elige(pasa, (suma + pasa * 2 ** 24) >>> 1, suma, 23);
  const arriba = y(mitad, o(resto, fraccion & 1));
  const exponente = cascada(mayor >>> 23, 0, pasa, 8).total;
  const { total } = cascada(exponente * (FRACCION + 1) + fraccion, 0, arriba, 31);
  return { total, entradas, empieza: { ordenar: 0, alinear, sumar, redondear } };
}

const vista = new DataView(new ArrayBuffer(4));
export const bitsDe = (numero: number): Cables => {
  vista.setFloat32(0, numero);
  return vista.getUint32(0);
};

/** Los transistores de cada puerta que cambian de una suma a la siguiente: ninguno, dos o cuatro. */
export function transistoresQueCambian(antes: Suma, ahora: Suma): readonly number[] {
  const cambia = (i: number): number => (antes.entradas[i] === ahora.entradas[i] ? 0 : 2);
  return Array.from(
    { length: ahora.entradas.length / 2 },
    (_, puerta) => cambia(2 * puerta) + cambia(2 * puerta + 1),
  );
}
