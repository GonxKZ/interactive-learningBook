/**
 * Lo que se lee de una lámina en la pantalla: si la letra es bastante grande y si un letrero pisa a otro.
 *
 * Se mide la letra de la pieza de la que habla un paso, con la cámara todo lo cerca que se puede.
 * El libro se acerca a lo que cuenta cada paso hasta que se lee. Hay letra que no llega ni así: aunque lo que lleva
 * escrito la pieza ocupe todo el marco, la más pequeña se queda corta. Eso no lo arregla ninguna cámara, y es lo que se
 * mide aquí.
 */
import type { Lamina } from '#dominio/anatomia/lamina.ts';
import { cuaternion, girar, por, punto, resta, suma } from '#dominio/montaje/algebra.ts';
import { anchoDeLetra, camaraDe, ejesDe, proyectar } from '#dominio/montaje/camara.ts';
import type { Camara } from '#dominio/montaje/camara.ts';
import type { MontajeLeido } from '#dominio/montaje/contrato.ts';
import { niveles } from '#dominio/montaje/montaje.ts';
import type { Montaje, Pose, Solido, V3 } from '#dominio/montaje/montaje.ts';
import { medirTexto } from '#ui/dibujo/letra/tipografias.ts';

/** La letra más pequeña que se puede leer, en píxeles. */
export const LEGIBLE = 9;
/** El `cuerpo` de un impreso es el alto de su renglón. La letra mide esta parte. */
const PARTE_DE_LETRA = 0.86;

/** Lo que mide una lámina en una ventana de cada ancho, en píxeles. */
export const MARCOS = {
  320: { ancho: 260, alto: 247 },
  390: { ancho: 340, alto: 323 },
  768: { ancho: 467, alto: 443 },
  1366: { ancho: 1108, alto: 324 },
} as const;
type Marco = (typeof MARCOS)[keyof typeof MARCOS];

/** Si desde la altura del montaje no se lee, la cámara se asoma por encima. */
const DESDE_ARRIBA = [45, 55, 65, 75] as const;
/** El aire que queda entre la letra y el borde del marco. */
const HUECO = 0.99;

export interface Letrero {
  readonly texto: string;
  readonly pieza: string | undefined;
  /** Dónde está impreso. */
  readonly solido: Solido;
  readonly cuerpo: number;
  readonly deCodigo: boolean;
  readonly centro: V3;
  /** Del centro al borde derecho del texto, y al de abajo. */
  readonly derecha: V3;
  readonly abajo: V3;
}

/** Todo lo que hay impreso en unos sólidos. La letra va siempre en la cara de arriba. */
export const letrerosDe = (solidos: readonly Solido[]): readonly Letrero[] =>
  solidos.flatMap((solido) => {
    const giro = cuaternion(solido.giro ?? [0, 0, 0]);
    const alto = 'mide' in solido ? solido.mide[1] : 0;
    const impresos = solido.forma === 'hoja' ? (solido.hoja.impresos ?? []) : (solido.impresos ?? []);
    return impresos
      .filter(({ texto }) => texto.trim() !== '')
      .map(({ texto, en: [x, z], cuerpo, letra }) => ({
        texto,
        pieza: solido.pieza,
        solido,
        cuerpo,
        deCodigo: letra === 'codigo',
        centro: suma(solido.en, girar([x, alto, z], giro)),
        derecha: girar([anchoDeLetra(texto, cuerpo) / 2, 0, 0], giro),
        abajo: girar([0, 0, cuerpo / 2], giro),
      }));
  });

const esquinasDe = ({ centro, derecha, abajo }: Letrero): readonly V3[] =>
  [1, -1].flatMap((x) => [1, -1].map((y) => suma(centro, suma(por(derecha, x), por(abajo, y)))));

/** La cámara más cercana desde la que caben todos los puntos, sin cambiar hacia dónde mira. */
function deCerca(
  puntos: readonly V3[],
  { grados, altura }: Pick<Pose, 'grados' | 'altura'>,
  marco: Marco,
): Camara {
  const { derecha, arriba, adelante } = ejesDe(grados, altura);
  const { semi } = camaraDe({ mira: [0, 0, 0], distancia: 1, grados, altura }, marco);
  const enEje = (eje: V3, abre: number): readonly [centro: number, atras: number] => {
    const mayor = Math.max(...puntos.map((p) => punto(p, eje) - punto(p, adelante) * abre));
    const menor = Math.min(...puntos.map((p) => punto(p, eje) + punto(p, adelante) * abre));
    return [(mayor + menor) / 2, (mayor - menor) / (2 * abre)];
  };
  const [[x, porAncho], [y, porAlto]] = [enEje(derecha, semi[0] * HUECO), enEje(arriba, semi[1] * HUECO)];
  const mira = suma(por(derecha, x), por(arriba, y));
  return camaraDe({ mira, distancia: Math.max(porAncho, porAlto), grados, altura }, marco);
}

