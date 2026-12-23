import { readFile } from 'node:fs/promises';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import lamina from '#contenido/laminas/lam-vida-de-un-bloque/lamina.ts';
import {
  ETAPAS,
  LAMINAS,
  REPOSO,
  estadoDelPaso,
  fisicos,
  montaje,
} from '#contenido/laminas/lam-vida-de-un-bloque/montaje.ts';
import type { Estado, Etapa } from '#contenido/laminas/lam-vida-de-un-bloque/montaje.ts';
import { alReves, cuaternion, girar, resta, suma } from '#dominio/montaje/algebra.ts';
import { camaraDe, proyectar } from '#dominio/montaje/camara.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

const con = (etapa: Etapa): Estado => ({ ...REPOSO, etapa });
const pasosDe = (recorrido: 'una-vida-entera' | 'uno-pequeno'): readonly Estado[] =>
  (lamina.recorridos.find(({ id }) => id === recorrido)?.pasos ?? []).map((_, paso) =>
    estadoDelPaso(recorrido, paso),
  );
const estados: readonly Estado[] = [
  ...ETAPAS.map(con),
  ...pasosDe('una-vida-entera'),
  ...pasosDe('uno-pequeno'),
];
const nombres = (estado: Estado) => montaje(estado).solidos.map(({ id }) => id);

function solido(estado: Estado, cual: string): Solido {
  const encontrado = montaje(estado).solidos.find(({ id }) => id === cual);
  if (encontrado === undefined) throw new Error(`No hay ningún sólido «${cual}»`);
  return encontrado;
}
const laminasEn = (etapa: Etapa): readonly Solido[] =>
  montaje(con(etapa)).solidos.filter(({ pieza }) => pieza === 'nucleo/paginas');

type Caja = Extract<Solido, { forma: 'caja' | 'cilindro' | 'esfera' }>;

/** Las esquinas de lo que tiene bulto, giradas si está girado. De una hoja, las de su contorno. */
function esquinas(uno: Solido): readonly V3[] {
  const q = cuaternion(uno.giro ?? [0, 0, 0]);
  const suyas = (): readonly V3[] => {
    if (uno.forma === 'hoja') return uno.hoja.contorno.map(([x, z]): V3 => [x, 0, z]);
    if (!('mide' in uno)) return [];
    const [ancho, alto, fondo] = uno.mide;
    return [-ancho / 2, ancho / 2].flatMap((x) =>
      [0, alto].flatMap((y) => [-fondo / 2, fondo / 2].map((z): V3 => [x, y, z])),
    );
  };
  return suyas().map((esquina) => suma(uno.en, girar(esquina, q)));
}

/** Lo que se sale de un marco de 4:3, posada la lámina o levantada, que es cuando el motor se acerca un 5 %. */
const loQueSeSale = ({ pose, solidos }: Montaje): readonly string[] =>
  [pose.distancia, pose.distancia * 0.95].flatMap((distancia) => {
    const camara = camaraDe({ ...pose, distancia }, { ancho: 4, alto: 3 });
    const seSale = (esquina: V3): boolean => {
      const { x, y } = proyectar(camara, esquina);
      return Math.min(x, y) < 0 || Math.max(x, y) > 1;
    };
    return solidos.filter((uno) => esquinas(uno).some(seSale)).map(({ id }) => id);
  });

const EJES = [0, 1, 2] as const;

/** Si una caja corta la recta que va de un punto a otro. Con la recta en los ejes de la caja, es mirar sus tres anchos. */
function corta({ en, mide, giro = [0, 0, 0] }: Caja, desde: V3, hasta: V3): boolean {
  const q = alReves(cuaternion(giro));
  const [a, b] = [girar(resta(desde, en), q), girar(resta(hasta, en), q)];
  const [ancho, alto, fondo] = mide;
  const lados = [
    [-ancho / 2, ancho / 2],
    [0, alto],
    [-fondo / 2, fondo / 2],
  ] as const;
  const tramos = EJES.map((eje) => {
    const pasa = (cota: number): number => (cota - a[eje]) / (b[eje] - a[eje]);
    const [uno, otro] = [pasa(lados[eje][0]), pasa(lados[eje][1])];
    return [Math.min(uno, otro), Math.max(uno, otro)] as const;
  });
  const entra = Math.max(0, ...tramos.map(([antes]) => antes));
  return entra < Math.min(1, ...tramos.map(([, luego]) => luego));
}

