/**
 * A la izquierda, cuatro terrazas metidas una en otra. En la de más arriba está la llamada, y la búsqueda de siempre baja
 * desde ella hasta la primera que tiene un `avisar`. A la derecha, los cajones a los que lleva el tipo del argumento. Se
 * llega por detrás de las terrazas, y solo si la barrera está levantada, que es cuando lo que ha encontrado la primera
 * búsqueda es una función y no un método. Lo de los dos lados cae en la misma bandeja, delante, y al elegir se queda en
 * alto la que se llama.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, flecha, letra, pasosDe } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';
import { EL_DEL_PAPEL, SITUACIONES } from './situaciones.ts';
import type { Cajon, Cual, Funcion, Situacion, Terraza } from './situaciones.ts';

export interface Estado extends Situacion {
  /** Cuántas terrazas ha mirado la primera búsqueda. No pasa de la primera en la que hay algo. */
  readonly primera: 0 | 1 | 2 | 3 | 4;
  /** Si se dice ya que en las demás no se mira. */
  readonly tapadas: boolean;
  /** Si ya se ha visto qué ha dado la primera, que es lo que mueve la barrera. */
  readonly vista: boolean;
  /** Cuántos cajones del tipo se han mirado. */
  readonly segunda: 0 | 1 | 2 | 3 | 4;
  /** Si lo encontrado ha llegado a la bandeja, y si ya se ha elegido. */
  readonly reunidas: boolean;
  readonly elegida: boolean;
  readonly mira?: string;
}

type Avance = Pick<Estado, 'primera' | 'tapadas' | 'vista' | 'segunda' | 'reunidas' | 'elegida'>;
const NADA: Avance = {
  primera: 0,
  tapadas: false,
  vista: false,
  segunda: 0,
  reunidas: false,
  elegida: false,
};
const UNA: Avance = { ...NADA, primera: 1 };
const DOS: Avance = { ...NADA, primera: 2 };
const TRES: Avance = { ...NADA, primera: 3 };
const CUATRO: Avance = { ...NADA, primera: 4 };
const FIN: Avance = { ...TRES, tapadas: true, vista: true, segunda: 4, reunidas: true, elegida: true };

export const REPOSO: Estado = { ...EL_DEL_PAPEL, ...FIN, elegida: false };

type Paso = readonly [mira: string, avance: Avance];
const pasos = (cual: Cual, ...suyos: readonly Paso[]): readonly Estado[] =>
  suyos.map(([mira, avance]) => ({ ...SITUACIONES[cual], ...avance, mira }));

