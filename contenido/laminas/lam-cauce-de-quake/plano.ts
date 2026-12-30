/** El nivel visto desde arriba, con lo que hay dentro de él: lámparas, puerta, monstruo, ojo y las rayas de cada caso. */
import { caja, letra } from '#dominio/montaje/formas.ts';
import type { Solido, V3 } from '#dominio/montaje/montaje.ts';
import { cortesDe, estaMarcada, haLlegado, siguen } from './casos.ts';
import type { Estado, Pieza, Raya, Trazos } from './casos.ts';
import { ESTALLA, ejesDe } from './imagen.ts';
import { ALTO, LAMPARAS, PASO, PUERTA, RENDIJA, carasDe } from './nivel.ts';
import type { Cara, Punto } from './nivel.ts';
import {
  ARBOL,
  MESA,
  NIVEL_MIDE,
  MARCO,
  UNO,
  bola,
  enPlano,
  guardada,
  hilo,
  hiloGuardado,
  luzDe,
  pinturaDe,
} from './trazos.ts';
import type { Planta } from './trazos.ts';

const BASE = { x: -22.4, z: -12, ancho: 17.6, fondo: 20.5 } as const;
const EN_MEDIO: Planta = [BASE.x + BASE.ancho / 2, BASE.z + BASE.fondo / 2];
const CUENTA = { z: 8.8, fondo: 3.2 } as const;

const SUELO = 0.1;
const [ALTA, BAJA] = [1.1, 0.19];
/** Por encima de las paredes, para que nada tape las rayas que las cruzan. */
const POR_ENCIMA = 1.3;

/* — Las paredes ———————————————————————————————————————————————————————————————————————————————————— */

interface Trecho {
  readonly id: string;
  readonly cara: Cara;
  readonly desde: number;
  readonly hasta: number;
  /** El trozo que se quita al hacer una obra. */
  readonly quita?: 'conPaso' | 'conRendija';
  /** Cómo se llama lo que queda a cada lado una vez hecha. */
  readonly deObra?: readonly ['conPaso' | 'conRendija', string];
}
/** Las paredes, partidas de antemano por donde se les va a quitar un trozo. */
const TRECHOS: readonly Trecho[] = carasDe().flatMap((cara): readonly Trecho[] => {
  const { id, desde, hasta } = cara;
  const obra =
    id === 'salon-este' || id === 'pasillo-oeste'
      ? ({ quita: 'conPaso', hueco: PASO } as const)
      : id === 'entrada-oeste'
        ? ({ quita: 'conRendija', hueco: RENDIJA } as const)
        : null;
  if (obra === null) return [{ id, cara, desde, hasta }];
  const { quita, hueco } = obra;
  return [
    { id: `${id}/1`, cara, desde, hasta: hueco.desde, deObra: [quita, `${id}-1`] },
    { id: `${id}/hueco`, cara, desde: hueco.desde, hasta: hueco.hasta, quita },
    { id: `${id}/2`, cara, desde: hueco.hasta, hasta, deObra: [quita, `${id}-2`] },
  ];
});
/** Las dos caras de un muro van pegadas, cada una del lado de su sala. */
const GRUESO = 0.13;

function paredes(estado: Estado): readonly Solido[] {
  const { obra } = estado.nivel;
  const quedan = siguen(estado);
  return TRECHOS.map(({ id, cara, desde, hasta, quita, deObra }) => {
    const { eje, en, mira } = cara;
    const largo = (hasta - desde) * UNO;
    const [x, z] = enPlano(eje === 0 ? [en, (desde + hasta) / 2] : [(desde + hasta) / 2, en]);
    const quitada = quita !== undefined && obra[quita] === true;
    const nombre = deObra !== undefined && obra[deObra[0]] === true ? deObra[1] : cara.id;
    const [material, tono] = pinturaDe(cara.id);
    const aUnLado = (mira * GRUESO) / 2;
    return caja(
      `pared/${id}`,
      'nivel',
      eje === 0 ? [x + aUnLado, quitada ? 0.1 : MESA, z] : [x, quitada ? 0.1 : MESA, z - aUnLado],
      [
        eje === 0 ? GRUESO : largo,
        quitada ? 0.12 : quedan.has(nombre) ? ALTA : BAJA,
        eje === 0 ? largo : GRUESO,
      ],
      material,
      { tono, aparte: [0, 1.4, 0], turno: 0.1 },
    );
  });
}

/* — El suelo ——————————————————————————————————————————————————————————————————————————————————————— */

