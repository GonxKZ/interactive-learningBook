/**
 * Un trozo de la rosquilla como un rompecabezas, en tres pisos. Cada ficha es un grupo de verdad, con su contorno y sus
 * vértices, que son las cabezas de alfiler. El alambre de cobre es el borde que no se toca: arriba está otra vez, igual,
 * y dentro de él las fichas son la mitad y están partidas por otro sitio. Al fondo, la rosquilla que queda al final.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, letra, pasosDe } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Material, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';
import {
  BORDE_DE_ARRIBA,
  BORDE_DE_LOS_CUATRO,
  BORDES_DE_DENTRO,
  CUATRO,
  EL_QUE_ESTABA_FUERA,
  LOS_DOS,
  LOS_OTROS_DOS,
  NIVEL_DOS,
  RAIZ,
  SUS_VECINOS,
} from './trozo.ts';
import type { Grupo, Vertice } from './trozo.ts';

export interface Estado {
  /** Los cuatro de abajo: en su sitio, un poco levantados o guardados porque se dibujan sus padres. */
  readonly cuatro: 'puestos' | 'levantados' | 'guardados';
  /** Los bordes que hay entre ellos, antes o después de quitarlos. */
  readonly porDentro: 'estan' | 'fuera';
  /** Lo que se está contando, que es lo que se enciende. */
  readonly cuenta:
    'todo' | 'cuatro' | 'por-fuera' | 'por-dentro' | 'dos' | 'medida' | 'otros-cuatro' | 'raiz' | 'corte';
}
export const REPOSO: Estado = { cuatro: 'puestos', porDentro: 'estan', cuenta: 'todo' };
export const estadoDelPaso = pasosDe<Estado>({
  'subir-un-nivel': [
    { cuatro: 'levantados', porDentro: 'estan', cuenta: 'cuatro' },
    { cuatro: 'puestos', porDentro: 'estan', cuenta: 'por-fuera' },
    { cuatro: 'puestos', porDentro: 'fuera', cuenta: 'por-dentro' },
    { cuatro: 'puestos', porDentro: 'fuera', cuenta: 'dos' },
    { cuatro: 'puestos', porDentro: 'estan', cuenta: 'medida' },
    { cuatro: 'puestos', porDentro: 'estan', cuenta: 'otros-cuatro' },
    { cuatro: 'puestos', porDentro: 'estan', cuenta: 'raiz' },
    { cuatro: 'guardados', porDentro: 'fuera', cuenta: 'corte' },
  ],
}) satisfies EstadoDelPaso<Estado>;

/* — Los sitios ————————————————————————————————————————————————————————————————————— */

/** Un paso alrededor del tubo mide la mitad que uno alrededor de la rosquilla. */
const HONDO = 0.53;
/** El vértice que cae en medio de la mesa. */
const MEDIO: Vertice = [11, 13.5];
type Piso = 0 | 1 | 2;
/** Cada piso está más alto y más atrás que el de abajo, para que no lo tape. */
const PISOS: readonly (readonly [x: number, y: number, z: number])[] = [
  [0, 0.6, 6],
  [2.5, 9.2, 0],
  [5, 16.8, -6],
];
const FICHA = 0.5;
const enElPiso = (piso: Piso, [vuelta, tubo]: Vertice, y = 0): V3 => {
  const [derecha = 0, alto = 0, atras = 0] = PISOS[piso] ?? [];
  return [derecha + vuelta - MEDIO[0], alto + y, atras - (tubo - MEDIO[1]) * HONDO];
};

/* — Las fichas ————————————————————————————————————————————————————————————————————— */

const centroDe = (puntos: readonly Vertice[]): Vertice => {
  const suma = puntos.reduce<Vertice>(([a, b], [c, d]) => [a + c, b + d], [0, 0]);
  return [suma[0] / puntos.length, suma[1] / puntos.length];
};

/** Si un punto está dentro de un contorno o en su borde. */
function estaDentro([x, y]: Vertice, contorno: readonly Vertice[]): boolean {
  let dentro = false;
  for (const [i, [ax, ay]] of contorno.entries()) {
    const [bx, by] = contorno[(i + 1) % contorno.length] ?? [ax, ay];
    const lado = (bx - ax) * (y - ay) - (by - ay) * (x - ax);
    const entre =
      x >= Math.min(ax, bx) && x <= Math.max(ax, bx) && y >= Math.min(ay, by) && y <= Math.max(ay, by);
    if (lado === 0 && entre) return true;
    if (ay > y !== by > y && x < ax + ((y - ay) * (bx - ax)) / (by - ay)) dentro = !dentro;
  }
  return dentro;
}

const rango = (desde: number, hasta: number): readonly number[] =>
  Array.from({ length: hasta - desde + 1 }, (_, i) => desde + i);