export const estadoDelPaso = pasosDe<Estado>({
  'la-de-siempre': pasos(
    'la-de-siempre',
    ['llamada/nombre', NADA],
    ['fuera/bloque', UNA],
    ['fuera/clase', DOS],
    ['fuera/espacio', TRES],
    ['fuera/global', { ...TRES, tapadas: true }],
    ['reunidas', { ...TRES, tapadas: true, reunidas: true }],
  ),
  'la-del-argumento': pasos(
    'la-del-argumento',
    ['llamada/argumento', { ...TRES, tapadas: true }],
    ['freno', { ...TRES, tapadas: true, vista: true }],
    ['tipos/suyo', { ...TRES, tapadas: true, vista: true, segunda: 1 }],
    ['tipos/bases', { ...TRES, tapadas: true, vista: true, segunda: 2 }],
    ['tipos/huecos', { ...TRES, tapadas: true, vista: true, segunda: 3 }],
    ['tipos/amigas', { ...TRES, tapadas: true, vista: true, segunda: 4 }],
    ['reunidas', { ...FIN, elegida: false }],
    ['reunidas', FIN],
  ),
  'un-metodo-en-medio': pasos(
    'un-metodo-en-medio',
    ['fuera/bloque', UNA],
    ['fuera/clase', { ...DOS, tapadas: true }],
    ['freno', { ...DOS, tapadas: true, vista: true }],
    ['reunidas', { ...FIN, primera: 2, segunda: 0 }],
  ),
  'declarada-en-el-bloque': pasos(
    'declarada-en-el-bloque',
    ['fuera/bloque', { ...UNA, tapadas: true }],
    ['freno', { ...UNA, tapadas: true, vista: true }],
    ['reunidas', { ...FIN, primera: 1, segunda: 0 }],
  ),
  'una-variable-igual': pasos(
    'una-variable-igual',
    ['fuera/bloque', { ...UNA, tapadas: true }],
    ['freno', { ...UNA, tapadas: true, vista: true }],
    ['reunidas', { ...FIN, primera: 1, segunda: 0 }],
  ),
  'un-using-en-el-bloque': pasos(
    'un-using-en-el-bloque',
    ['fuera/bloque', UNA],
    ['fuera/espacio', { ...UNA, tapadas: true }],
    ['freno', { ...UNA, tapadas: true, vista: true }],
    ['tipos/suyo', { ...UNA, tapadas: true, vista: true, segunda: 4 }],
    ['reunidas', { ...FIN, primera: 1 }],
  ),
  'nadie-alrededor': pasos(
    'nadie-alrededor',
    ['fuera/espacio', TRES],
    ['fuera/global', CUATRO],
    ['freno', { ...CUATRO, vista: true }],
    ['tipos/suyo', { ...CUATRO, vista: true, segunda: 4 }],
    ['reunidas', { ...FIN, primera: 4 }],
  ),
  'nada-por-ningun-lado': pasos(
    'nada-por-ningun-lado',
    ['llamada/argumento', NADA],
    ['fuera/global', CUATRO],
    ['tipos', { ...CUATRO, vista: true, segunda: 4 }],
    ['reunidas', { ...FIN, primera: 4 }],
  ),
  'escrita-mas-abajo': pasos(
    'escrita-mas-abajo',
    ['fuera/espacio', TRES],
    ['fuera/global', CUATRO],
    ['reunidas', { ...FIN, primera: 4 }],
  ),
  'la-base-que-depende-de-t': pasos(
    'la-base-que-depende-de-t',
    ['fuera/clase', DOS],
    ['fuera/espacio', { ...TRES, tapadas: true }],
    ['reunidas', FIN],
  ),
  'con-un-siete': pasos(
    'con-un-siete',
    ['llamada/argumento', NADA],
    ['fuera/espacio', TRES],
    ['fuera/global', { ...TRES, tapadas: true }],
    ['tipos/suyo', { ...TRES, tapadas: true, vista: true, segunda: 4 }],
    ['reunidas', FIN],
  ),
  'dos-en-el-mismo-sitio': pasos(
    'dos-en-el-mismo-sitio',
    ['llamada/argumento', NADA],
    ['fuera/espacio', { ...TRES, tapadas: true }],
    ['reunidas', { ...FIN, elegida: false }],
    ['reunidas', FIN],
  ),
  'entre-parentesis': pasos(
    'entre-parentesis',
    ['llamada/nombre', NADA],
    ['fuera/espacio', { ...TRES, tapadas: true }],
    ['freno', { ...TRES, tapadas: true, vista: true }],
    ['reunidas', { ...FIN, segunda: 0 }],
  ),
  'la-de-su-base': pasos(
    'la-de-su-base',
    ['llamada/argumento', { ...TRES, tapadas: true, vista: true }],
    ['tipos/suyo', { ...TRES, tapadas: true, vista: true, segunda: 1 }],
    ['tipos/bases', { ...TRES, tapadas: true, vista: true, segunda: 2 }],
    ['reunidas', FIN],
  ),
  'una-lista-de-puntos': pasos(
    'una-lista-de-puntos',
    ['llamada/argumento', { ...TRES, tapadas: true, vista: true }],
    ['tipos/suyo', { ...TRES, tapadas: true, vista: true, segunda: 1 }],
    ['tipos/huecos', { ...TRES, tapadas: true, vista: true, segunda: 3 }],
    ['reunidas', FIN],
  ),
  'con-el-apellido': pasos(
    'con-el-apellido',
    ['llamada/nombre', NADA],
    ['fuera', { ...NADA, tapadas: true }],
    ['tipos/suyo', { ...NADA, tapadas: true, vista: true, segunda: 1 }],
    ['tipos/amigas', { ...NADA, tapadas: true, vista: true, segunda: 4 }],
    ['reunidas', { ...FIN, primera: 0 }],
  ),
  'dos-iguales': pasos(
    'dos-iguales',
    ['fuera/espacio', { ...TRES, tapadas: true }],
    ['tipos/suyo', { ...TRES, tapadas: true, vista: true, segunda: 4 }],
    ['reunidas', FIN],
  ),
}) satisfies EstadoDelPaso<Estado>;