/** Dónde se escribe el número de cada hoja, donde no lo tape nada, y lo que mide. Los del fondo son algo mayores. */
const NUMEROS: ReadonlyMap<number, readonly [en: Punto, alto: number]> = new Map([
  [1, [[21.7, 23.7], 1.45]],
  [2, [[17, 14.6], 1.35]],
  [3, [[3.5, 25.6], 1.45]],
  [4, [[9.8, 13.2], 1.35]],
  [5, [[5.75, 19.7], 1.35]],
  [6, [[5.75, 13.8], 1.35]],
  [7, [[2.8, 17.4], 1.35]],
  [8, [[19.6, 4], 1.35]],
  [9, [[4.9, 5.6], 1.35]],
]);

function suelos(estado: Estado): readonly Solido[] {
  const { nivel, marcas, cortes } = estado;
  const numeradas = cortes === cortesDe(nivel.arbol).length;
  return nivel.hojas.map(({ numero, marco: [x0, y0, x1, y1] }) => {
    const centro: Punto = [(x0 + x1) / 2, (y0 + y1) / 2];
    const [x, z] = enPlano(centro);
    const clara = !haLlegado(estado, 'marcas') || estaMarcada(marcas, numero);
    const [[nx, ny], alto] = NUMEROS.get(numero) ?? [centro, 1.35];
    return caja(
      `suelo/${String(numero)}`,
      'nivel',
      [x, MESA, z],
      [(x1 - x0) * UNO, SUELO, (y1 - y0) * UNO],
      clara ? 'papel' : 'plastico',
      {
        tono: clara ? 0 : -0.1,
        canto: 0.01,
        aparte: [0, 0.4, 0],
        turno: 0,
        impresos: numeradas
          ? [
              letra(String(numero), alto, [(nx - centro[0]) * UNO, (centro[1] - ny) * UNO], {
                tinta: clara ? 'tinta' : 'claro',
              }),
            ]
          : [],
      },
    );
  });
}

/** El relleno del pilar, que no es ninguna hoja. */
const macizo = (): Solido => {
  const [x, z] = enPlano([6, 16]);
  return caja('suelo/pilar', 'nivel', [x, MESA, z], [2 * UNO, SUELO + 0.05, 2 * UNO], 'oxido', {
    tono: -0.35,
    aparte: [0, 0.4, 0],
    turno: 0,
  });
};

/** Cada corte va de lado a lado del trozo que parte. Recién hecho es una cuchilla, y después, una raya en el suelo. */
function cortes(estado: Estado): readonly Solido[] {
  const { nivel, cortes: hechos, recientes } = estado;
  const alza = luzDe(estado, 'cortes') === 1;
  return cortesDe(nivel.arbol).map(({ eje, en, marco: [x0, y0, x1, y1] }, i) => {
    const id = `corte/${String(i)}`;
    if (i >= hechos) return guardada(id, 'nivel', EN_MEDIO, 'cobre');
    const [desde, hasta] =
      eje === 0
        ? [Math.max(0, y0), Math.min(NIVEL_MIDE.fondo, y1)]
        : [Math.max(0, x0), Math.min(NIVEL_MIDE.ancho, x1)];
    const [x, z] = enPlano(eje === 0 ? [en, (desde + hasta) / 2] : [(desde + hasta) / 2, en]);
    const largo = (hasta - desde) * UNO;
    const reciente = alza && i >= recientes;
    return caja(
      id,
      'nivel',
      [x, MESA, z],
      [eje === 0 ? 0.07 : largo, reciente ? 1.25 : SUELO + 0.05, eje === 0 ? largo : 0.07],
      'cobre',
      { luz: reciente ? 0.6 : 0, canto: 0.01, aparte: [0, 0.9, 0], turno: 0.1 },
    );
  });
}

/** El suelo del paso nuevo, mientras se habla de él. */
function hueco(estado: Estado): Solido {
  const id = 'nivel/hueco';
  if (luzDe(estado, 'paso') === 0) return guardada(id, 'nivel', EN_MEDIO, 'dato');
  const [x, z] = enPlano([PASO.en, (PASO.desde + PASO.hasta) / 2]);
  return caja(id, 'nivel', [x, MESA + SUELO, z], [0.7, 0.05, (PASO.hasta - PASO.desde) * UNO - 0.1], 'dato', {
    luz: 1,
    turno: 0,
  });
}

/* — Lo que hay dentro ——————————————————————————————————————————————————————————————————————————————— */

/** Las lámparas cuelgan cerca del techo, y en el dibujo quedan a la misma parte de lo que miden las paredes. */
const COLGADA = (alto: number): number => MESA + (ALTA * alto) / ALTO;
const BOMBILLA = 0.56;
const lamparas = (estado: Estado): readonly Solido[] =>
  LAMPARAS.map(({ en, alto }, i) => {
    const [x, z] = enPlano(en);
    return bola(`lampara/${String(i)}`, 'lamparas', [x, COLGADA(alto) - BOMBILLA / 2, z], BOMBILLA, 'oro', {
      luz: luzDe(estado, `lampara-${String(i)}`),
      aparte: [0, 2.2, 0],
      turno: 0.2,
    });
  });

