/**
 * Las siete etapas, una detrás de otra, y delante la memoria. En la placa de cada una va cuántas cosas han salido de ella:
 * tres, tres, una y, de golpe, cuarenta y ocho. Las dos que se pueden programar llevan metida una hoja con su programa, que
 * es el del capítulo. Las otras son bloques cerrados.
 *
 * El triángulo es el de la lámina que lo rasteriza, y sus cuentas salen del mismo sitio.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, flecha, letra, medidaDe, pasosDe } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Material, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';
import {
  EN_EL_OBJETO,
  ENFRENTE,
  ESQUINAS,
  FRAGMENTOS,
  LADO,
  VERTICES,
} from '../lam-triangulo-rasterizado/raster.ts';
import type { Fragmento, Vertice } from '../lam-triangulo-rasterizado/raster.ts';

const ETAPAS = ['leer', 'colocar', 'recortar', 'buscar', 'adelantada', 'colorear', 'mezclar'] as const;
type Etapa = (typeof ETAPAS)[number];
/** Lo que pone en su placa. El nombre entero lo escribe la lámina al contarla. */
const EN_LA_PLACA: Readonly<Record<Etapa, string>> = {
  leer: 'leer',
  colocar: 'vértices',
  recortar: 'recortar',
  buscar: 'rasterizar',
  adelantada: 'prueba',
  colorear: 'fragmentos',
  mezclar: 'mezclar',
};

export interface Estado {
  readonly mira: Etapa | 'bufer' | 'imagen' | null;
  /** Cuántas etapas han hecho ya su trabajo. */
  readonly hechas: number;
  /** Si delante hay otra cosa ya dibujada. */
  readonly tapado: boolean;
  /** Si los colores han llegado a la imagen. */
  readonly pintado: boolean;
}
export const REPOSO: Estado = { mira: null, hechas: ETAPAS.length, tapado: false, pintado: true };
const enLaEtapa = (mira: Etapa, tapado: boolean): Estado => ({
  mira,
  hechas: ETAPAS.indexOf(mira) + 1,
  tapado,
  pintado: false,
});
export const estadoDelPaso = pasosDe<Estado>({
  'de-48-bytes-a-48-pixeles': [
    { mira: 'bufer', hechas: 0, tapado: false, pintado: false },
    ...ETAPAS.map((etapa) => enLaEtapa(etapa, false)),
    { ...REPOSO, mira: 'imagen' },
  ],
  'uno-que-no-se-ve': (['leer', 'colocar', 'buscar', 'adelantada'] as const).map((etapa) =>
    enLaEtapa(etapa, true),
  ),
}) satisfies EstadoDelPaso<Estado>;

const conComa = (numero: number, decimales = 2): string =>
  String(Number(numero.toFixed(decimales)))
    .replace('.', ',')
    .replace('-', '−');

// — Medidas ——————————————————————————————————————————————————————————————————————————————————

const PASO = 4;
const enX = (etapa: Etapa): number => (ETAPAS.indexOf(etapa) - (ETAPAS.length - 1) / 2) * PASO;
const MAQUINA: V3 = [3.6, 1.7, 3.6];
/** Por dónde entran los cables: a un lado, para no pasar por delante de la placa. */
const BOCA = 1.71;
const ENCIMA = MAQUINA[1];
const MEMORIA = 6;
/** Lo que mide un píxel en las pantallas pequeñas. */
const PIXEL = 0.2;
type Plano = readonly [x: number, z: number];
/** De la pantalla de dieciséis por dieciséis a su sitio, con el centro en medio y la y hacia el fondo. */
const enPequeno = (x: number, y: number): Plano => [(x - LADO / 2) * PIXEL, (LADO / 2 - y) * PIXEL];