const GRADA = 0.55;
const RADIO = 0.13;
const SUBE: Mas = { aparte: [0, 1.3, 0], turno: 0.3 };
const luzDe = (mira: string | undefined, pieza: string): number => (mira === pieza ? 1 : 0);

/** El sitio donde estaría la función. Vacío es una huella; si no hay nada, lo dice, y si la hay, es una ficha de verdad. */
function sitio(
  id: string,
  pieza: string,
  en: V3,
  ancho: number,
  dice: string,
  { luz, deVerdad = true }: { readonly luz: number; readonly deVerdad?: boolean },
): Solido {
  const hallada = dice.endsWith('avisar');
  return caja(
    id,
    pieza,
    en,
    [ancho, hallada ? 0.6 : dice === '' ? 0.05 : 0.2, 2.1],
    hallada ? (deVerdad ? 'laca' : 'plastico') : 'papel',
    {
      ...SUBE,
      luz,
      tono: hallada || dice === '' ? 0 : -0.2,
      impresos:
        dice === ''
          ? []
          : [
              letra(
                dice,
                hallada ? 1.32 : 1.44,
                [0, 0],
                hallada ? { letra: 'codigo', tinta: 'claro' } : { letra: 'interfaz' },
              ),
            ],
    },
  );
}

const alturaDe = (cual: number): number => cual * GRADA;

/**
 * De fuera adentro. Cada terraza deja a la vista una franja delante, con su nombre, y otra a la derecha, con el sitio donde
 * estaría la función.
 */
const TERRAZAS = [
  {
    id: 'global',
    nombre: 'el espacio global',
    letra: 'interfaz',
    de: [-24.2, -9.6],
    a: [6.2, 4.4],
    tono: -0.35,
  },
  { id: 'espacio', nombre: 'namespace app', letra: 'codigo', de: [-23.6, -8.4], a: [0.6, 2.1], tono: -0.15 },
  { id: 'clase', nombre: 'class Alarma', letra: 'codigo', de: [-23, -8], a: [-5, -0.2], tono: 0.05 },
  { id: 'bloque', nombre: 'el bloque', letra: 'interfaz', de: [-22.4, -7.6], a: [-10.6, -2.5], tono: 0.3 },
] as const;
/** En el orden en que se miran. */
const DE_DENTRO_AFUERA: readonly Terraza[] = ['bloque', 'clase', 'espacio', 'global'];

/** En el bloque no queda franja a la derecha, y va al lado de su nombre. */
const SITIO: Readonly<Record<Terraza, V3>> = {
  global: [3.45, alturaDe(1), -2.5],
  espacio: [-2.1, alturaDe(2), -3],
  clase: [-7.8, alturaDe(3), -3.4],
  bloque: [-13.3, alturaDe(4), -3.7],
};

/** Lo que se ve en el sitio de cada terraza según lo que ya se ha mirado. */
function loQueDice(id: Terraza, { primera, tapadas, terrazas, junto }: Estado): string {
  if (DE_DENTRO_AFUERA.indexOf(id) >= primera) return tapadas ? 'sin mirar' : '';
  const hay = terrazas[id];
  if (hay === undefined) return 'no está';
  if (hay === 'se salta') return hay;
  return junto !== undefined && primera === DE_DENTRO_AFUERA.indexOf(id) + 1 ? '2 avisar' : 'avisar';
}

function lasTerrazas(estado: Estado): readonly Solido[] {
  return TERRAZAS.flatMap(({ id, nombre, letra: cual, de, a, tono }, nivel) => {
    const pieza = `fuera/${id}`;
    const [ancho, fondo] = [a[0] - de[0], a[1] - de[1]];
    const luz = Math.max(luzDe(estado.mira, pieza), luzDe(estado.mira, 'fuera'));
    const alLado = id === 'bloque' ? -2.9 : 6.9 - ancho / 2;
    return [
      caja(
        `terraza-${id}`,
        pieza,
        [(de[0] + a[0]) / 2, alturaDe(nivel), (de[1] + a[1]) / 2],
        [ancho, GRADA, fondo],
        'carton',
        {
          tono,
          luz: luz * 0.6,
          impresos: [
            letra(nombre, id === 'bloque' ? 1.36 : 1.4, [alLado, fondo / 2 - 1.15], { letra: cual }),
          ],
        },
      ),
      sitio(`sitio-${id}`, pieza, SITIO[id], id === 'bloque' ? 4.8 : 5.4, loQueDice(id, estado), {
        luz,
        deVerdad: estado.terrazas[id] !== 'variable',
      }),
    ];
  });
}