/** El alto con el que se ve una letra: tumbada o de lado mide menos. `null` si mira hacia otra parte. */
function loQueMide({ centro, derecha, abajo }: Letrero, camara: Camara, marco: Marco): number | null {
  const enPixeles = (p: V3): readonly [number, number] => {
    const { x, y } = proyectar(camara, p);
    return [x * marco.ancho, y * marco.alto];
  };
  const lado = (hacia: V3): readonly [number, number] => {
    const [a, b] = [enPixeles(suma(centro, hacia)), enPixeles(resta(centro, hacia))];
    return [a[0] - b[0], a[1] - b[1]];
  };
  const [[x, y], [u, v]] = [lado(derecha), lado(abajo)];
  const area = x * v - y * u;
  return area <= 0 ? null : (PARTE_DE_LETRA * area) / Math.hypot(x, y);
}

export interface Corta {
  readonly texto: string;
  readonly mide: number;
}

/** Las letras que no llegan, desde la altura en la que menos se quedan cortas. */
export function lasQueNoLlegan(
  letreros: readonly Letrero[],
  { grados, altura }: Pose,
  marco: Marco,
): readonly Corta[] {
  const puntos = letreros.flatMap(esquinasDe);
  if (puntos.length === 0) return [];
  const [mejor = []] = [altura, ...DESDE_ARRIBA.filter((una) => una > altura)]
    .map((una) => {
      const camara = deCerca(puntos, { grados, altura: una }, marco);
      return letreros
        .flatMap((uno): readonly Corta[] => {
          const mide = loQueMide(uno, camara, marco);
          return mide === null ? [] : [{ texto: uno.texto, mide }];
        })
        .toSorted((menor, mayor) => menor.mide - mayor.mide);
    })
    .toSorted((una, otra) => (otra[0]?.mide ?? 0) - (una[0]?.mide ?? 0));
  return mejor.filter(({ mide }) => mide < LEGIBLE);
}

const deDentro = (pieza: string, lamina: Pick<Lamina, 'piezas'>): readonly string[] =>
  lamina.piezas.filter(({ padre }) => padre === pieza).flatMap(({ id }) => [id, ...deDentro(id, lamina)]);

/**
 * Lo que lleva escrito una pieza o, si no lleva nada, lo que tiene dentro. De lo de dentro no cuenta lo que en ese
 * momento está en otra parte del dibujo: por leerlo se perdería de vista la pieza.
 */
export function letrerosDePieza(
  solidos: readonly Solido[],
  pieza: string,
  lamina: Pick<Lamina, 'piezas'>,
): readonly Letrero[] {
  const letreros = letrerosDe(solidos);
  const suyos = solidos.filter((uno) => uno.pieza === pieza);
  const propios = letreros.filter((uno) => uno.pieza === pieza);
  if (propios.length > 0) return propios;
  const hijas = new Set(deDentro(pieza, lamina));
  const delante = letreros.filter((uno) => uno.pieza !== undefined && hijas.has(uno.pieza));
  if (suyos.length === 0) return delante;
  const entre = (eje: 0 | 2): readonly [number, number] => {
    const bordes = suyos.flatMap((uno) => {
      const medio = 'mide' in uno ? uno.mide[eje] / 2 : 0;
      return [uno.en[eje] - medio, uno.en[eje] + medio];
    });
    return [Math.min(...bordes), Math.max(...bordes)];
  };
  const [[x0, x1], [z0, z1]] = [entre(0), entre(2)];
  return delante.filter(({ centro: [x, , z] }) => x >= x0 && x <= x1 && z >= z0 && z <= z1);
}

/** El primer nivel en el que está dibujada la pieza, ella o lo que tiene dentro. Si no lo está, el de lo que la contiene. */
function dondeEsta(
  dibujo: Montaje,
  pieza: string,
  lamina: Pick<Lamina, 'piezas'>,
): { readonly cual: string; readonly nivel: Montaje } | null {
  const suyas = new Set([pieza, ...deDentro(pieza, lamina)]);
  const nivel = niveles(dibujo).find(({ solidos }) =>
    solidos.some((uno) => uno.pieza !== undefined && suyas.has(uno.pieza)),
  );
  if (nivel !== undefined) return { cual: pieza, nivel };
  const padre = lamina.piezas.find(({ id }) => id === pieza)?.padre ?? null;
  return padre === null ? null : dondeEsta(dibujo, padre, lamina);
}