const TINTE: Readonly<Record<Vertice, { readonly material: Material; readonly tono: number }>> = {
  rojo: { material: 'cobre', tono: 0.1 },
  verde: { material: 'laca', tono: 1 },
  azul: { material: 'silicio', tono: 0.3 },
};
const quienManda = ({ corregidos }: Fragmento): Vertice =>
  VERTICES.reduce((mejor, uno) => (corregidos[uno] > corregidos[mejor] ? uno : mejor));
/** Lo cerca que está, de alto: lo de delante tapa a lo de detrás porque está encima. */
const cerca = (z: number): number => (1 - z) * 1.8;
const Z_DE_LO_DE_DELANTE = 0.3;

/** Un letrero recostado que mira a quien lee. `en` es donde se apoya, que es su borde de abajo. */
const RECOSTADO = 56;
const EN_RADIANES = (RECOSTADO * Math.PI) / 180;
function cartel(
  id: string,
  pieza: string,
  [x, y, z]: V3,
  impresos: readonly (readonly [texto: string, cuerpo: number])[],
  { ancho: comoPoco = 0, ...mas }: Mas & { readonly ancho?: number } = {},
): Solido {
  const altos = impresos.map(([, cuerpo]) => cuerpo * 1.25);
  const fondo = altos.reduce((suma, alto) => suma + alto, 0.3);
  const ancho = Math.max(
    comoPoco,
    ...impresos.map(([texto, cuerpo]) => medidaDe({ renglones: [texto], cuerpo })[0] - 0.7 * cuerpo),
  );
  let va = -fondo / 2 + 0.15;
  const letras = impresos.flatMap(([texto, cuerpo], i) => {
    const alto = altos[i] ?? 0;
    va += alto;
    return texto === '' ? [] : [letra(texto, cuerpo, [0, va - alto / 2])];
  });
  return caja(
    id,
    pieza,
    [x, y + (Math.sin(EN_RADIANES) * fondo) / 2, z - (Math.cos(EN_RADIANES) * fondo) / 2],
    [ancho, 0.1, fondo],
    'papel',
    { giro: [RECOSTADO, 0, 0], impresos: letras, ...mas },
  );
}

const SUBE: Mas = { aparte: [0, 0.5, 0] };
const bola = (id: string, pieza: string, [x, y, z]: V3, mide: number, cual: Vertice): Solido => ({
  id,
  pieza,
  forma: 'esfera',
  en: [x, y, z],
  mide: [mide, mide, mide],
  ...TINTE[cual],
  ...SUBE,
});

// — Las máquinas ————————————————————————————————————————————————————————————————————————————

/** Lo que ha salido de cada una. Un triángulo tapado se queda en la prueba. */
const salen = (etapa: Etapa, tapado: boolean): number => {
  if (etapa === 'leer' || etapa === 'colocar') return VERTICES.length;
  if (etapa === 'recortar') return 1;
  return tapado && etapa !== 'buscar' ? 0 : FRAGMENTOS.length;
};
/** Las que se programan llevan metida su hoja: es lo que hace cada programa del capítulo, tal como está escrito. */
const PROGRAMAS: Partial<
  Readonly<Record<Etapa, { readonly renglones: readonly string[]; readonly cuerpo: number }>>
> = {
  colocar: {
    renglones: ['gl_Position =', '  proyeccion * vista', '  * modelo * vec4(…);'],
    cuerpo: 0.32,
  },
  colorear: { renglones: ['pixel = tinte;'], cuerpo: 0.4 },
};