const EN_LA_LLAMADA = { y: alturaDe(4), z: -6.1 } as const;
const NOMBRE = { x: -18, ancho: 7.8 } as const;
const ARGUMENTO = { x: -12.35, ancho: 3 } as const;

function laLlamada({ llamada: [nombre, argumento], mira }: Estado): readonly Solido[] {
  return (
    [
      ['nombre', nombre, NOMBRE],
      ['argumento', argumento, ARGUMENTO],
    ] as const
  ).map(([cual, texto, { x, ancho }]) =>
    caja(
      `llamada-${cual}`,
      `llamada/${cual}`,
      [x, EN_LA_LLAMADA.y, EN_LA_LLAMADA.z],
      [ancho, 0.8, 2.6],
      'papel',
      { ...SUBE, luz: luzDe(mira, `llamada/${cual}`), impresos: [letra(texto, 1.6)] },
    ),
  );
}

/** Baja de una terraza a la siguiente mientras no encuentra nada. */
function laPrimera({ primera, mira }: Estado): readonly Solido[] {
  const enElBordeDe = (id: Terraza): V3 => [SITIO[id][0] - 1.4, SITIO[id][1] + 0.2, SITIO[id][2] - 1.05];
  return DE_DENTRO_AFUERA.flatMap((id, cual) => {
    const antes = DE_DENTRO_AFUERA[cual - 1];
    const de: V3 =
      antes === undefined
        ? [NOMBRE.x + NOMBRE.ancho / 2 - 0.5, EN_LA_LLAMADA.y + 0.4, EN_LA_LLAMADA.z + 1.3]
        : enElBordeDe(antes);
    return flecha(
      `baja-a-${id}`,
      `fuera/${id}`,
      de,
      enElBordeDe(id),
      { radio: RADIO, arco: 0.8, tendida: primera > cual },
      { ...SUBE, luz: luzDe(mira, `fuera/${id}`) },
    );
  });
}

/** La barrera, en el camino que va por detrás de las terrazas: un listón que se levanta desde el poste de atrás. */
const PASO = { x: 8.6, z: -7.4 } as const;
const POSTE = { alto: 1.1, separa: 1.8 } as const;
function laBarrera({ vista, deja, da, mira }: Estado): readonly Solido[] {
  const luz = luzDe(mira, 'freno');
  const [uno, otro] = vista ? da : ['¿qué ha', 'dado?'];
  return [
    ...[-1, 1].map((lado) =>
      caja(
        `freno-poste-${String(lado)}`,
        'freno',
        [PASO.x, 0, PASO.z + lado * POSTE.separa],
        [0.9, POSTE.alto, 0.9],
        'aluminio',
        SUBE,
      ),
    ),
    caja(
      'freno-liston',
      'freno',
      [PASO.x, POSTE.alto, PASO.z - POSTE.separa],
      [0.5, 2 * POSTE.separa + 0.4, 0.5],
      'plastico',
      { ...SUBE, giro: [vista && deja ? 14 : 90, 0, 0], luz },
    ),
    caja('freno-pregunta', 'freno', [PASO.x - 0.05, 0, -3.2], [4.3, 0.2, 3.5], 'papel', {
      ...SUBE,
      luz,
      impresos: [
        letra(uno, 1.37, [0, -0.78], { letra: 'interfaz' }),
        letra(otro, 1.33, [0, 0.78], { letra: 'interfaz' }),
      ],
    }),
  ];
}

const CAJONES = ['suyo', 'bases', 'huecos', 'amigas'] as const satisfies readonly Cajon[];
const TIPOS = { x: 17.2, ancho: 12.6 } as const;
const ROTULO = { x: 14.7, ancho: 5.6 } as const;
const HALLA = { x: 20.1, ancho: 4.6 } as const;
const zDelCajon = (cual: Cajon): number => -4.9 + CAJONES.indexOf(cual) * 2.75;