/** Por cada paso y cada ancho en el que algo no llega a leerse, dónde es y qué dice. */
export const loQueNoSeLee = (lamina: Lamina, { enElPaso }: MontajeLeido): readonly string[] =>
  lamina.recorridos.flatMap(({ id, pasos }) =>
    pasos.flatMap(({ pieza }, paso) => {
      const hallada = dondeEsta(enElPaso(id, paso), pieza, lamina);
      if (hallada === null) return [];
      const { cual, nivel } = hallada;
      const suyos = letrerosDePieza(nivel.solidos, cual, lamina);
      return Object.entries(MARCOS).flatMap(([ventana, marco]) => {
        const cortas = lasQueNoLlegan(suyos, nivel.pose, marco);
        const detalle = cortas.slice(0, 4).map(({ texto, mide }) => `«${texto}» ${mide.toFixed(1)} px`);
        return cortas.length === 0
          ? []
          : [`${id}, paso ${String(paso + 1)}, a ${ventana} px, en «${cual}»: ${detalle.join(', ')}`];
      });
    }),
  );

/* ---- Los que se pisan ---- */

/**
 * Lo que ocupa a lo ancho una letra, en veces el renglón. En la de código todas ocupan igual, y es lo que mide la del
 * libro: con más, dos trozos seguidos del mismo renglón parecería que se pisan. En la otra, según cuál.
 */
