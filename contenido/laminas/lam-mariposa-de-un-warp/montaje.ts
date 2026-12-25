/**
 * Ocho carriles y cuatro gradas. En la de delante, cada carril tiene su número en un bloque tan alto como él. En cada
 * ronda se sube una grada, y encima de lo suyo pone una copia de lo de su compañero. Las torres de los carriles pares
 * empiezan claras y las de los impares, oscuras: en la última ronda se ve que a cada uno le ha llegado la otra mitad.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, cartela, conCamara, flecha, letra, pasosDe } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

export interface Estado {
  /** Las rondas que se han hecho. */
  readonly hechas: number;
  /** La que se acaba de hacer, con lo que ha llegado encendido. */
  readonly llega: number | null;
  /** Si solo se mira lo que le llega al carril 0. */
  readonly soloElCero: boolean;
  /** Si se miran los totales. */
  readonly total: boolean;
}

export const REPOSO: Estado = { hechas: 3, llega: null, soloElCero: false, total: false };

const ronda = (hechas: number, soloElCero: boolean): Estado => ({
  hechas,
  llega: hechas,
  soloElCero,
  total: false,
});

export const estadoDelPaso = pasosDe<Estado>({
  'tres-rondas': [...[0, 1, 2, 3].map((hechas) => ronda(hechas, false)), { ...REPOSO, total: true }],
  'el-carril-cero': [0, 1, 2, 3].map((hechas) => ronda(hechas, true)),
}) satisfies EstadoDelPaso<Estado>;

const DATOS = [3, 1, 4, 1, 5, 9, 2, 6] as const;
const DISTANCIAS = [4, 2, 1] as const;
/** De cada grada, de qué pieza es y dónde está. */
const GRADAS = [
  { pieza: 'principio', pareja: 'principio', z: 5.6 },
  { pieza: 'ronda-4', pareja: 'ronda-4/pareja', z: 1.7 },
  { pieza: 'ronda-2', pareja: 'ronda-2/pareja', z: -2.4 },
  { pieza: 'ronda-1', pareja: 'ronda-1', z: -6.6 },
] as const;

/** El compañero a esa distancia, que sale de cambiar un bit. Con potencias de dos, es sumarla o restarla. */
const companero = (carril: number, distancia: number): number =>
  Math.floor(carril / distancia) % 2 === 0 ? carril + distancia : carril - distancia;

/** De qué carriles es lo que lleva este después de unas rondas, en el orden en que lo ha ido sumando. */
function lleva(rondas: number, carril: number): readonly number[] {
  const distancia = DISTANCIAS[rondas - 1];
  if (distancia === undefined) return [carril];
  return [...lleva(rondas - 1, carril), ...lleva(rondas - 1, companero(carril, distancia))];
}
const sumar = (carriles: readonly number[]): number =>
  carriles.reduce((suma, carril) => suma + (DATOS[carril] ?? 0), 0);

const PASO = 3.3;
const xDe = (carril: number): number => (carril - 3.5) * PASO;
const PELDANO = 0.55;
/** Lo que mide de alto una unidad de las que se suman. */
const ALTO = 0.115;
/** Lo que sube, al separarse, la mitad que ha llegado de fuera. Los hilos suben con ella. */
const SUBE: V3 = [0, 0.9, 0];

