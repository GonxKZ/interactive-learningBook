/** Lo que tiene que cumplir cualquiera de los cuatro montajes, en cada paso de cada recorrido. */
import { isDeepStrictEqual } from 'node:util';
import { describe, expect, it } from 'vitest';
import * as anatomia from '#contenido/laminas/lam-anatomia-de-una-instruccion/montaje.ts';
import * as banderas from '#contenido/laminas/lam-banderas-y-saltos/montaje.ts';
import * as nucleos from '#contenido/laminas/lam-isa-frente-a-microarquitectura/montaje.ts';
import * as pila from '#contenido/laminas/lam-pila-en-una-llamada/montaje.ts';
import { PARTE_DE_LETRA } from '#dominio/grabado/letra.ts';
import { cuaternion, girar, resta, suma } from '#dominio/montaje/algebra.ts';
import { camaraDe, ejesDe, enElMontaje, LUZ, PROPORCION, proyectar } from '#dominio/montaje/camara.ts';
import type { Camara } from '#dominio/montaje/camara.ts';
import type { Impreso, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

const todos = <E>(reposo: E, pasos: Readonly<Record<string, readonly E[]>>, montar: (estado: E) => Montaje) =>
  Object.entries({ 'en el papel': [reposo], ...pasos }).flatMap(([recorrido, estados]) =>
    estados.flatMap((estado, paso) => {
      // Muchos pasos solo cambian lo que se cuenta: con mirar el primero de los iguales basta.
      const visto = estados.slice(0, paso).some((otro) => isDeepStrictEqual(otro, estado));
      return visto ? [] : [{ donde: `${recorrido}, paso ${paso + 1}`, ...montar(estado) }];
    }),
  );
const MONTAJES = [
  ['anatomia', todos(anatomia.REPOSO, anatomia.PASOS, anatomia.montaje)],
  ['banderas', todos(banderas.REPOSO, banderas.PASOS, banderas.montaje)],
  ['nucleos', todos(nucleos.REPOSO, nucleos.PASOS, nucleos.montaje)],
  ['pila', todos(pila.REPOSO, pila.PASOS, pila.montaje)],
] as const;

const CERO: V3 = [0, 0, 0];
/** Un punto del mundo, visto desde un sólido girado como si no lo estuviera, y al revés. */
const sinGiro = ({ en, giro }: Solido, punto: V3): V3 => {
  if (giro === undefined) return punto;
  const [x, y, z, w] = cuaternion(giro);
  return suma(en, girar(resta(punto, en), [-x, -y, -z, w]));
};
const conGiro = ({ en, giro }: Solido, punto: V3): V3 =>
  giro === undefined ? punto : suma(en, girar(resta(punto, en), cuaternion(giro)));

interface Caja {
  readonly desde: readonly number[];
  readonly hasta: readonly number[];
}
/** Lo que ocupa cada sólido que no es un hilo, contando todas sus copias y antes de girarlo. */
function caja(solido: Solido): Caja | null {
  if (!('mide' in solido)) return null;
  const { en, mide, copias } = solido;
  const alLado = (eje: 0 | 1 | 2): number => ((copias?.cuantas[eje] ?? 1) - 1) * (copias?.paso[eje] ?? 0);
  return {
    desde: [en[0] - mide[0] / 2, en[1], en[2] - mide[2] / 2],
    hasta: [en[0] + mide[0] / 2 + alLado(0), en[1] + mide[1] + alLado(1), en[2] + mide[2] / 2 + alLado(2)],
  };
}

/** Los puntos entre los que está un sólido, ya apartado si se ha despiezado. */
function puntos(solido: Solido, despiezado: boolean): readonly V3[] {
  const suya = caja(solido);
  const { en } = solido;
  const cantos: readonly V3[] =
    suya === null
      ? [en, solido.forma === 'hilo' ? solido.hasta : en]
      : [0, 1, 2, 3, 4, 5, 6, 7].map((cual): V3 => {
          const [x = 0, y = 0, z = 0] = [0, 1, 2].map(
            (eje) => ((cual >> eje) % 2 === 0 ? suya.desde : suya.hasta)[eje],
          );
          return conGiro(solido, [x, y, z]);
        });
  return cantos.map((canto) => suma(canto, apartado(solido, despiezado)));
}
/** La caja derecha más pequeña en la que cabe un sólido, aunque esté girado. */
function hueco(solido: Solido): Caja | null {
  if (caja(solido) === null) return null;
  const suyos = puntos(solido, false);
  const de = (cual: (...n: readonly number[]) => number): readonly number[] =>
    [0, 1, 2].map((eje) => cual(...suyos.map((punto) => punto[eje] ?? 0)));
  return { desde: de(Math.min), hasta: de(Math.max) };
}

const apartado = ({ aparte }: Solido, despiezado: boolean): V3 => (despiezado ? (aparte ?? CERO) : CERO);

/** Un hilo, como lo dibuja el motor: una parábola que sube `arco` en el centro. */
function puntosDelHilo(solido: Solido, despiezado: boolean): readonly V3[] {
  if (solido.forma !== 'hilo') return [];
  const { en, hasta, arco = 0 } = solido;
  const [x, y, z] = apartado(solido, despiezado);
  return Array.from({ length: 33 }, (_, cual): V3 => {
    const t = cual / 32;
    return [
      x + en[0] + (hasta[0] - en[0]) * t,
      y + en[1] + (hasta[1] - en[1]) * t + 4 * arco * t * (1 - t),
      z + en[2] + (hasta[2] - en[2]) * t,
    ];
  });
}

/** El recuadro de la página en el que caen unos puntos. */
type Recuadro = readonly [izquierda: number, arriba: number, derecha: number, abajo: number];
function recuadro(camara: Camara, donde: readonly V3[]): Recuadro {
  const vistos = donde.map((punto) => proyectar(camara, punto));
  const [xs, ys] = [vistos.map(({ x }) => x), vistos.map(({ y }) => y)];
  return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
}
/** Con un poco de margen, que es lo que abulta un hilo. */
const seCruzan = (uno: Recuadro, otro: Recuadro): boolean =>
  uno[0] < otro[2] + 0.01 && otro[0] < uno[2] + 0.01 && uno[1] < otro[3] + 0.01 && otro[1] < uno[3] + 0.01;

/** Lo que estorba al mirar: una caja, o los puntos de un hilo con su grueso. */
interface Estorbo {
  readonly id: string;
  readonly tapa: (ojo: V3, donde: V3) => boolean;
}
function estorbo(solido: Solido, despiezado: boolean): Estorbo {
  const { id } = solido;
  const suya = caja(solido);
  if (suya === null) {
    const radio = solido.forma === 'hilo' ? solido.radio : 0;
    const suyos = puntosDelHilo(solido, despiezado);
    return { id, tapa: (ojo, donde) => suyos.some((punto) => estaDelante(ojo, donde, punto, radio)) };
  }
  const aparte = apartado(solido, despiezado);
  const ejes = [0, 1, 2].map((eje) => ({ eje, desde: suya.desde[eje] ?? 0, hasta: suya.hasta[eje] ?? 0 }));
  return {
    id,
    tapa: (elOjo, laLetra) => {
      const [ojo, donde] = [elOjo, laLetra].map((punto) => sinGiro(solido, resta(punto, aparte)));
      if (ojo === undefined || donde === undefined) return false;
      // Entre qué dos momentos del camino, de 0 en el ojo a 1 en la letra, se está dentro de la caja.
      let [entra, sale] = [0, 1 - 1e-4];
      for (const { eje, desde, hasta } of ejes) {
        const [de = 0, a = 0] = [ojo[eje], donde[eje]];
        const [uno, otro] = [(desde - de) / (a - de), (hasta - de) / (a - de)];
        entra = Math.max(entra, Math.min(uno, otro));
        sale = Math.min(sale, Math.max(uno, otro));
      }
      return entra < sale;
    },
  };
}
/** Si un punto con ese radio está entre el ojo y lo que se mira. */
function estaDelante(ojo: V3, donde: V3, punto: V3, radio: number): boolean {
  const camino = [0, 1, 2].map((eje) => (donde[eje] ?? 0) - (ojo[eje] ?? 0));
  const hacia = [0, 1, 2].map((eje) => (punto[eje] ?? 0) - (ojo[eje] ?? 0));
  const largo = camino.reduce((suma, lado) => suma + lado * lado, 0);
  const t = camino.reduce((suma, lado, eje) => suma + lado * (hacia[eje] ?? 0), 0) / largo;
  const lejos = Math.hypot(...camino.map((lado, eje) => lado * t - (hacia[eje] ?? 0)));
  return t > 0 && t < 1 - 1e-4 && lejos < radio;
}

/**
 * Lo que mide de ancho un texto. El motor escribe a `PARTE_DE_LETRA` de su cuerpo. En la de código todas las letras miden
 * lo mismo, y las de interfaz están medidas en Chrome 159, con el peso de los letreros.
 */
const DE_INTERFAZ = [
  [/[ ijl]/u, 0.23],
  [/[ft.,:;]/u, 0.3],
  [/[r()²³]/u, 0.35],
  [/[mw]/u, 0.78],
  [/[ABEFLPRSTVXYZ]/u, 0.6],
  [/[A-Z]/u, 0.72],
  [/[−+=<>⁰-⁹]/u, 0.6],
] as const;
const DE_LAS_DEMAS = 0.54;
const anchoDe = ({ texto, cuerpo, letra }: Pick<Impreso, 'texto' | 'cuerpo' | 'letra'>): number =>
  Array.from(texto).reduce(
    (suyo, una) =>
      suyo +
      (letra === 'codigo' ? 0.6 : (DE_INTERFAZ.find(([cuales]) => cuales.test(una))?.[1] ?? DE_LAS_DEMAS)),
    0,
  ) *
  cuerpo *
  PARTE_DE_LETRA;

/** El centro de cada letra impresa, su borde de arriba y el de abajo. */
function letrasDe(solido: Solido, despiezado: boolean): readonly { texto: string; puntos: readonly V3[] }[] {
  if (!('mide' in solido)) return [];
  const [x, y, z] = apartado(solido, despiezado);
  const { en, mide, impresos = [] } = solido;
  return impresos.map((impreso) => {
    const {
      texto,
      en: [a, b],
      cuerpo,
    } = impreso;
    const suyas = Array.from(texto);
    const cada = anchoDe(impreso) / suyas.length;
    return {
      texto,
      puntos: suyas.flatMap((una, cual) =>
        // El guion bajo cuelga más que las demás.
        [-0.37, 0, una === '_' ? 0.55 : 0.37].map((alto): V3 => [
          x + en[0] + a + (cual - (suyas.length - 1) / 2) * cada,
          y + en[1] + mide[1] + 0.001,
          z + en[2] + b + alto * cuerpo,
        ]),
      ),
    };
  });
}

/** El motor dibuja cada texto en una lámina de 2048 puntos, a 64 de alto: lo que pasa de aquí lo recorta. */
const LETRAS_QUE_CABEN = 51;
/** El flexo está tan lejos que sus rayos llegan paralelos. */
const LEJOS = 1000;
const COMO = [
  ['junto', false],
  ['despiezado', true],
] as const;

describe.each(MONTAJES)('el montaje de %s', (_, montajes) => {
  it('no mete un sólido dentro de otro', () => {
    const mezclados = montajes.flatMap(({ donde, solidos }) => {
      const cajas = solidos.flatMap((solido) => {
        const suya = hueco(solido);
        return suya === null ? [] : [{ id: solido.id, ...suya }];
      });
      return cajas.flatMap((una, puesto) =>
        cajas.slice(puesto + 1).flatMap((otra) => {
          const cuanto = [0, 1, 2].map(
            (eje) =>
              Math.min(una.hasta[eje] ?? 0, otra.hasta[eje] ?? 0) -
              Math.max(una.desde[eje] ?? 0, otra.desde[eje] ?? 0),
          );
          return cuanto.every((lado) => lado > 0.005) ? [`${donde}: ${una.id} y ${otra.id}`] : [];
        }),
      );
    });
    expect(mezclados).toEqual([]);
  });

  it.each(COMO)('%s, cabe entero en la página', (_como, despiezado) => {
    const fuera = montajes.flatMap(({ donde, solidos, pose }) => {
      const camara = camaraDe(pose, { ancho: PROPORCION, alto: 1 });
      return solidos.flatMap((solido) =>
        puntos(solido, despiezado).some((punto) => {
          const { x, y } = proyectar(camara, punto);
          return Math.min(x, y) < 0.01 || Math.max(x, y) > 0.99;
        })
          ? [`${donde}: ${solido.id}`]
          : [],
      );
    });
    expect(fuera).toEqual([]);
  });

  it.each(COMO)('%s, no tiene ninguna letra tapada', (_como, despiezado) => {
    const tapadas = montajes.flatMap(({ donde, solidos, pose }) => {
      const camara = camaraDe(pose, { ancho: PROPORCION, alto: 1 });
      const estorbos = solidos.map((solido) => ({
        ...estorbo(solido, despiezado),
        cae: recuadro(
          camara,
          solido.forma === 'hilo' ? puntosDelHilo(solido, despiezado) : puntos(solido, despiezado),
        ),
      }));
      return solidos.flatMap((solido) =>
        letrasDe(solido, despiezado).flatMap(({ texto, puntos: suyos }) => {
          const suyo = recuadro(camara, suyos);
          const quien = estorbos.find(
            ({ id, tapa, cae }) =>
              id !== solido.id && seCruzan(cae, suyo) && suyos.some((punto) => tapa(camara.ojo, punto)),
          );
          return quien === undefined ? [] : [`${donde}: ${quien.id} tapa «${texto}» en ${solido.id}`];
        }),
      );
    });
    expect(tapadas).toEqual([]);
  });

  it('ningún hilo acaba encima de una letra', () => {
    const encima = montajes.flatMap(({ donde, solidos }) => {
      const puntas = solidos.flatMap((uno) =>
        uno.forma === 'hilo'
          ? [uno.en, uno.hasta].map((punta) => ({ id: uno.id, punta, radio: uno.radio }))
          : [],
      );
      return solidos.flatMap((solido) => {
        if (!('mide' in solido)) return [];
        const { en, mide, impresos = [] } = solido;
        return impresos.flatMap((impreso) => {
          const {
            texto,
            en: [a, b],
            cuerpo,
          } = impreso;
          const ancho = anchoDe(impreso);
          return puntas
            .filter(
              ({ punta: [x, y, z], radio }) =>
                Math.abs(y - en[1] - mide[1]) < 0.3 &&
                Math.abs(x - en[0] - a) < ancho / 2 + radio &&
                Math.abs(z - en[2] - b) < cuerpo / 2 + radio,
            )
            .map(({ id }) => `${donde}: ${id} acaba en «${texto}» de ${solido.id}`);
        });
      });
    });
    expect(encima).toEqual([]);
  });

  it.each(COMO)('%s, ningún hilo atraviesa una pieza', (_como, despiezado) => {
    const atravesadas = montajes.flatMap(({ donde, solidos }) => {
      const cajas = solidos.flatMap((solido) => {
        const suya = caja(solido);
        const aparte = apartado(solido, despiezado);
        return suya === null
          ? []
          : [{ id: solido.id, suya, enSuSitio: (punto: V3) => sinGiro(solido, resta(punto, aparte)) }];
      });
      return solidos.flatMap((solido) => {
        // Las puntas sí tocan lo que unen.
        const porDentro = puntosDelHilo(solido, despiezado).slice(3, -3);
        return cajas
          .filter(({ suya, enSuSitio }) =>
            porDentro.map(enSuSitio).some((punto) =>
              [0, 1, 2].every((eje) => {
                const lugar = punto[eje] ?? 0;
                return lugar > (suya.desde[eje] ?? 0) && lugar < (suya.hasta[eje] ?? 0);
              }),
            ),
          )
          .map(({ id }) => `${donde}: ${solido.id} atraviesa ${id}`);
      });
    });
    expect(atravesadas).toEqual([]);
  });

  it('no imprime nada tan largo que el motor lo recorte', () => {
    const largos = montajes.flatMap(({ solidos }) =>
      solidos.flatMap(({ impresos = [] }) => impresos.map(({ texto }) => texto)),
    );
    expect(largos.filter((texto) => texto.length > LETRAS_QUE_CABEN)).toEqual([]);
  });

  it('no deja que ninguna letra se salga de su sólido', () => {
    const fuera = montajes.flatMap(({ donde, solidos }) =>
      solidos.flatMap((solido) =>
        ('mide' in solido ? (solido.impresos ?? []) : []).flatMap((impreso) => {
          const { texto, en, cuerpo } = impreso;
          const [ancho, , fondo] = 'mide' in solido ? solido.mide : [0, 0, 0];
          const largo = anchoDe(impreso);
          const cabe =
            Math.abs(en[0]) + largo / 2 <= ancho / 2 + 0.01 &&
            Math.abs(en[1]) + cuerpo / 2 <= fondo / 2 + 0.01;
          return cabe ? [] : [`${donde}: «${texto}» en ${solido.id}`];
        }),
      ),
    );
    expect(fuera).toEqual([]);
  });

  it('no imprime dos letreros uno encima de otro', () => {
    const pisados = montajes.flatMap(({ donde, solidos }) =>
      solidos.flatMap(({ id, impresos = [] }) =>
        impresos.flatMap((uno, puesto) =>
          impresos.slice(puesto + 1).flatMap((otro) => {
            const seTocan =
              Math.abs(uno.en[0] - otro.en[0]) < (anchoDe(uno) + anchoDe(otro)) / 2 &&
              Math.abs(uno.en[1] - otro.en[1]) < (uno.cuerpo + otro.cuerpo) / 2;
            return seTocan ? [`${donde}: «${uno.texto}» y «${otro.texto}» en ${id}`] : [];
          }),
        ),
      ),
    );
    expect(pisados).toEqual([]);
  });
});

describe('la luz en la pila', () => {
  // Los bytes libres están oscurecidos: a la sombra, el motor los escribe en blanco, y en el borde, mitad y mitad.
  it.each(COMO)('%s, ninguna sombra parte un texto por la mitad', (_como, despiezado) => {
    const partidos = todos(pila.REPOSO, pila.PASOS, pila.montaje).flatMap(({ donde, solidos, pose }) => {
      const [x, y, z] = enElMontaje(ejesDe(pose.grados, pose.altura), LUZ);
      // La de un hilo no cuenta: es tan fina que no llega a oscurecer el papel.
      const estorbos = solidos.flatMap((solido) =>
        solido.forma === 'hilo' ? [] : [estorbo(solido, despiezado)],
      );
      return solidos.flatMap((solido) =>
        letrasDe(solido, despiezado).flatMap(({ texto, puntos: suyos }) => {
          const aOscuras = suyos.map((punto) => {
            const flexo: V3 = [punto[0] + LEJOS * x, punto[1] + LEJOS * y, punto[2] + LEJOS * z];
            return estorbos.find(({ id, tapa }) => id !== solido.id && tapa(flexo, punto))?.id;
          });
          const quien = aOscuras.find((id) => id !== undefined);
          return quien === undefined || !aOscuras.includes(undefined)
            ? []
            : [`${donde}: la sombra de ${quien} parte «${texto}» en ${solido.id}`];
        }),
      );
    });
    expect(partidos).toEqual([]);
  });
});