const DE_CODIGO = medirTexto('0', { letra: 'codigo', peso: 400 }, PARTE_DE_LETRA);
const deInterfaz = (letra: string): number => {
  if (/[ijltfrI.,:;'’·| ]/u.test(letra)) return 0.25;
  if (/[mwMW…]/u.test(letra)) return 0.74;
  return /\p{Lu}/u.test(letra) ? 0.57 : 0.49;
};
/** Y a lo alto, de los pies a la cabeza de una letra alta. */
const ALTO = 0.62;
/** Lo menos que tiene que verse de un letrero para que moleste. Una punta que asoma no se nota. */
const SE_NOTA = 0.12;

type Punto = readonly [x: number, y: number];

/** Lo que se meten uno en otro dos cuadriláteros, en píxeles. Nada, si hay una recta que los separa. */
function loQueSeMeten(uno: readonly Punto[], otro: readonly Punto[]): number {
  const alturas = (de: readonly Punto[], [nx, ny]: Punto): readonly [number, number] => {
    const suyas = de.map(([x, y]) => x * nx + y * ny);
    return [Math.min(...suyas), Math.max(...suyas)];
  };
  const lados = [uno, otro].flatMap((poligono) =>
    poligono.map(([x, y], i): Punto => {
      const [u, v] = poligono[(i + 1) % poligono.length] ?? [x, y];
      const largo = Math.hypot(u - x, v - y) || 1;
      return [(v - y) / largo, (x - u) / largo];
    }),
  );
  return Math.min(
    ...lados.map((normal) => {
      const [[a0, a1], [b0, b1]] = [alturas(uno, normal), alturas(otro, normal)];
      return Math.min(a1 - b0, b1 - a0);
    }),
  );
}

/** Si un punto del plano cae dentro de un contorno cerrado. */
const estaDentro = ([x, z]: Punto, contorno: readonly Punto[]): boolean =>
  contorno.reduce((dentro, [x1, z1], i) => {
    const [x0, z0] = contorno.at(i - 1) ?? [x1, z1];
    return z0 > z !== z1 > z && x < ((x1 - x0) * (z - z0)) / (z1 - z0) + x0 ? !dentro : dentro;
  }, false);

/** Si una caja, una de sus copias o un recorte de papel se cruza entre el ojo y un punto. Lo redondo no se cuenta. */
function loTapa(solido: Solido, ojo: V3, donde: V3): boolean {
  if (solido.forma !== 'caja' && solido.forma !== 'hoja') return false;
  const [x, y, z, w] = cuaternion(solido.giro ?? [0, 0, 0]);
  const alReves = [-x, -y, -z, w] as const;
  const desdeUna = (corrida: V3): V3 => girar(resta(resta(ojo, solido.en), corrida), alReves);
  const [desde, hacia] = [desdeUna([0, 0, 0]), girar(resta(donde, ojo), alReves)];
  if (solido.forma === 'hoja') {
    const { contorno, huecos = [] } = solido.hoja;
    const t = -desde[1] / hacia[1];
    const enElPlano: Punto = [desde[0] + hacia[0] * t, desde[2] + hacia[2] * t];
    return (
      t > 0 &&
      t < 1 - 1e-4 &&
      estaDentro(enElPlano, contorno) &&
      !huecos.some((uno) => estaDentro(enElPlano, uno))
    );
  }
  const { mide, copias } = solido;
  const [nx, ny, nz] = copias?.cuantas ?? [1, 1, 1];
  const [px, py, pz] = copias?.paso ?? [0, 0, 0];
  return Array.from({ length: nx * ny * nz }, (_, i) => i).some((i) => {
    const corrida: V3 = [(i % nx) * px, Math.floor(i / (nx * nz)) * py, (Math.floor(i / nx) % nz) * pz];
    // Cada copia está girada en su sitio, y la fila no gira con ellas.
    const suyo = desdeUna(corrida);
    // Por dónde entra la mirada en cada par de caras y por dónde sale.
    const tramos = ([0, 1, 2] as const).map((eje) => {
      const [menor, mayor] = eje === 1 ? [0, mide[1]] : [-mide[eje] / 2, mide[eje] / 2];
      const [a, b] = [menor, mayor].map((cara) => (cara - suyo[eje]) / (hacia[eje] || 1e-9));
      return [Math.min(a ?? 0, b ?? 0), Math.max(a ?? 0, b ?? 0)] as const;
    });
    return (
      Math.max(0, ...tramos.map(([entra]) => entra)) < Math.min(1 - 1e-4, ...tramos.map(([, sale]) => sale))
    );
  });
}

/** Las parejas de letreros que se pisan en un dibujo, vistos desde donde se ve la lámina. */
export function losQueSePisan({ solidos, pose }: Pick<Montaje, 'solidos' | 'pose'>): readonly string[] {
  const marco = MARCOS[1366];
  const camara = camaraDe(pose, marco);
  const enPantalla = letrerosDe(solidos)
    .filter((uno) => loQueMide(uno, camara, marco) !== null)
    .map((uno) => {
      const letras = Array.from(uno.texto);
      const ocupa = letras.reduce((total, una) => total + (uno.deCodigo ? DE_CODIGO : deInterfaz(una)), 0);
      const [ancho, alto] = [
        por(uno.derecha, (ocupa * uno.cuerpo) / anchoDeLetra(uno.texto, uno.cuerpo)),
        por(uno.abajo, ALTO),
      ];
      const en = (x: number, y: number): V3 => suma(uno.centro, suma(por(ancho, x), por(alto, y)));
      const contorno = [en(-1, -1), en(1, -1), en(1, 1), en(-1, 1)].map((p): Punto => {
        const { x, y } = proyectar(camara, p);
        return [x * marco.ancho, y * marco.alto];
      });
      return { uno, en, contorno, mide: loQueMide(uno, camara, marco) ?? 0 };
    });
  const seVe = ({ uno, en }: (typeof enPantalla)[number]): boolean => {
    const puntos = [-0.9, -0.6, -0.3, 0, 0.3, 0.6, 0.9].flatMap((x) => [en(x, -0.7), en(x, 0), en(x, 0.7)]);
    const vistos = puntos.filter(
      (p) => !solidos.some((solido) => solido !== uno.solido && loTapa(solido, camara.ojo, p)),
    );
    return vistos.length > puntos.length * SE_NOTA;
  };
  return enPantalla.flatMap((una, i) =>
    enPantalla
      .slice(i + 1)
      .filter(
        (otra) =>
          loQueSeMeten(una.contorno, otra.contorno) > Math.min(una.mide, otra.mide) * 0.12 &&
          seVe(una) &&
          seVe(otra),
      )
      .map((otra) => `«${una.uno.texto}» y «${otra.uno.texto}»`),
  );
}

/** En qué paso se pisan dos letreros, y cuáles. */
export const dondeSePisan = (lamina: Lamina, { enReposo, enElPaso }: MontajeLeido): readonly string[] =>
  [
    { donde: 'en el papel', dibujo: enReposo },
    ...lamina.recorridos.flatMap(({ id, pasos }) =>
      pasos.map((_, paso) => ({ donde: `${id}, paso ${String(paso + 1)}`, dibujo: enElPaso(id, paso) })),
    ),
  ].flatMap(({ donde, dibujo }) =>
    niveles(dibujo).flatMap((nivel) => losQueSePisan(nivel).map((pareja) => `${donde}: ${pareja}`)),
  );