/** Los vértices de un grupo. En el nivel 0 no se ha quitado ninguno. */
export function verticesDe({ contorno, vertices }: Grupo): readonly Vertice[] {
  if (vertices !== undefined) return vertices;
  const [xs, ys] = [contorno.map(([x]) => x), contorno.map(([, y]) => y)];
  return rango(Math.min(...ys), Math.max(...ys)).flatMap((y) =>
    rango(Math.min(...xs), Math.max(...xs))
      .map((x): Vertice => [x, y])
      .filter((punto) => estaDentro(punto, contorno)),
  );
}

interface ComoVa {
  readonly piso: Piso;
  readonly y?: number;
  readonly material: Material;
  readonly tono: number;
  readonly luz?: number;
  readonly aparte?: V3;
}

/** Una ficha con su contorno y, clavados en ella, sus vértices. */
function ficha(id: string, pieza: string, grupo: Grupo, como: ComoVa): readonly Solido[] {
  const { piso, y = 0, material, tono, luz = 0, aparte } = como;
  const centro = centroDe(grupo.contorno);
  const en = enElPiso(piso, centro, y);
  const suelto = ([vuelta, tubo]: Vertice): readonly [number, number] => [
    vuelta - centro[0],
    -(tubo - centro[1]) * HONDO,
  ];
  const mas: Mas = { luz, ...(aparte !== undefined && { aparte }) };
  return [
    {
      id,
      pieza,
      forma: 'hoja',
      en,
      material,
      tono,
      grosor: FICHA,
      hoja: { contorno: grupo.contorno.map(suelto) },
      ...mas,
    },
    {
      id: `${id}/vertices`,
      pieza,
      forma: 'nube',
      en: [en[0], en[1] + FICHA, en[2]],
      material: 'resina',
      diametro: 0.24,
      puntos: new Float32Array(
        verticesDe(grupo).flatMap((uno) => [
          ...suelto(uno).flatMap((n, eje) => (eje === 0 ? [n, 0] : [n])),
          1,
        ]),
      ),
      ...mas,
    },
  ];
}

/** Un alambre que va por encima de las fichas, de esquina en esquina. */
const alambre = (
  id: string,
  pieza: string,
  lineas: readonly (readonly Vertice[])[],
  cerrado: boolean,
  { piso, y = 0, material, radio }: { piso: Piso; y?: number; material: Material; radio: number },
  mas: Mas = {},
): readonly Solido[] =>
  lineas.flatMap((linea, cual) =>
    linea.slice(0, cerrado ? undefined : -1).map((punto, i): Solido => ({
      id: `${id}/${String(cual)}/${String(i)}`,
      pieza,
      forma: 'hilo',
      en: enElPiso(piso, punto, FICHA + y),
      hasta: enElPiso(piso, linea[(i + 1) % linea.length] ?? punto, FICHA + y),
      radio,
      material,
      ...mas,
    })),
  );

/* — Lo que se escribe ————————————————————————————————————————————————————————————— */

const CUERPO = 1.5;
const anchoDe = (texto: string): number => (texto.length * 0.6 + 0.8) * CUERPO;
const cartel = (
  id: string,
  pieza: string | null,
  en: V3,
  renglones: readonly string[],
  mas: Mas = {},
): Solido =>
  caja(
    id,
    pieza,
    en,
    [Math.max(...renglones.map(anchoDe)), 0.3, (renglones.length * 1.25 + 0.5) * CUERPO],
    'papel',
    {
      tono: 0.3,
      impresos: renglones.map((texto, i) =>
        letra(texto, CUERPO, [0, (i - (renglones.length - 1) / 2) * 1.25 * CUERPO]),
      ),
      ...mas,
    },
  );

/** Lo que hay entre lo que se junta y lo que sale: cada uno de los de arriba viene de todos los de abajo. */
const tirantes = (
  id: string,
  pieza: string,
  abajo: readonly Grupo[],
  arriba: readonly Grupo[],
  piso: 0 | 1,
  mas: Mas = {},
): readonly Solido[] =>
  abajo.flatMap((uno) =>
    arriba.map((otro): Solido => ({
      id: `${id}/${String(uno.numero)}-${String(otro.numero)}`,
      pieza,
      forma: 'hilo',
      en: enElPiso(piso, centroDe(uno.contorno), FICHA),
      hasta: enElPiso(piso === 0 ? 1 : 2, centroDe(otro.contorno)),
      radio: 0.06,
      material: 'tungsteno',
      ...mas,
    })),
  );

/* — La rosquilla del final ———————————————————————————————————————————————————————— */