function maquinas({ hechas, tapado }: Estado): readonly Solido[] {
  // Si en la prueba no queda ninguno, ya se sabe lo que harán las demás.
  const sabidas = tapado && hechas > ETAPAS.indexOf('adelantada') ? ETAPAS.length : hechas;
  const cada = ETAPAS.flatMap((etapa, lugar): readonly Solido[] => {
    const x = enX(etapa);
    const programa = PROGRAMAS[etapa];
    return [
      caja(`${etapa}/cuerpo`, etapa, [x, 0, 0], MAQUINA, programa === undefined ? 'aluminio' : 'laca', {
        tono: programa === undefined ? -0.1 : 0.7,
        canto: 0.12,
      }),
      cartel(
        `${etapa}/placa`,
        etapa,
        [x - 0.13, 0, MAQUINA[2] / 2 + 1.35],
        [
          [EN_LA_PLACA[etapa], 0.54],
          [lugar < sabidas ? String(salen(etapa, tapado)) : '', 1.05],
        ],
        { ancho: 3.45, aparte: [0, 0, 0.3] },
      ),
      ...(programa === undefined
        ? []
        : [
            cartel(
              `${etapa}/programa`,
              etapa,
              [x, ENCIMA + 0.3, -0.85],
              // Lo de dentro se lee de cerca. En un teléfono queda el nombre, que dice que aquí va un programa.
              [['main()', 0.57], ...programa.renglones.map((renglon) => [renglon, programa.cuerpo] as const)],
              { ancho: 3.1, aparte: [0, 0.3, -0.2] },
            ),
          ]),
      ...(lugar === 0
        ? []
        : [
            {
              id: `${etapa}/tubo`,
              pieza: 'etapas',
              forma: 'hilo' as const,
              en: [x - PASO / 2 - 0.4, 0.85, 0] as const,
              hasta: [x - PASO / 2 + 0.4, 0.85, 0] as const,
              radio: 0.32,
              material: 'cobre' as const,
              tono: -0.2,
            },
          ]),
    ];
  });
  return [
    caja('suelo', 'etapas', [0, -0.4, 0.5], [ETAPAS.length * PASO + 0.4, 0.4, 6.2], 'carton', { tono: 0.1 }),
    ...cada,
  ];
}

// — Lo que sale de cada una ——————————————————————————————————————————————————————————————————

/** Tres posiciones, ya como números, con su color al lado. */
const atributos = (): readonly Solido[] =>
  VERTICES.flatMap((cual, i) => {
    const [x, y] = EN_EL_OBJETO[cual];
    const z = -0.95 + i * 1.15;
    const en = enX('leer');
    return [
      cartel(`leer/${cual}`, 'leer', [en + 0.3, ENCIMA, z], [[`${conComa(x)}  ${conComa(y)}  0`, 0.36]], {
        ancho: 2.4,
        ...SUBE,
      }),
      bola(`leer/${cual}/color`, 'leer', [en - 1.25, ENCIMA + 0.05, z - 0.15], 0.42, cual),
    ];
  });

/** Los tres vértices colocados delante de la cámara. Los de más lejos, más al fondo, y cada uno con su w. */
const colocados = (): readonly Solido[] =>
  VERTICES.flatMap((cual) => {
    const [x] = EN_EL_OBJETO[cual];
    const { w } = ESQUINAS[cual];
    const en: V3 = [enX('colocar') + x * 1.15, ENCIMA + 0.7, 1.25 - (w - 2.22) * 0.4];
    return [
      bola(`colocar/${cual}`, 'colocar', en, 0.42, cual),
      cartel(`colocar/${cual}/w`, 'colocar', [en[0], ENCIMA, en[2] + 0.45], [[conComa(w), 0.48]], SUBE),
    ];
  });