function explosion({ explosion: suya }: Estado): Solido {
  const id = 'explosion';
  const lejos = enPlano([20, 25]);
  if (suya === null) return bola(id, 'lamparas', [lejos[0], 0.08, lejos[1]], 0.1, 'dato');
  const [x, z] = enPlano(suya.en);
  return bola(id, 'lamparas', [x, MESA + SUELO, z], 1.9 * (suya.alcance / ESTALLA), 'dato', { luz: 1 });
}

function puerta(estado: Estado): Solido {
  const [x, z] = enPlano([(PUERTA.desde + PUERTA.hasta) / 2, PUERTA.en]);
  const [material, tono] = pinturaDe('puerta');
  return caja(
    'puerta',
    'puerta',
    [x, MESA, z],
    [(PUERTA.hasta - PUERTA.desde) * UNO, estado.puertaCerrada ? ALTA + 0.12 : SUELO + 0.06, 0.34],
    material,
    { tono, luz: 0.5 * luzDe(estado, 'puerta'), aparte: [0, 2, 0], turno: 0.2 },
  );
}

function monstruo(estado: Estado): readonly Solido[] {
  const [x, z] = enPlano(estado.monstruo);
  const luz = 0.5 * luzDe(estado, 'monstruo');
  const [material, tono] = ['laca', -0.35] as const;
  const mas = { tono, luz, aparte: [0, 2.2, 0], turno: 0.2 } as const;
  return [
    {
      id: 'monstruo/cuerpo',
      pieza: 'monstruo',
      forma: 'cilindro',
      en: [x, MESA + SUELO, z],
      mide: [1, 0.85, 1],
      material,
      ...mas,
    },
    bola('monstruo/cabeza', 'monstruo', [x, MESA + SUELO + 0.8, z], 0.66, material, mas),
  ];
}

const ALTO_DEL_OJO = MESA + POR_ENCIMA;
function ojo(estado: Estado): readonly Solido[] {
  const { ojo: aqui, enJuego } = estado;
  const [x, z] = enPlano(aqui.en);
  if (!enJuego)
    return [
      bola('ojo', 'ojo', [x, 0.05, z], 0.2, 'papel'),
      bola('ojo/pupila', 'ojo', [x, 0.08, z], 0.1, 'resina'),
      caja('ojo/pie', 'ojo', [x, 0.05, z], [0.1, 0.1, 0.1], 'resina'),
      hiloGuardado('piramide/izquierda', 'piramide', [x, z]),
      hiloGuardado('piramide/derecha', 'piramide', [x, z]),
    ];
  const { delante, derecha } = ejesDe(aqui);
  const luz = luzDe(estado, 'ojo');
  // Al separarse se acerca a quien mira, porque subiendo recto taparía el número de su hoja.
  const mas = { aparte: [0, 2.2, 1.2], turno: 0.2 } as const;
  /** Hasta el borde del nivel, por una de las dos caras de la pirámide. */
  const raya = (id: string, mano: 1 | -1): Solido => {
    const hacia: Punto = [delante[0] + mano * derecha[0], delante[1] + mano * derecha[1]];
    const veces = ([0, 1] as const).map((eje) => {
      const tope = hacia[eje] > 0 ? (eje === 0 ? NIVEL_MIDE.ancho : NIVEL_MIDE.fondo) : 0;
      return Math.abs(hacia[eje]) < 1e-6 ? Infinity : (tope - aqui.en[eje]) / hacia[eje];
    });
    if (!haLlegado(estado, 'recorrido')) return hiloGuardado(id, 'piramide', [x, z]);
    const t = Math.min(...veces);
    const [fx, fz] = enPlano([aqui.en[0] + hacia[0] * t, aqui.en[1] + hacia[1] * t]);
    return hilo(id, 'piramide', [x, ALTO_DEL_OJO, z], [fx, ALTO_DEL_OJO, fz], 0.09, 'cobre', {
      luz: 0.7 * luzDe(estado, 'piramide'),
      ...mas,
    });
  };
  return [
    bola('ojo', 'ojo', [x, ALTO_DEL_OJO - 0.5, z], 1, 'papel', { tono: 0.3, luz: 0.6 * luz, ...mas }),
    bola(
      'ojo/pupila',
      'ojo',
      [x + 0.33 * delante[0], ALTO_DEL_OJO - 0.2, z - 0.33 * delante[1]],
      0.52,
      'resina',
      mas,
    ),
    caja('ojo/pie', 'ojo', [x, MESA, z], [0.16, ALTO_DEL_OJO - MESA - 0.4, 0.16], 'resina', mas),
    raya('piramide/izquierda', -1),
    raya('piramide/derecha', 1),
  ];
}