function porElTipo({ segunda, tipo, cajones, mira }: Estado): readonly Solido[] {
  return [
    caja('suelo-tipos', 'tipos', [TIPOS.x, 0, -2.6], [TIPOS.ancho, 0.4, 14], 'carton', {
      tono: -0.1,
      impresos: [letra(tipo, 1.5, [0, -5.95])],
    }),
    ...CAJONES.flatMap((id, i) => {
      const pieza = `tipos/${id}`;
      const luz = luzDe(mira, pieza);
      const { rotulo, halla } = cajones[id];
      const dice = typeof halla === 'string' ? halla : 'avisar';
      return [
        caja(`cajon-${id}`, pieza, [ROTULO.x, 0.4, zDelCajon(id)], [ROTULO.ancho, 0.2, 2.1], 'papel', {
          ...SUBE,
          luz: luz * 0.6,
          impresos: [
            letra(rotulo, i === 0 ? 1.38 : 1.3, [0, 0], {
              letra: rotulo === 'geo' || rotulo === 'std' ? 'codigo' : 'interfaz',
            }),
          ],
        }),
        sitio(`halla-${id}`, pieza, [HALLA.x, 0.4, zDelCajon(id)], HALLA.ancho, segunda > i ? dice : '', {
          luz,
        }),
      ];
    }),
  ];
}

/**
 * De `p` sale un hilo por detrás de las terrazas hasta pasar la barrera, y de allí, uno a cada cajón. Con el apellido
 * delante, el hilo sale del nombre y va derecho a su espacio, por encima de todo.
 */
const TRAS_EL_PASO: V3 = [PASO.x + 2.7, 0.7, PASO.z];
function laSegunda({ llamada: [nombre], deja, vista, segunda, mira }: Estado): readonly Solido[] {
  const derecho = nombre === 'geo::avisar';
  return [
    ...flecha(
      'pasa',
      'freno',
      [ARGUMENTO.x + ARGUMENTO.ancho / 2, EN_LA_LLAMADA.y + 0.4, EN_LA_LLAMADA.z - 0.8],
      TRAS_EL_PASO,
      { radio: RADIO, arco: 0.4, tendida: vista && deja },
      { ...SUBE, luz: luzDe(mira, 'freno') },
    ),
    ...flecha(
      'derecho',
      'tipos/suyo',
      [NOMBRE.x, EN_LA_LLAMADA.y + 0.8, EN_LA_LLAMADA.z - 1],
      [ROTULO.x - ROTULO.ancho / 2 + 0.6, 0.6, zDelCajon('suyo') - 1],
      { radio: RADIO, arco: 3, tendida: derecho && segunda > 0 },
      { ...SUBE, luz: luzDe(mira, 'tipos/suyo') },
    ),
    ...CAJONES.flatMap((id, i) =>
      flecha(
        `lleva-a-${id}`,
        `tipos/${id}`,
        TRAS_EL_PASO,
        [ROTULO.x - ROTULO.ancho / 2 - 0.15, 0.5, zDelCajon(id)],
        { radio: RADIO, arco: 0.1, tendida: !derecho && deja && segunda > i },
        { ...SUBE, luz: luzDe(mira, `tipos/${id}`) },
      ),
    ),
  ];
}

/** Solo mide lo que las tres, y así en un teléfono se leen. Su nombre va aparte. */
const BANDEJA = { x: 8.2, z: 8.1, mide: 30.8, fondo: 4.9, cada: 9.8 } as const;
const HUECOS = [-2, 8.2, 18.4] as const;

interface EnLaBandeja {
  readonly id: Situacion['valen'][number];
  readonly suya: Funcion;
  readonly sale: V3;
}