/** El borde de la pantalla y el triángulo dentro, ya dividido. */
function recortado(): readonly Solido[] {
  const [en, y] = [enX('recortar'), ENCIMA + 0.25];
  const orilla = (LADO * PIXEL) / 2;
  const barra = (id: string, [x0, z0]: Plano, [x1, z1]: Plano, cual?: Vertice): Solido => ({
    id: `recortar/${id}`,
    pieza: 'recortar',
    forma: 'hilo',
    en: [en + x0, y, z0],
    hasta: [en + x1, y, z1],
    radio: cual === undefined ? 0.04 : 0.055,
    ...(cual === undefined ? { material: 'plastico', tono: -0.4 } : TINTE[cual]),
    ...SUBE,
  });
  const esquinas: readonly Plano[] = [
    [-orilla, -orilla],
    [orilla, -orilla],
    [orilla, orilla],
    [-orilla, orilla],
  ];
  const sitio = (cual: Vertice): Plano => enPequeno(ESQUINAS[cual].x, ESQUINAS[cual].y);
  return [
    ...esquinas.map((esquina, i) => barra(`borde-${String(i)}`, esquina, esquinas[(i + 1) % 4] ?? esquina)),
    ...VERTICES.flatMap((cual) => {
      const [de, a] = ENFRENTE[cual];
      const [x, z] = sitio(cual);
      return [
        barra(`arista-${cual}`, sitio(de), sitio(a), cual),
        bola(`recortar/${cual}`, 'recortar', [en + x, y - 0.17, z], 0.34, cual),
      ];
    }),
  ];
}

/** Los 48, en un sitio: cada uno en su píxel, a la altura y con el color que toque. */
function fragmentos(
  de: string,
  pieza: string,
  [x0, y, z0]: V3,
  {
    alto,
    tinte,
    mas = SUBE,
  }: {
    readonly alto?: (uno: Fragmento) => number;
    readonly tinte?: (uno: Fragmento) => { readonly material: Material; readonly tono: number };
    readonly mas?: Mas;
  } = {},
): readonly Solido[] {
  return FRAGMENTOS.map((uno) => {
    const [x, z] = enPequeno(uno.columna + 0.5, uno.fila + 0.5);
    return caja(
      `${de}/${String(uno.columna)}-${String(uno.fila)}`,
      pieza,
      [x0 + x, y, z0 + z],
      [PIXEL * 0.86, 0.12 + (alto?.(uno) ?? 0), PIXEL * 0.86],
      tinte?.(uno).material ?? 'papel',
      { tono: tinte?.(uno).tono ?? 0.2, canto: 0.01, ...mas },
    );
  });
}
const deSuColor = (uno: Fragmento) => TINTE[quienManda(uno)];
const pantallaDe = (id: string, pieza: string, [x, y, z]: V3, material: Material, mas: Mas = {}): Solido =>
  caja(id, pieza, [x, y, z], [LADO * PIXEL + 0.1, 0.1, LADO * PIXEL + 0.1], material, {
    canto: 0.02,
    ...mas,
  });

/** Otro triángulo, ya dibujado y más cerca. Es el mismo, algo mayor, y lo tapa entero. */
function elDeDelante(id: string, pieza: string, [x, y, z]: V3, grosor: number, mas: Mas = SUBE): Solido {
  const puntas = VERTICES.map((cual) => enPequeno(ESQUINAS[cual].x, ESQUINAS[cual].y));
  const medio = [0, 1].map((eje) => puntas.reduce((suma, punta) => suma + (punta[eje] ?? 0), 0) / 3);
  return {
    id,
    pieza,
    forma: 'hoja',
    en: [x, y, z],
    hoja: {
      contorno: puntas.toReversed().map((punta): Plano => {
        const [enElX, enElZ] = [medio[0] ?? 0, medio[1] ?? 0];
        return [enElX + (punta[0] - enElX) * 1.35, enElZ + (punta[1] - enElZ) * 1.35];
      }),
    },
    grosor,
    material: 'ceramica',
    tono: 0.4,
    ...mas,
  };
}