/** Si una caja está entera dentro de otra. Un vaso no tapa lo que lleva. */
function estaDentro(uno: Solido, otro: Solido): boolean {
  if (uno.forma !== 'caja' || otro.forma !== 'caja' || otro.giro !== undefined) return false;
  return [0, 1, 2].every((eje) => {
    const [a, b] = [uno, otro].map(({ en, mide }) => {
      const [centro = 0, lado = 0] = [en[eje], mide[eje]];
      return eje === 1 ? [centro, centro + lado] : [centro - lado / 2, centro + lado / 2];
    });
    return (a?.[0] ?? 0) >= (b?.[0] ?? 0) - 1e-6 && (a?.[1] ?? 0) <= (b?.[1] ?? 0) + 1e-6;
  });
}

describe('el montaje de la vida de un trozo', () => {
  it('tiene un cuerpo para cada pieza de la lámina y no nombra ninguna que no exista', () => {
    const montadas = new Set(montaje(REPOSO).solidos.map(({ pieza }) => pieza));
    expect(montadas).toEqual(new Set(lamina.piezas.map(({ id }) => id)));
  });

  it('conserva los mismos sólidos en todas las etapas, para que se muevan y no aparezcan', () => {
    expect(new Set(nombres(REPOSO)).size).toBe(nombres(REPOSO).length);
    for (const estado of estados) expect(nombres(estado)).toEqual(nombres(REPOSO));
  });

  it('cabe entero en el marco en todas las etapas, posado y levantado', () => {
    for (const estado of estados) expect(loQueSeSale(montaje(estado))).toEqual([]);
  });

  it('las láminas de memoria no se mueven al pedir, sino al escribir', () => {
    const sitios = (etapa: Etapa) => laminasEn(etapa).map(({ en }) => en);
    expect(laminasEn('sin-pedir')).toHaveLength(LAMINAS);
    for (const etapa of ['con-direcciones', 'apuntado', 'entregado', 'devuelto'] as const)
      expect(sitios(etapa)).toEqual(sitios('sin-pedir'));
    expect(sitios('escrito')).not.toEqual(sitios('sin-pedir'));
    expect(sitios('liberado')).toEqual(sitios('escrito'));
  });

  it('cada lámina puesta cae debajo de la tira, y ninguna encima de otra', () => {
    const xs = laminasEn('escrito').map(({ en }) => en[0]);
    expect(new Set(xs).size).toBe(LAMINAS);
    const direcciones = solido(con('escrito'), 'tira');
    if (!('mide' in direcciones)) throw new Error('La tira tiene que ser una caja');
    const [centro, medio] = [direcciones.en[0], direcciones.mide[0] / 2];
    for (const x of xs) expect(Math.abs(x - centro)).toBeLessThan(medio);
  });

  it('separada y escrita, se leen los MiB de todas las láminas', () => {
    const { pose, solidos } = montaje(con('escrito'));
    const { ojo } = camaraDe(pose, { ancho: 4, alto: 3 });
    const sueltas = solidos.flatMap((uno) =>
      uno.forma === 'caja' ? [{ ...uno, en: suma(uno.en, uno.aparte ?? [0, 0, 0]) }] : [],
    );
    const tapadas = sueltas.filter((una) => {
      if (una.pieza !== 'nucleo/paginas') return false;
      const [x = 0, z = 0] = una.impresos?.[0]?.en ?? [];
      const numero = suma(una.en, [x, una.mide[1] + 0.005, z]);
      return sueltas.some((otra) => otra !== una && corta(otra, ojo, numero));
    });
    expect(tapadas.map(({ id }) => id)).toEqual([]);
  });

  it('dice lo mismo que midió el programa del capítulo', async () => {
    const Resultado = z.object({ pasos: z.array(z.object({ salida: z.string() })) });
    const ruta = 'ejemplos/pedir-y-devolver-memoria/paginas/resultados.json';
    const { pasos } = Resultado.parse(JSON.parse(await readFile(ruta, 'utf8')));
    const medido = (que: string) =>
      Number(new RegExp(`^${que} +(\\d+) MiB$`, 'mu').exec(pasos[0]?.salida ?? '')?.[1]);
    const alEmpezar = medido('al empezar');
    expect(medido('pedidos 100 MiB') - alEmpezar).toBe(fisicos('entregado'));
    expect(medido('escritos') - alEmpezar).toBe(fisicos('escrito'));
    expect(medido('liberados') - alEmpezar).toBe(fisicos('devuelto'));
  });

  it('el hilo de `p` se queda puesto después de liberar y deja de alumbrar', () => {
    const hilo = (etapa: Etapa) => {
      const uno = solido(con(etapa), 'hilo-de-p');
      return { tendido: uno.forma === 'hilo' && uno.radio > 0.01, luz: uno.luz };
    };
    expect(hilo('apuntado')).toEqual({ tendido: false, luz: 0 });
    expect(hilo('entregado')).toEqual({ tendido: true, luz: 1 });
    expect(hilo('liberado')).toEqual({ tendido: true, luz: 0 });
    expect(hilo('devuelto')).toEqual({ tendido: true, luz: 0 });
  });

  it('al escribir los primeros valores bajan las primeras láminas, y las demás siguen en el núcleo', () => {
    expect(fisicos('empezado')).toBeGreaterThan(0);
    expect(fisicos('empezado')).toBeLessThan(fisicos('escrito'));
    const puestas = laminasEn('empezado').filter(({ en }, i) => en[0] === laminasEn('escrito')[i]?.en[0]);
    expect(puestas.length * (fisicos('escrito') / LAMINAS)).toBe(fisicos('empezado'));
  });

  it('lo que nombra cada paso está a la vista, y no metido dentro de otra cosa', () => {
    lamina.recorridos.forEach(({ id, pasos }) => {
      pasos.forEach(({ pieza }, paso) => {
        const { solidos } = montaje(estadoDelPaso(id, paso));
        const suyos = solidos.filter((uno) => uno.pieza === pieza);
        const aLaVista = suyos.filter(
          (uno) => !solidos.some((otro) => otro !== uno && estaDentro(uno, otro)),
        );
        expect(aLaVista, `${pieza}, paso ${String(paso + 1)}`).not.toEqual([]);
      });
    });
  });

  it('hasta que no se escribe no hay ningún dato encendido', () => {
    expect(solido(con('entregado'), 'bytes').luz).toBe(0);
    const luces = (['empezado', 'escrito', 'en-uso'] as const).map(
      (etapa) => solido(con(etapa), 'bytes').luz ?? 0,
    );
    expect(luces[0]).toBeGreaterThan(0);
    expect(luces).toEqual(luces.toSorted((unas, otras) => unas - otras));
    expect(luces.at(-1)).toBe(1);
  });

  it('se adelanta quien está trabajando, y nadie más', () => {
    const adelantados = (estado: Estado): readonly string[] =>
      montaje(estado).solidos.flatMap(({ id, en }) =>
        /^(?:renglon|funcion)-/u.test(id) && en.some((cota, eje) => cota !== solido(REPOSO, id).en[eje])
          ? [id]
          : [],
      );
    expect(pasosDe('una-vida-entera').map(adelantados)).toEqual([
      ['renglon-cuenta'],
      ['funcion-malloc'],
      ['funcion-malloc'],
      ['funcion-malloc'],
      [],
      ['renglon-comprobar'],
      ['renglon-primeros-valores'],
      ['renglon-primeros-valores'],
      [],
      ['renglon-soltar'],
      ['funcion-free'],
      ['funcion-free'],
    ]);
    expect(pasosDe('uno-pequeno').map(adelantados)).toEqual([
      ['funcion-malloc'],
      [],
      ['funcion-free'],
      [],
      ['funcion-malloc'],
    ]);
  });

  it('el trozo pequeño va y viene sin mover nada del núcleo', () => {
    const delNucleo = (estado: Estado) =>
      montaje(estado).solidos.filter(({ pieza = '' }) => pieza.startsWith('nucleo'));
    for (const estado of pasosDe('uno-pequeno'))
      expect(delNucleo(estado)).toEqual(delNucleo(con('sin-pedir')));
  });

  it('el trozo pequeño sale a mirarse, se entrega, se llena, pasa por `free` y vuelve a la bandeja', () => {
    const [, mirando] = pasosDe('una-vida-entera');
    const pequeno = (estado: Estado | undefined) => solido(estado ?? REPOSO, 'trozo-pequeno');
    expect(pequeno(mirando).en[1]).toBeGreaterThan(pequeno(REPOSO).en[1]);
    const [entregado, usado, devuelto, libre, otraVez] = pasosDe('uno-pequeno').map(pequeno);
    expect(usado?.en).toEqual(entregado?.en);
    expect(usado?.luz).toBeGreaterThan(entregado?.luz ?? 1);
    expect(libre?.en).toEqual(pequeno(REPOSO).en);
    expect(devuelto?.en).not.toEqual(libre?.en);
    expect(devuelto?.en).not.toEqual(usado?.en);
    expect(otraVez).toEqual(entregado);
  });

  it('las etapas van en orden', () => {
    const orden = pasosDe('una-vida-entera').map(({ etapa }) => ETAPAS.indexOf(etapa));
    expect(orden).toEqual(orden.toSorted((unos, otros) => unos - otros));
  });
});