/* — Las rayas ——————————————————————————————————————————————————————————————————————————————————————— */

/** De quién es cada raya, cuántos tramos y golpes puede tener, y dónde espera cuando no se traza. */
const RAYAS: Readonly<
  Record<
    keyof Trazos,
    { readonly pieza: Pieza; readonly tramos: number; readonly golpes: number; readonly espera: Planta }
  >
> = {
  vista: { pieza: 'listas', tramos: 1, golpes: 0, espera: [16.7, 6] },
  luz: { pieza: 'luz', tramos: 2, golpes: 2, espera: [18, -9] },
  mirada: { pieza: 'ojo', tramos: 1, golpes: 3, espera: EN_MEDIO },
  fuga: { pieza: 'nivel', tramos: 3, golpes: 0, espera: EN_MEDIO },
};
const segmentosDe = (rayas: readonly Raya[]): readonly (readonly [Punto, Punto])[] =>
  rayas.flatMap(({ puntos }) =>
    puntos.flatMap((punto, i) => {
      const otro = puntos[i + 1];
      return otro === undefined ? [] : [[punto, otro] as const];
    }),
  );
function rayas(estado: Estado, cual: keyof Trazos): readonly Solido[] {
  const { pieza, tramos, golpes, espera } = RAYAS[cual];
  const suyas = estado.trazos[cual] ?? [];
  const segmentos = segmentosDe(suyas);
  const choca = suyas.flatMap((raya) => raya.golpes);
  const alto =
    cual === 'mirada' ? ALTO_DEL_OJO : cual === 'luz' ? COLGADA(LAMPARAS[0]?.alto ?? 0) : MESA + 0.62;
  const aLo = (punto: Punto): V3 => {
    const [x, z] = enPlano(punto);
    return [x, alto, z];
  };
  return [
    ...Array.from({ length: tramos }, (_, i): Solido => {
      const id = `raya/${cual}/${String(i)}`;
      const segmento = segmentos[i];
      if (segmento === undefined) return hiloGuardado(id, pieza, espera, 'dato');
      const [de, a] = segmento;
      return hilo(id, pieza, aLo(de), aLo(a), 0.1, 'dato', { luz: 1 });
    }),
    ...Array.from({ length: golpes }, (_, i): Solido => {
      const id = `golpe/${cual}/${String(i)}`;
      const golpe = choca[i];
      if (golpe === undefined) return guardada(id, pieza, espera, 'dato');
      const [x, y, z] = aLo(golpe);
      // En la mirada, el primero es el que se ve, y los otros son los que quedan detrás.
      const primero = cual !== 'mirada' || i === 0;
      const ancho = primero ? 0.62 : 0.42;
      return caja(id, pieza, [x, y - ancho / 2, z], [ancho, ancho, ancho], primero ? 'dato' : 'papel', {
        luz: primero ? 1 : 0,
      });
    }),
  ];
}

/** Lo que se lleva contado. El cartel está debajo del plano, y cuando se mira el árbol se pone debajo del árbol. */
const cuenta = ({ cuenta: renglones, cartel }: Estado): Solido =>
  caja(
    'cuenta',
    cartel,
    cartel === 'arbol' || cartel === 'marcas'
      ? [ARBOL.x + ARBOL.ancho / 2, 0, ARBOL.z + ARBOL.fondo + 0.15 + CUENTA.fondo / 2]
      : [EN_MEDIO[0], 0, CUENTA.z + CUENTA.fondo / 2],
    [BASE.ancho, MESA, CUENTA.fondo],
    'papel',
    {
      impresos: renglones.map((texto, i) => letra(texto, 1.15, [0, (i - 0.5) * 1.42])),
      aparte: [0, 0, 0.6],
      turno: 0,
    },
  );

export const plano = (estado: Estado): readonly Solido[] => [
  caja('plano', 'nivel', [EN_MEDIO[0], 0, EN_MEDIO[1]], [BASE.ancho, MESA, BASE.fondo], 'carton', {
    luz: MARCO * luzDe(estado, 'nivel'),
  }),
  ...suelos(estado),
  macizo(),
  hueco(estado),
  ...cortes(estado),
  ...paredes(estado),
  ...lamparas(estado),
  explosion(estado),
  puerta(estado),
  ...monstruo(estado),
  ...ojo(estado),
  ...rayas(estado, 'vista'),
  ...rayas(estado, 'luz'),
  ...rayas(estado, 'mirada'),
  ...rayas(estado, 'fuga'),
  cuenta(estado),
];