function sobreLasMaquinas({ hechas, tapado, pintado }: Estado): readonly Solido[] {
  const ha = (etapa: Etapa): boolean => hechas > ETAPAS.indexOf(etapa);
  const prueba = enX('adelantada');
  return [
    ...(ha('leer') ? atributos() : []),
    ...(ha('colocar') ? colocados() : []),
    ...(ha('recortar') ? recortado() : []),
    ...(ha('buscar') ? fragmentos('buscar', 'buscar', [enX('buscar'), ENCIMA + 0.1, 0]) : []),
    ...(ha('adelantada')
      ? fragmentos('adelantada', 'adelantada', [prueba, ENCIMA + 0.1, 0], {
          alto: ({ z }) => cerca(z),
          tinte: () => ({ material: tapado ? 'plastico' : 'papel', tono: tapado ? 0.6 : 0.2 }),
        })
      : []),
    // Lo que ya había en ese sitio está más cerca. Los que llegan se quedan debajo.
    ...(tapado && ha('adelantada')
      ? [
          elDeDelante(
            'adelantada/delante',
            'adelantada',
            [prueba, ENCIMA + 0.2 + cerca(Z_DE_LO_DE_DELANTE), 0],
            0.1,
          ),
        ]
      : []),
    ...(ha('colorear') && !tapado
      ? fragmentos('colorear', 'colorear', [enX('colorear'), ENCIMA + 0.1, 0.45], { tinte: deSuColor })
      : []),
    // Los colores salen de la última máquina y bajan a la imagen.
    ...(ha('mezclar') && !tapado
      ? fragmentos(
          'pixel',
          pintado ? 'imagen' : 'mezclar',
          pintado ? [enX('mezclar'), 0.1, MEMORIA] : [enX('mezclar'), ENCIMA + 0.5, 0],
          { tinte: deSuColor, mas: pintado ? { aparte: [0, 0.8, 0.8] } : SUBE },
        )
      : []),
  ];
}

// — La memoria ———————————————————————————————————————————————————————————————————————————————

const EN_EL_BUFER = enX('leer') + 0.75;
/** Dieciséis bytes por vértice: doce de posición y cuatro de color. En los del color se ve cuál vale 255. */
const bufer = (): readonly Solido[] =>
  VERTICES.flatMap((cual, fila) =>
    Array.from({ length: 16 }, (_, byte) => {
      const canal = byte - 12;
      const suyo = VERTICES[canal];
      const lleno = canal < 0 ? 0.3 : canal === 3 || suyo === cual ? 0.5 : 0.12;
      return caja(
        `bufer/${String(fila)}-${String(byte)}`,
        'bufer',
        [EN_EL_BUFER + (byte - 7.5) * 0.3, 0, MEMORIA - 0.95 + fila * 0.95],
        [0.26, lleno, 0.78],
        suyo === undefined ? 'papel' : TINTE[suyo].material,
        {
          tono:
            suyo === undefined
              ? canal === 3 || Math.floor(byte / 4) % 2 === 0
                ? 0.1
                : -0.25
              : TINTE[suyo].tono,
          canto: 0.02,
          aparte: [0, 0.6, 0.8],
        },
      );
    }),
  );