/** Donde está un vértice de la rosquilla, con la misma fórmula que `malla.hpp`. */
function enLaRosquilla([vuelta, tubo]: Vertice): V3 {
  const [a, b] = [(2 * Math.PI * vuelta) / 256, (2 * Math.PI * tubo) / 128];
  const bulto = 0.02 * Math.sin(9 * a) * Math.sin(5 * b) + 0.004 * Math.sin(41 * a) * Math.sin(29 * b);
  const r = 0.35 + bulto;
  return [(1 + r * Math.cos(b)) * Math.cos(a), r * Math.sin(b), (1 + r * Math.cos(b)) * Math.sin(a)];
}
const ESCALA_DE_LA_RAIZ = 4.9;
const SITIO_DE_LA_RAIZ: V3 = [-20.5, 14.6, -4];
const rosquilla = (mas: Mas): readonly Solido[] => {
  const puntos = RAIZ.vertices.map((uno): V3 => {
    const [x, y, z] = enLaRosquilla(uno);
    const [cx, cy, cz] = SITIO_DE_LA_RAIZ;
    return [cx + x * ESCALA_DE_LA_RAIZ, cy + y * ESCALA_DE_LA_RAIZ, cz + z * ESCALA_DE_LA_RAIZ];
  });
  return RAIZ.aristas.flatMap(([a, b], i): readonly Solido[] => {
    const [en, hasta] = [puntos[a], puntos[b]];
    if (en === undefined || hasta === undefined) return [];
    return [
      {
        id: `raiz/${String(i)}`,
        pieza: 'raiz',
        forma: 'hilo',
        en,
        hasta,
        radio: 0.09,
        material: 'cobre',
        ...mas,
      },
    ];
  });
};

/* — La medida y la cámara ———————————————————————————————————————————————————————————— */

/** El radio de la esfera que envuelve a los cuatro, 0,3165, en lo que mide aquí un paso. */
const RADIO = 9.9;
const LADOS = 28;
/** La esfera de los cuatro, por donde corta al piso. La de los dos es la misma. */
const esfera = (piso: 0 | 1, mas: Mas): readonly Solido[] => {
  const [cx, , cz] = enElPiso(piso, centroDe(CUATRO.map(({ contorno }) => centroDe(contorno))));
  const [, y] = enElPiso(piso, [0, 0], FICHA + 0.5);
  const punto = (i: number): V3 => {
    const giro = (2 * Math.PI * i) / LADOS;
    return [cx + RADIO * Math.cos(giro), y, cz + RADIO * Math.sin(giro)];
  };
  return Array.from({ length: LADOS }, (_, i) => ({
    id: `esfera-${String(piso)}/${String(i)}`,
    pieza: 'medida',
    forma: 'hilo',
    en: punto(i),
    hasta: punto(i + 1),
    radio: 0.13,
    material: 'oro',
    ...mas,
  }));
};

const OJO: V3 = [-19.5, 1.9, 15.4];
/** Una cámara que mira a las fichas, y por dónde las ve. */
const camara = (mirando: boolean): readonly Solido[] => [
  caja('camara', 'corte', [OJO[0] - 1.6, 0.6, OJO[2]], [3, 2.2, 2.2], 'resina', { giro: [0, 24, 0] }),
  {
    id: 'camara/lente',
    pieza: 'corte',
    forma: 'cilindro',
    en: [OJO[0] + 0.3, 1.7, OJO[2] - 0.7],
    mide: [1.5, 1.2, 1.5],
    material: 'aluminio',
    giro: [0, 24, -90],
  },
  ...(mirando
    ? [...LOS_DOS, ...SUS_VECINOS].map((grupo): Solido => ({
        id: `camara/ve-${String(grupo.numero)}`,
        pieza: 'corte',
        forma: 'hilo',
        en: OJO,
        hasta: enElPiso(0, centroDe(grupo.contorno), FICHA),
        radio: 0.07,
        material: 'oro',
        luz: 0.7,
      }))
    : []),
];

/* — Todo junto —————————————————————————————————————————————————————————————————————— */

const DE_ESTOS = { material: 'ceramica', tonos: [0.35, -0.05, 0.12, -0.3] } as const;
const DE_LOS_OTROS = { material: 'oxido', tonos: [0.1, -0.35, -0.12, 0.3] } as const;
const DE_TODOS = { material: 'papel', tonos: [0, -0.3] } as const;