/** Lo que ha dado cada búsqueda: lo de la primera a la izquierda, la amiga en medio y la del tipo a la derecha. */
function encontradas(estado: Estado): readonly (EnLaBandeja | null)[] {
  const { primera, segunda, reunidas, terrazas, cajones, junto } = estado;
  if (!reunidas) return [null, null, null];
  const donde = DE_DENTRO_AFUERA.slice(0, primera).findLast((id) => typeof terrazas[id] === 'object');
  const enLaTerraza = donde === undefined ? undefined : terrazas[donde];
  const delCajon = (id: Cajon): EnLaBandeja | null => {
    const { halla } = cajones[id];
    if (typeof halla === 'string' || segunda <= CAJONES.indexOf(id)) return null;
    const [x, y, z] = [HALLA.x, 0.8, zDelCajon(id)];
    return { id, suya: halla, sale: id === 'amigas' ? [x - 1.8, y, z + 1.05] : [x + HALLA.ancho / 2, y, z] };
  };
  const deLaTerraza = (id: 'primera' | 'junto', suya: Funcion, corre: number): EnLaBandeja | null =>
    donde === undefined
      ? null
      : { id, suya, sale: [SITIO[donde][0] + corre, SITIO[donde][1], SITIO[donde][2] + 1.05] };
  return [
    typeof enLaTerraza === 'object' ? deLaTerraza('primera', enLaTerraza, 0) : null,
    junto === undefined ? delCajon('amigas') : deLaTerraza('junto', junto, 1.5),
    delCajon('suyo') ?? delCajon('bases') ?? delCajon('huecos'),
  ];
}

/** Se queda en alto la que se llama. Si valen dos igual de bien, siguen las dos donde estaban. */
const ALTO = { sinElegir: 0.8, elegida: 1.7, descartada: 0.25, vacio: 0.05 } as const;

function laBandeja(estado: Estado): readonly Solido[] {
  const { elegida, valen, mira } = estado;
  const luz = luzDe(mira, 'reunidas');
  const suyas = encontradas(estado);
  const ninguna = elegida && suyas.every((una) => una === null);
  const rotulo = !elegida ? 'las encontradas' : valen.length === 1 ? 'se llama a' : 'no compila';
  const altoDe = (una: EnLaBandeja | null): number => {
    if (una === null) return ALTO.vacio;
    if (!elegida) return ALTO.sinElegir;
    if (!valen.includes(una.id)) return ALTO.descartada;
    return valen.length === 1 ? ALTO.elegida : ALTO.sinElegir;
  };
  return [
    caja('rotulo-reunidas', null, [-16, 0, BANDEJA.z], [16.4, 0.2, BANDEJA.fondo], 'carton', {
      tono: 0.1,
      impresos: [letra(rotulo, 1.6, [0, 0], { letra: 'interfaz' })],
    }),
    caja(
      'suelo-reunidas',
      'reunidas',
      [BANDEJA.x, 0, BANDEJA.z],
      [BANDEJA.mide, 0.4, BANDEJA.fondo],
      'carton',
      {
        tono: 0.1,
      },
    ),
    ...HUECOS.flatMap((x, i) => {
      const una = suyas[i] ?? null;
      const alto = altoDe(una);
      const enPie = una !== null && alto > ALTO.descartada;
      return [
        caja(
          `reunida-${String(i)}`,
          'reunidas',
          [x, 0.4, BANDEJA.z],
          [BANDEJA.cada, alto, 3.7],
          enPie ? 'laca' : 'papel',
          {
            ...SUBE,
            luz: una === null ? 0 : luz * (enPie ? 1 : 0.4),
            impresos:
              una === null
                ? ninguna && i === 1
                  ? [letra('no hay ninguna', 1.4, [0, 0], { letra: 'interfaz' })]
                  : []
                : [
                    letra(una.suya.nombre, 1.4, [0, -0.8], {
                      letra: una.suya.nombre.startsWith('la ') ? 'interfaz' : 'codigo',
                      ...(enPie && { tinta: 'claro' }),
                    }),
                    letra(una.suya.pide, 1.32, [0, 0.9], enPie ? { tinta: 'claro' } : {}),
                  ],
          },
        ),
        ...flecha(
          `cae-${String(i)}`,
          'reunidas',
          una?.sale ?? [x, 0.45, BANDEJA.z],
          [x + (i === 2 ? 4.4 : 0), 0.4 + alto + 0.1, BANDEJA.z - 1.85],
          { radio: RADIO, arco: 0.5, tendida: una !== null },
          { ...SUBE, luz },
        ),
      ];
    }),
  ];
}

const solidos = (estado: Estado): readonly Solido[] => [
  ...lasTerrazas(estado),
  ...laLlamada(estado),
  ...laPrimera(estado),
  ...laBarrera(estado),
  ...porElTipo(estado),
  ...laSegunda(estado),
  ...laBandeja(estado),
];

/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const { metros, pose } = conCamara(solidos(REPOSO), { grados: -7, altura: 54 });

export const montaje = (estado: Estado): Montaje => ({ metros, pose, solidos: solidos(estado) });