function torre(
  rondas: number,
  carril: number,
  { hechas, llega, soloElCero, total }: Estado,
): readonly Solido[] {
  const grada = GRADAS[rondas];
  if (grada === undefined) return [];
  const esta = hechas >= rondas;
  const partes = lleva(rondas, carril);
  const mitad = partes.length / 2;
  const mirado = !soloElCero || carril === 0;
  const pieza =
    rondas === 3 ? 'final' : [0, DISTANCIAS[rondas - 1]].includes(carril) ? grada.pareja : grada.pieza;
  return partes.map((suyo, i) => {
    const deFuera = i >= mitad;
    const encendida = mirado && ((total && rondas === 3) || (llega === rondas && (deFuera || rondas === 0)));
    const ultima = i === partes.length - 1;
    return caja(
      `parte/${String(rondas)}/${String(carril)}/${String(i)}`,
      pieza,
      [xDe(carril), PELDANO * rondas + (esta ? sumar(partes.slice(0, i)) * ALTO : 0), grada.z],
      esta ? [2.55, (DATOS[suyo] ?? 0) * ALTO, 1.8] : [2.55, 0.01, 1.8],
      suyo % 2 === 0 ? 'papel' : 'carton',
      {
        tono: 0.3 - Math.floor(suyo / 2) * 0.25,
        luz: encendida ? 0.85 : 0,
        ...(deFuera && { aparte: SUBE, turno: rondas * 0.2 }),
        ...(ultima && esta && { impresos: [letra(String(sumar(partes)), 1.82)] }),
      },
    );
  });
}

/** Lo que da cada uno a su compañero en una ronda. Salen de encima de su torre y llegan a la mitad de arriba de la otra. */
function cruces(rondas: number, { hechas, llega, soloElCero }: Estado): readonly Solido[] {
  const distancia = DISTANCIAS[rondas - 1];
  const [desde, hasta] = [GRADAS[rondas - 1], GRADAS[rondas]];
  if (distancia === undefined || desde === undefined || hasta === undefined) return [];
  return DATOS.flatMap((_, carril) => {
    const otro = companero(carril, distancia);
    const partes = lleva(rondas, otro);
    const suya = sumar(partes.slice(0, partes.length / 2));
    const arriba = PELDANO * (rondas - 1) + sumar(lleva(rondas - 1, carril)) * ALTO;
    const llegada = PELDANO * rondas + (suya + (sumar(partes) - suya) * 0.4) * ALTO;
    return flecha(
      `cruza/${String(rondas)}/${String(carril)}`,
      [0, distancia].includes(carril) ? hasta.pareja : hasta.pieza,
      [xDe(carril), arriba - 0.1, desde.z - 0.98],
      [xDe(otro), llegada, hasta.z + 0.9],
      { radio: 0.09, arco: 0.35, tendida: hechas >= rondas, material: carril < otro ? 'oro' : 'cobre' },
      {
        luz: llega === rondas && (!soloElCero || otro === 0) ? 1 : 0,
        aparte: SUBE,
        turno: rondas * 0.2,
      },
    );
  });
}

function gradas({ llega }: Estado): readonly Solido[] {
  return GRADAS.flatMap(({ pieza, z }, i): readonly Solido[] => {
    const delante = i === 0 ? 8.4 : (GRADAS[i - 1]?.z ?? 0) - 1.3;
    const detras = z - 1.3;
    return [
      caja(
        `grada/${String(i)}`,
        pieza,
        [0, -0.4, (delante + detras) / 2],
        [28, 0.4 + PELDANO * i, delante - detras],
        'ceramica',
        { tono: i % 2 === 0 ? 0 : -0.2 },
      ),
      ...(i === 0
        ? DATOS.map((_, carril) =>
            caja(`carril/${String(carril)}`, pieza, [xDe(carril), 0, 7.55], [2.55, 0.12, 1.55], 'aluminio', {
              impresos: [letra(String(carril), 1.45)],
            }),
          )
        : cartela(
            `distancia/${String(i)}`,
            pieza,
            [-15.6, 0, z + 1],
            { renglones: [`a ${String(DISTANCIAS[i - 1] ?? 0)}`], cuerpo: 1.2, alza: PELDANO * i },
            { luz: llega === i ? 0.8 : 0 },
          )),
    ];
  });
}

export const montaje = (estado: Estado): Montaje =>
  conCamara(
    [
      ...gradas(estado),
      ...GRADAS.flatMap((_, rondas) => DATOS.flatMap((__, carril) => torre(rondas, carril, estado))),
      ...DISTANCIAS.flatMap((_, i) => cruces(i + 1, estado)),
    ],
    { grados: -10, altura: 42 },
  );