export function montaje(estado: Estado): Montaje {
  const { cuatro, porDentro, cuenta } = estado;
  const se = (...cuales: readonly Estado['cuenta'][]): number => (cuales.includes(cuenta) ? 0.7 : 0);
  const guardados = cuatro === 'guardados';
  /** Lo que se levantan los cuatro cuando se cogen. */
  const alza = cuatro === 'levantados' ? 1.6 : 0;
  /** Cada ficha se aparta de las demás de su piso, y cada piso, del de abajo. */
  const aparta = (piso: Piso, grupo: Grupo): V3 => {
    const [vuelta, tubo] = centroDe(grupo.contorno);
    return [(vuelta - MEDIO[0]) * 0.18, piso * 5, -(tubo - MEDIO[1]) * HONDO * 0.18 - piso * 2];
  };
  const fichas = (
    pieza: string,
    grupos: readonly Grupo[],
    { material, tonos }: { readonly material: Material; readonly tonos: readonly number[] },
    como: { readonly piso: Piso; readonly y?: number; readonly luz?: number },
  ): readonly Solido[] =>
    grupos.flatMap((grupo, i) =>
      ficha(`grupo-${String(grupo.numero)}`, pieza, grupo, {
        material,
        tono: tonos[i % tonos.length] ?? 0,
        aparte: aparta(como.piso, grupo),
        ...como,
      }),
    );
  const solidos: readonly Solido[] = [
    caja('mesa', null, [0, 0, 6], [36, 0.6, 24], 'carton', { tono: 0.25 }),
    // Abajo, la malla original. Si se dibujan sus padres, los cuatro no están.
    ...(guardados ? [] : fichas('hojas/cuatro', CUATRO, DE_ESTOS, { piso: 0, y: alza, luz: se('cuatro') })),
    ...fichas('hojas', SUS_VECINOS, DE_LOS_OTROS, { piso: 0, luz: se('corte') }),
    ...alambre(
      'por-fuera',
      'hojas/por-fuera',
      BORDE_DE_LOS_CUATRO,
      true,
      { piso: 0, y: alza, material: 'cobre', radio: cuenta === 'por-fuera' ? 0.26 : 0.14 },
      { luz: se('por-fuera') },
    ),
    ...(porDentro === 'fuera' && cuenta !== 'por-dentro'
      ? []
      : alambre(
          'por-dentro',
          'hojas/por-dentro',
          BORDES_DE_DENTRO,
          false,
          { piso: 0, y: porDentro === 'fuera' ? 2.6 : alza, material: 'plastico', radio: 0.13 },
          { luz: se('por-dentro') },
        )),
    cartel('cartel-0', 'hojas', [9.4, 0.6, 14.4], ['512 grupos', '65 536 triángulos']),
    // En medio, la mitad de triángulos.
    ...fichas('arriba/dos', LOS_DOS, DE_ESTOS, {
      piso: guardados ? 0 : 1,
      luz: se('dos', 'otros-cuatro', 'corte'),
    }),
    ...fichas('arriba', LOS_OTROS_DOS, DE_LOS_OTROS, { piso: 1, luz: se('otros-cuatro') }),
    ...alambre(
      'por-fuera-arriba',
      'arriba/otros-cuatro',
      BORDE_DE_ARRIBA,
      true,
      { piso: 1, material: 'cobre', radio: 0.14 },
      { luz: se('otros-cuatro') },
    ),
    ...alambre('estaba-fuera', 'arriba/otros-cuatro', EL_QUE_ESTABA_FUERA, false, {
      piso: 1,
      y: 0.05,
      material: 'plastico',
      radio: cuenta === 'otros-cuatro' ? 0.24 : 0.13,
    }),
    ...(guardados ? [] : tirantes('de-cuatro-a-dos', 'arriba/dos', CUATRO, LOS_DOS, 0, { luz: se('dos') })),
    ...tirantes('de-los-otros', 'arriba', SUS_VECINOS, LOS_OTROS_DOS, 0),
    cartel('cartel-1', 'arriba', [11.9, 9.2, 8.2], ['258 grupos', '32 768 triángulos']),
    // Arriba, otra vez la mitad.
    ...fichas('raiz', NIVEL_DOS, DE_TODOS, { piso: 2, luz: 0 }),
    ...tirantes(
      'de-los-cuatro-de-arriba',
      'raiz',
      [...(guardados ? [] : LOS_DOS), ...LOS_OTROS_DOS],
      NIVEL_DOS,
      1,
    ),
    cartel('cartel-2', 'raiz', [14.4, 16.8, 2.2], ['132 grupos', '16 392 triángulos']),
    ...rosquilla({ luz: se('raiz') }),
    cartel('cartel-3', 'raiz', [-20.5, 10.4, 3.4], ['1 grupo', '74 triángulos'], { luz: se('raiz') * 0.4 }),
    cartel('medida', 'medida', [-20.5, 5.6, 9.2], ['se aparta', '0,0029'], { luz: se('medida') * 0.4 }),
    ...(cuenta === 'medida' ? [...esfera(0, { luz: 0.7 }), ...esfera(1, { luz: 0.7 })] : []),
    ...camara(cuenta === 'corte'),
    cartel('corte', 'corte', [-20.5, 0.6, 20.6], ['desde a 4', '304 grupos'], { luz: se('corte') * 0.4 }),
  ];
  return conCamara(solidos, { grados: -14, altura: 40 });
}