function memoria({ hechas, tapado }: Estado): readonly Solido[] {
  const escrito = hechas > ETAPAS.indexOf('mezclar') && !tapado;
  const adelante: Mas = { aparte: [0, 0.6, 0.8] };
  const nombre = (pieza: string, x: number, texto: string): Solido =>
    cartel(`${pieza}/nombre`, pieza, [x, -0.1, MEMORIA + 2.75], [[texto, 0.52]], {
      ancho: 3,
      aparte: [0, 0, 1.2],
    });
  const cuadros = [0, 1, 2, 3].map((cual): Solido => {
    const [columna, fila] = [cual % 2, Math.floor(cual / 2)];
    return {
      ...caja(
        `texturas/${String(cual)}`,
        'texturas',
        [enX('colorear') - 1.4 + columna * 0.4, 0, MEMORIA - 1.4 + fila * 0.4],
        [0.38, 0.14, 0.38],
        (columna + fila) % 2 === 0 ? 'papel' : 'cobre',
        { tono: (columna + fila) % 2 === 0 ? 0 : -0.3, canto: 0.02, ...adelante },
      ),
      copias: { cuantas: [4, 1, 4], paso: [0.8, 1, 0.8] },
    };
  });
  return [
    caja('memoria', 'memoria', [0, -0.4, MEMORIA + 0.3], [ETAPAS.length * PASO + 0.4, 0.4, 5.4], 'resina', {
      tono: 0.6,
    }),
    ...bufer(),
    nombre('bufer', EN_EL_BUFER, '48 bytes'),
    pantallaDe('fondo/base', 'fondo', [enX('adelantada'), 0, MEMORIA], 'ceramica', {
      tono: -0.3,
      ...adelante,
    }),
    ...(tapado
      ? [
          elDeDelante(
            'fondo/delante',
            'fondo',
            [enX('adelantada'), 0.1, MEMORIA],
            cerca(Z_DE_LO_DE_DELANTE),
            adelante,
          ),
        ]
      : []),
    ...(escrito
      ? fragmentos('fondo', 'fondo', [enX('adelantada'), 0.1, MEMORIA], {
          alto: ({ z }) => cerca(z),
          mas: adelante,
        })
      : []),
    nombre('fondo', enX('adelantada'), 'profundidad'),
    ...cuadros,
    nombre('texturas', enX('colorear'), 'texturas'),
    pantallaDe('imagen/base', 'imagen', [enX('mezclar'), 0, MEMORIA], 'plastico', {
      tono: -0.3,
      ...adelante,
    }),
    ...(tapado
      ? [elDeDelante('imagen/delante', 'imagen', [enX('mezclar'), 0.1, MEMORIA], 0.12, adelante)]
      : []),
    nombre('imagen', enX('mezclar'), 'imagen'),
  ];
}

/** De la memoria a las máquinas, y al revés. Se enciende el que se está usando. */
function cables({ mira }: Estado): readonly Solido[] {
  const [abajo, arriba] = [MEMORIA - 1.8, MAQUINA[2] / 2];
  const cable = (id: string, de: V3, a: V3, encendido: boolean): readonly Solido[] =>
    flecha(`cable/${id}`, 'memoria', de, a, { radio: 0.07, arco: 0.5 }, { luz: encendido ? 0.45 : 0 });
  const enLaBoca = (etapa: Etapa): V3 => [enX(etapa) + BOCA, 1, arriba];
  const enLaMemoria = (etapa: Etapa): V3 => [enX(etapa) + BOCA, 0.12, abajo];
  const lee = (etapa: Etapa): readonly Solido[] =>
    cable(etapa, enLaMemoria(etapa), enLaBoca(etapa), mira === etapa && etapa !== 'colorear');
  // La distancia nueva vuelve por el suelo hasta la profundidad.
  const [x0, x1, z] = [enX('mezclar') + BOCA - 0.35, enX('adelantada') + BOCA - 0.35, abajo - 0.45];
  const escribe = mira === 'mezclar';
  const tramo = (id: string, de: V3, a: V3): Solido => ({
    id: `cable/distancia-${id}`,
    pieza: 'memoria',
    forma: 'hilo',
    en: de,
    hasta: a,
    radio: 0.07,
    material: 'cobre',
    luz: escribe ? 0.45 : 0,
  });
  return [
    ...lee('leer'),
    ...lee('adelantada'),
    ...lee('colorear'),
    ...cable('imagen', enLaBoca('mezclar'), enLaMemoria('mezclar'), escribe),
    tramo('baja', [x0, 0.8, arriba], [x0, 0.12, z]),
    tramo('vuelve', [x0, 0.12, z], [x1, 0.12, z]),
    tramo('entra', [x1, 0.12, z], [x1, 0.12, abajo]),
  ];
}

const solidosDe = (estado: Estado): readonly Solido[] => [
  ...maquinas(estado),
  ...sobreLasMaquinas(estado),
  ...memoria(estado),
  ...cables(estado),
];
const { pose } = conCamara(solidosDe(REPOSO), { grados: -14, altura: 40 });

export const montaje = (estado: Estado): Montaje => ({ metros: 1e-2, pose, solidos: solidosDe(estado) });
