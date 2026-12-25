/**
 * El asignador de `ejemplos/asignador-por-dentro`, movimiento a movimiento.
 *
 * Hace lo mismo que `asignador.c` con las mismas direcciones: los mismos bloques, la misma lista y la misma
 * etiqueta de ocho bytes. Lo que en C es una llamada, aquí son varios pasos: mirar un hueco, partirlo, mirar
 * al vecino de detrás, mirar al de delante.
 */
import type { IdPieza } from '../../compartido/identificadores.ts';
import type { Motor, Narracion, PiezaViva, RelacionViva } from '../../laboratorios/nucleo/motor.ts';
import { haCambiado } from '../../laboratorios/nucleo/motor.ts';

/** Los bytes de la etiqueta que va delante de cada bloque. */
const ETIQUETA = 8;
const OCUPADO = 1;
const ANTERIOR_OCUPADO = 2;
/** Lo mínimo que puede medir un hueco: su etiqueta, dos punteros y su pie. */
const MINIMO = 32;
/** El primer bloque empieza aquí, para que sus datos caigan en un múltiplo de 16. */
const PRIMERO = 8;
/** Los bytes del terreno que no son de ningún bloque: los ocho del principio y la etiqueta del final. */
const DE_LOS_BORDES = 16;

export type Politica = 'primero' | 'primero-por-direccion' | 'siguiente' | 'mejor' | 'peor';

export type Operacion =
  | { readonly tipo: 'pedir'; readonly nombre: string; readonly bytes: number }
  | { readonly tipo: 'liberar'; readonly nombre: string };

export interface Configuracion {
  readonly politica: Politica;
  /** Si al liberar se junta un hueco con los de al lado. */
  readonly funde: boolean;
  /** Bytes del terreno, múltiplo de 16. */
  readonly terreno: number;
  readonly programa: readonly Operacion[];
}

export interface Bloque {
  /** En qué byte del terreno empieza su etiqueta. */
  readonly en: number;
  readonly mide: number;
  /** A quién se le ha entregado y cuántos bytes pidió. Es `null` en un hueco. */
  readonly de: { readonly nombre: string; readonly pidio: number } | null;
  /** La segunda marca de la etiqueta. */
  readonly anteriorOcupado: boolean;
}

/** Lo que está a medias entre dos pasos. */
export type EnCurso =
  | {
      readonly fase: 'mirar';
      readonly nombre: string;
      readonly bytes: number;
      readonly mide: number;
      /** Los huecos que faltan por mirar, en orden. */
      readonly quedan: readonly number[];
      /** El mejor de los que ya se han mirado, si la política los compara. */
      readonly candidato: number | null;
    }
  | {
      readonly fase: 'colocar';
      readonly nombre: string;
      readonly bytes: number;
      readonly mide: number;
      readonly en: number;
    }
  | { readonly fase: 'detras' | 'delante' | 'apuntar'; readonly nombre: string; readonly en: number };

export interface Estado {
  readonly politica: Politica;
  readonly funde: boolean;
  readonly terreno: number;
  /** De menor a mayor dirección, sin dejar sitio entre uno y otro. */
  readonly bloques: readonly Bloque[];
  /** Las direcciones de los huecos, en el orden en que están enlazados. */
  readonly lista: readonly number[];
  /** Por qué hueco empezará la próxima búsqueda del siguiente ajuste. `null` es el principio de la lista. */
  readonly porAqui: number | null;
  readonly enCurso: EnCurso | null;
  readonly programa: readonly Operacion[];
  /** Operaciones terminadas. */
  readonly hechas: number;
  /** Huecos mirados en todas las búsquedas. */
  readonly mirados: number;
  /** Los nombres a los que se ha contestado `nullptr`, por orden. */
  readonly sinSitio: readonly string[];
}

export type Accion =
  | { readonly tipo: 'paso' }
  | { readonly tipo: 'pedir'; readonly bytes: number }
  | { readonly tipo: 'liberar'; readonly nombre: string };

type Hecho =
  | { readonly tipo: 'pide'; readonly nombre: string; readonly bytes: number; readonly mide: number }
  | { readonly tipo: 'mira'; readonly mide: number; readonly hueco: number; readonly veredicto: Veredicto }
  | { readonly tipo: 'sin-sitio'; readonly nombre: string; readonly mide: number; readonly libre: number }
  | {
      readonly tipo: 'coloca';
      readonly nombre: string;
      readonly en: number;
      readonly hueco: number;
      readonly mide: number;
    }
  | {
      readonly tipo: 'empieza-a-liberar';
      readonly nombre: string;
      readonly en: number;
      readonly mide: number;
    }
  | { readonly tipo: 'detras-ocupado' | 'delante-ocupado' }
  | { readonly tipo: 'funde-detras' | 'funde-delante'; readonly suma: number; readonly mide: number }
  | { readonly tipo: 'apunta'; readonly en: number; readonly mide: number };

type Veredicto = 'no-cabe' | 'vale' | 'es-mejor' | 'no-mejora';

export type Suceso =
  | (Hecho & { readonly piezas: readonly IdPieza[] })
  | { readonly tipo: 'nada' | 'a-medias' | 'medida-imposible' | 'no-quedan-letras' }
  | { readonly tipo: 'no-esta'; readonly nombre: string };

/* ---------------------------------------------------------------- Lo que hace asignador.c */

/** `(bytes + 8 + 15) & ~15`, y nunca menos que un hueco. */
export const redondear = (bytes: number): number =>
  Math.max(MINIMO, Math.ceil((bytes + ETIQUETA) / DE_LOS_BORDES) * DE_LOS_BORDES);

const empezar = ({ politica, funde, terreno, programa }: Configuracion): Estado => ({
  politica,
  funde,
  terreno,
  bloques: [{ en: PRIMERO, mide: terreno - DE_LOS_BORDES, de: null, anteriorOcupado: true }],
  lista: [PRIMERO],
  porAqui: null,
  enCurso: null,
  programa,
  hechas: 0,
  mirados: 0,
  sinSitio: [],
});

const buscarBloque = ({ bloques }: Estado, en: number | null): Bloque | undefined =>
  bloques.find((bloque) => bloque.en === en);

const elDe = ({ bloques }: Estado, nombre: string): Bloque | undefined =>
  bloques.find(({ de }) => de?.nombre === nombre);

const detrasDe = (estado: Estado, { en, mide }: Bloque): Bloque | undefined =>
  buscarBloque(estado, en + mide);

const delanteDe = ({ bloques }: Estado, { en }: Bloque): Bloque | undefined =>
  bloques.find((otro) => otro.en + otro.mide === en);

/** La función `meter`. */
function meter(estado: Estado, en: number): readonly number[] {
  if (estado.politica === 'primero') return [en, ...estado.lista];
  return [...estado.lista.filter((otro) => otro < en), en, ...estado.lista.filter((otro) => otro > en)];
}

/** La función `sacar`, que además adelanta `por_aqui` si estaba parado en ese hueco. */
function sacar(estado: Estado, en: number): Pick<Estado, 'lista' | 'porAqui'> {
  const sitio = estado.lista.indexOf(en);
  return {
    lista: estado.lista.filter((otro) => otro !== en),
    porAqui: estado.porAqui === en ? (estado.lista[sitio + 1] ?? null) : estado.porAqui,
  };
}

/** Los huecos en el orden en que los recorre `buscar`. */
function enQueOrden({ politica, lista, porAqui }: Estado): readonly number[] {
  if (politica !== 'siguiente' || porAqui === null) return lista;
  const desde = lista.indexOf(porAqui);
  return [...lista.slice(desde), ...lista.slice(0, desde)];
}

/** Sobre qué bloque se está trabajando, si es que hay uno. */
const enDe = (enCurso: EnCurso | null): number | null =>
  enCurso === null || enCurso.fase === 'mirar' ? null : enCurso.en;

/** `liberar` ya ha empezado con él y todavía no lo ha metido en la lista. */
const seEstaLiberando = ({ enCurso }: Estado, { en, de }: Bloque): boolean =>
  de !== null && enDe(enCurso) === en;

const libres = ({ bloques }: Estado): readonly Bloque[] => bloques.filter(({ de }) => de === null);

const suma = (numeros: readonly number[]): number => numeros.reduce((total, numero) => total + numero, 0);

/** Lo que se entregó sin que nadie lo pidiera. En uno que se está liberando ya no sobra nada, porque no es de nadie. */
export const sobraDentro = (estado: Estado): number =>
  suma(
    estado.bloques.map((bloque) =>
      bloque.de === null || seEstaLiberando(estado, bloque) ? 0 : bloque.mide - ETIQUETA - bloque.de.pidio,
    ),
  );

/** Un cambio de estado y lo que hay que contar de él. */
interface Efecto {
  readonly estado: Estado;
  readonly hecho: Hecho;
}

function empezarAPedir(estado: Estado, nombre: string, bytes: number): Efecto {
  const mide = redondear(bytes);
  return {
    estado: {
      ...estado,
      enCurso: { fase: 'mirar', nombre, bytes, mide, quedan: enQueOrden(estado), candidato: null },
    },
    hecho: { tipo: 'pide', nombre, bytes, mide },
  };
}

function juzgar(
  { politica }: Estado,
  hueco: number,
  haceFalta: number,
  candidato: number | undefined,
): Veredicto {
  if (hueco < haceFalta) return 'no-cabe';
  if (politica !== 'mejor' && politica !== 'peor') return 'vale';
  if (candidato === undefined) return 'es-mejor';
  return (politica === 'mejor' ? hueco < candidato : hueco > candidato) ? 'es-mejor' : 'no-mejora';
}

function mirar(estado: Estado, curso: EnCurso & { fase: 'mirar' }): Efecto {
  const [en, ...quedan] = curso.quedan;
  const { nombre, bytes, mide } = curso;
  const hueco = buscarBloque(estado, en ?? null);
  if (en === undefined || hueco === undefined) {
    // Ya no queda nada por mirar, y si algún hueco valiera se habría elegido antes de llegar aquí.
    return {
      estado: {
        ...estado,
        enCurso: null,
        hechas: estado.hechas + 1,
        sinSitio: [...estado.sinSitio, nombre],
      },
      hecho: { tipo: 'sin-sitio', nombre, mide, libre: suma(libres(estado).map((libre) => libre.mide)) },
    };
  }
  const veredicto = juzgar(estado, hueco.mide, mide, buscarBloque(estado, curso.candidato)?.mide);
  const candidato = veredicto === 'vale' || veredicto === 'es-mejor' ? en : curso.candidato;
  const acaba = candidato !== null && (veredicto === 'vale' || quedan.length === 0);
  return {
    estado: {
      ...estado,
      mirados: estado.mirados + 1,
      enCurso: acaba
        ? { fase: 'colocar', nombre, bytes, mide, en: candidato }
        : { ...curso, quedan, candidato },
    },
    hecho: { tipo: 'mira', mide, hueco: hueco.mide, veredicto },
  };
}

function colocar(estado: Estado, { nombre, bytes, mide, en }: EnCurso & { fase: 'colocar' }): Efecto {
  const hueco = buscarBloque(estado, en);
  const cabe = hueco?.mide ?? mide;
  const sobra = cabe - mide;
  const parte = sobra >= MINIMO;
  const fuera = { ...estado, ...sacar(estado, en) };
  const resto = en + mide;
  return {
    estado: {
      ...fuera,
      bloques: estado.bloques.flatMap((bloque): readonly Bloque[] => {
        if (bloque.en === en + cabe) return [{ ...bloque, anteriorOcupado: !parte }];
        if (bloque.en !== en) return [bloque];
        const nuevo: Bloque = { ...bloque, mide: parte ? mide : cabe, de: { nombre, pidio: bytes } };
        return parte ? [nuevo, { en: resto, mide: sobra, de: null, anteriorOcupado: true }] : [nuevo];
      }),
      lista: parte ? meter(fuera, resto) : fuera.lista,
      porAqui: parte && estado.politica === 'siguiente' ? resto : fuera.porAqui,
      enCurso: null,
      hechas: estado.hechas + 1,
    },
    hecho: { tipo: 'coloca', nombre, en, hueco: cabe, mide },
  };
}

function empezarALiberar(estado: Estado, { en, mide, de }: Bloque): Efecto {
  const nombre = de?.nombre ?? '';
  return {
    estado: { ...estado, enCurso: { fase: estado.funde ? 'detras' : 'apuntar', nombre, en } },
    hecho: { tipo: 'empieza-a-liberar', nombre, en, mide },
  };
}

function mirarDetras(estado: Estado, nombre: string, bloque: Bloque): Efecto {
  const enCurso: EnCurso = { fase: 'delante', nombre, en: bloque.en };
  const vecino = detrasDe(estado, bloque);
  if (vecino?.de !== null) {
    return { estado: { ...estado, enCurso }, hecho: { tipo: 'detras-ocupado' } };
  }
  const mide = bloque.mide + vecino.mide;
  return {
    estado: {
      ...estado,
      ...sacar(estado, vecino.en),
      bloques: estado.bloques
        .filter((otro) => otro !== vecino)
        .map((otro) => (otro === bloque ? { ...bloque, mide } : otro)),
      enCurso,
    },
    hecho: { tipo: 'funde-detras', suma: vecino.mide, mide },
  };
}

function mirarDelante(estado: Estado, nombre: string, bloque: Bloque): Efecto {
  const vecino = delanteDe(estado, bloque);
  if (bloque.anteriorOcupado || vecino === undefined) {
    return {
      estado: { ...estado, enCurso: { fase: 'apuntar', nombre, en: bloque.en } },
      hecho: { tipo: 'delante-ocupado' },
    };
  }
  const mide = vecino.mide + bloque.mide;
  return {
    estado: {
      ...estado,
      ...sacar(estado, vecino.en),
      bloques: estado.bloques
        .filter((otro) => otro !== bloque)
        .map((otro) => (otro === vecino ? { ...vecino, mide, de: bloque.de } : otro)),
      enCurso: { fase: 'apuntar', nombre, en: vecino.en },
    },
    hecho: { tipo: 'funde-delante', suma: vecino.mide, mide },
  };
}

function apuntar(estado: Estado, bloque: Bloque): Efecto {
  const { en, mide } = bloque;
  return {
    estado: {
      ...estado,
      bloques: estado.bloques.map((otro) =>
        otro === bloque
          ? { ...bloque, de: null }
          : otro.en === en + mide
            ? { ...otro, anteriorOcupado: false }
            : otro,
      ),
      lista: meter(estado, en),
      enCurso: null,
      hechas: estado.hechas + 1,
    },
    hecho: { tipo: 'apunta', en, mide },
  };
}

function seguir(estado: Estado, curso: EnCurso): Efecto | null {
  if (curso.fase === 'mirar') return mirar(estado, curso);
  if (curso.fase === 'colocar') return colocar(estado, curso);
  const bloque = buscarBloque(estado, curso.en);
  if (bloque === undefined) return null;
  if (curso.fase === 'detras') return mirarDetras(estado, curso.nombre, bloque);
  return curso.fase === 'delante' ? mirarDelante(estado, curso.nombre, bloque) : apuntar(estado, bloque);
}

/* ---------------------------------------------------------------- Las piezas */

const FASES = {
  mirar: 'busca un hueco',
  colocar: 'ya tiene hueco',
  detras: 'mira al vecino de detrás',
  delante: 'mira al vecino de delante',
  apuntar: 'va a la lista',
} as const;

const COMO_ELIGE: Readonly<Record<Politica, string>> = {
  primero: 'el primero que valga, y lo recién liberado va delante',
  'primero-por-direccion': 'el primero que valga, por orden de dirección',
  siguiente: 'el primero que valga desde donde se quedó',
  mejor: 'el más pequeño de los que valen',
  peor: 'el más grande de todos',
};

const plural = (cuantos: number, uno: string, varios: string): string =>
  `${cuantos} ${cuantos === 1 ? uno : varios}`;

const idDe = (en: number): IdPieza => `bloque-${en}`;

/** El hueco siguiente o el anterior en la lista, o la propia lista si no hay más. */
const enlace = ({ lista }: Estado, en: number, salto: 1 | -1): IdPieza => {
  const vecino = lista[lista.indexOf(en) + salto];
  return vecino === undefined ? 'lista' : idDe(vecino);
};

const direccion = (id: IdPieza): string =>
  id === 'lista' ? 'el principio de la lista' : `el ${id.slice(7)}`;

const valorDeEtiqueta = ({ mide, de, anteriorOcupado }: Bloque): number =>
  mide + (de === null ? 0 : OCUPADO) + (anteriorOcupado ? ANTERIOR_OCUPADO : 0);

const partesDe = ({ en, de }: Bloque): readonly IdPieza[] =>
  (de === null ? ['etiqueta', 'siguiente', 'anterior', 'pie'] : ['etiqueta', 'datos']).map(
    (parte) => `${idDe(en)}/${parte}`,
  );

const DE_LA_CUENTA = ['libre', 'mayor', 'dentro', 'mirados'] as const;

const raices = (estado: Estado): readonly IdPieza[] => [
  'terreno',
  'lista',
  ...(estado.politica === 'siguiente' ? ['por-aqui'] : []),
  ...(estado.enCurso === null ? [] : ['peticion']),
  'cuentas',
];

type Ficha = Pick<PiezaViva, 'nombre' | 'valor' | 'explicacion'> & Partial<PiezaViva>;

function fichaDeBloque(estado: Estado, bloque: Bloque): Ficha {
  const { en, mide, de } = bloque;
  if (de === null) {
    return {
      nombre: `Hueco del byte ${en}`,
      valor: `${mide} bytes`,
      explicacion:
        'Está libre. Los dos enlaces de la lista y el pie se guardan en sus propios bytes, que ahora no son de nadie.',
    };
  }
  return {
    nombre: `Bloque \`${de.nombre}\``,
    valor: `${mide} bytes`,
    explicacion: seEstaLiberando(estado, bloque)
      ? 'Se está liberando. Hasta que se apunte en la lista, sigue marcado como ocupado.'
      : 'Está ocupado. El asignador no puede moverlo, porque el programa ha guardado su dirección.',
  };
}

function fichaDeEtiqueta(estado: Estado, bloque: Bloque): Ficha {
  const delante = delanteDe(estado, bloque);
  return {
    nombre: `Etiqueta del byte ${bloque.en}`,
    valor: String(valorDeEtiqueta(bloque)),
    explicacion:
      `Ocho bytes. Guardan ${bloque.mide}${bloque.de === null ? '' : ' más 1, porque está ocupado,'}${
        bloque.anteriorOcupado ? ' más 2, porque el bloque de delante también lo está' : ''
      }.`.replace(',.', '.'),
    relaciones: [
      { tipo: 'describe', hacia: idDe(bloque.en), explicacion: 'Dice cuánto mide y si está ocupado.' },
      ...(delante === undefined
        ? []
        : [
            {
              tipo: 'describe',
              hacia: idDe(delante.en),
              explicacion: 'Su segunda marca dice si el bloque de delante está ocupado.',
            } satisfies RelacionViva,
          ]),
    ],
  };
}

function fichaDeParte(estado: Estado, bloque: Bloque, parte: string): Ficha | null {
  const { en, mide, de } = bloque;
  if (parte === 'etiqueta') return fichaDeEtiqueta(estado, bloque);
  if (parte === 'datos' && de !== null) {
    const caben = mide - ETIQUETA;
    return {
      ...(seEstaLiberando(estado, bloque)
        ? {
            nombre: `El hueco que deja \`${de.nombre}\`, en el byte ${en + ETIQUETA}`,
            valor: `${caben} bytes`,
            explicacion:
              'Estos bytes ya no son de nadie. Cuando el hueco entre en la lista, aquí irán los dos enlaces y el pie.',
          }
        : {
            nombre: `Datos de \`${de.nombre}\`, en el byte ${en + ETIQUETA}`,
            valor: `${plural(de.pidio, 'byte pedido', 'bytes pedidos')} de ${caben}`,
            explicacion: `Empiezan en el byte ${en + ETIQUETA}, que es la dirección que recibió el programa. ${
              caben === de.pidio ? 'No sobra ninguno.' : `Sobran ${caben - de.pidio} que nadie va a usar.`
            }`,
          }),
      relaciones: [
        {
          tipo: 'necesita',
          hacia: `${idDe(en)}/etiqueta`,
          explicacion: 'Al liberarlos se lee la etiqueta que tienen justo delante.',
        },
      ],
    };
  }
  if (parte === 'pie' && de === null) {
    return {
      nombre: `Pie del hueco del byte ${en}`,
      valor: String(mide),
      explicacion: 'Los ocho últimos bytes repiten el tamaño, para quien llegue desde el bloque de detrás.',
      relaciones: [
        { tipo: 'copia', hacia: `${idDe(en)}/etiqueta`, explicacion: 'Es el mismo tamaño, sin las marcas.' },
      ],
    };
  }
  if ((parte === 'siguiente' || parte === 'anterior') && de === null && estado.lista.includes(en)) {
    const hacia = enlace(estado, en, parte === 'siguiente' ? 1 : -1);
    return {
      nombre: `Enlace \`${parte}\` del byte ${en}`,
      valor: direccion(hacia),
      explicacion: `Un puntero de ocho bytes, guardado en el hueco. Lleva al ${parte} de la lista.`,
      relaciones: [{ tipo: 'apunta', hacia, explicacion: `Es el ${parte} de la lista libre.` }],
    };
  }
  return null;
}

function fichaDeCuenta(estado: Estado, cual: string): Ficha | null {
  const huecos = libres(estado).map(({ mide }) => mide);
  switch (cual) {
    case 'libre':
      return {
        nombre: 'Bytes libres',
        valor: String(suma(huecos)),
        explicacion: 'La suma de todos los huecos, estén donde estén.',
      };
    case 'mayor':
      return {
        nombre: 'El hueco más grande',
        valor: String(Math.max(0, ...huecos)),
        explicacion: `Lo que de verdad se puede servir de una vez, contando ${ETIQUETA} bytes de etiqueta. La diferencia con los bytes libres es fragmentación externa.`,
        termino: 'fragmentacion',
      };
    case 'dentro':
      return {
        nombre: 'Bytes que sobran dentro de los bloques',
        valor: String(sobraDentro(estado)),
        explicacion: 'Se entregaron sin que nadie los pidiera. Es la fragmentación interna.',
        termino: 'fragmentacion',
      };
    case 'mirados':
      return {
        nombre: 'Huecos mirados',
        valor: String(estado.mirados),
        explicacion: 'Cada uno es una lectura en un sitio distinto de la memoria.',
      };
    default:
      return null;
  }
}

function fichaDeRaiz(estado: Estado, id: IdPieza): Ficha | null {
  const { enCurso, lista, porAqui, terreno, politica } = estado;
  switch (id) {
    case 'terreno':
      return {
        nombre: 'El terreno',
        valor: `${terreno} bytes`,
        explicacion:
          'Una zona pedida una sola vez con `mmap`. Los bloques van pegados, y el tamaño de uno dice dónde empieza el siguiente.',
        partes: [...estado.bloques.map(({ en }) => idDe(en)), 'final'],
      };
    case 'lista':
      return {
        nombre: 'La lista libre',
        valor: lista.length === 0 ? 'vacía' : lista.join(' → '),
        explicacion: `Los huecos, en el orden en que se recorren. Se elige ${COMO_ELIGE[politica]}.`,
        relaciones: lista.slice(0, 1).map((en) => ({
          tipo: 'apunta',
          hacia: idDe(en),
          explicacion: 'Es el primer hueco de la lista.',
        })),
      };
    case 'por-aqui':
      return politica === 'siguiente'
        ? {
            nombre: '`por_aqui`',
            valor: porAqui === null ? 'el principio' : `el ${porAqui}`,
            explicacion: 'Por dónde empezará la próxima búsqueda.',
            relaciones: [
              {
                tipo: 'apunta',
                hacia: porAqui === null ? 'lista' : idDe(porAqui),
                explicacion: 'Es donde se quedó la última búsqueda.',
              },
            ],
          }
        : null;
    case 'peticion':
      return enCurso === null
        ? null
        : {
            nombre: 'Lo que está a medias',
            valor: 'bytes' in enCurso ? `\`pedir(${enCurso.bytes})\`` : `\`liberar(${enCurso.nombre})\``,
            explicacion:
              'mide' in enCurso
                ? `Necesita un bloque de ${enCurso.mide} bytes. Ahora ${FASES[enCurso.fase]}.`
                : `Ahora ${FASES[enCurso.fase]}.`,
          };
    case 'cuentas':
      return {
        nombre: 'Las cuentas',
        valor: `${plural(lista.length, 'hueco', 'huecos')}, ${plural(estado.hechas, 'operación', 'operaciones')}`,
        explicacion: 'Cuánto queda libre, cuánto se puede servir de una vez y cuánto se ha buscado.',
        partes: DE_LA_CUENTA.map((cual) => `cuentas/${cual}`),
      };
    default:
      return null;
  }
}

function examinar(estado: Estado, id: IdPieza): PiezaViva | null {
  const completar = (ficha: Ficha | null, padre: IdPieza | null): PiezaViva | null =>
    ficha === null ? null : { partes: [], relaciones: [], ...ficha, id, padre };
  if (id === 'final') {
    const ultimo = estado.bloques.at(-1);
    return completar(
      {
        nombre: 'El final del terreno',
        valor: String(OCUPADO + (ultimo?.de === null ? 0 : ANTERIOR_OCUPADO)),
        explicacion:
          'La etiqueta de un bloque de tamaño cero, marcado como ocupado. Quien mire detrás del último bloque la encuentra y no sigue.',
        relaciones: [
          { tipo: 'protege', hacia: 'terreno', explicacion: 'Impide que alguien lea más allá del terreno.' },
        ],
      },
      'terreno',
    );
  }
  const cuenta = /^cuentas\/([a-z]+)$/u.exec(id)?.[1];
  if (cuenta !== undefined) return completar(fichaDeCuenta(estado, cuenta), 'cuentas');
  const partes = /^bloque-(\d+)(?:\/([a-z]+))?$/u.exec(id);
  if (partes === null) return completar(fichaDeRaiz(estado, id), null);
  const bloque = buscarBloque(estado, Number(partes[1]));
  if (bloque === undefined || id !== [idDe(bloque.en), ...partes.slice(2, 3)].filter(Boolean).join('/')) {
    return null;
  }
  const parte = partes[2];
  return parte === undefined
    ? completar({ ...fichaDeBloque(estado, bloque), partes: partesDe(bloque) }, 'terreno')
    : completar(fichaDeParte(estado, bloque, parte), idDe(bloque.en));
}

/** Los bloques y la lista: lo que se nombra al contar un paso, si ha cambiado. */
const contables = (estado: Estado): readonly IdPieza[] => [
  ...estado.bloques.flatMap((bloque) => [idDe(bloque.en), ...partesDe(bloque)]),
  'final',
  'lista',
  ...raices(estado).filter((id) => id === 'peticion' || id === 'por-aqui'),
];

/* ---------------------------------------------------------------- La narración */

const QUE_LE_PARECE: Readonly<Record<Veredicto, (mide: number) => string>> = {
  'no-cabe': (mide) => `No llega a ${mide}.`,
  vale: (mide) => `Caben ${mide}, así que se queda con él sin mirar más.`,
  'es-mejor': () => 'De momento es el elegido, y sigue comparando mientras queden otros.',
  'no-mejora': () => 'Cabría, pero ya había uno que le gusta más.',
};

function contar(hecho: Hecho): string {
  switch (hecho.tipo) {
    case 'pide':
      return `Alguien pide ${plural(hecho.bytes, 'byte', 'bytes')} para \`${hecho.nombre}\`. Con la etiqueta y el redondeo hace falta un bloque de ${hecho.mide}.`;
    case 'mira':
      return `Mira un hueco de ${hecho.hueco}. ${QUE_LE_PARECE[hecho.veredicto](hecho.mide)}`;
    case 'sin-sitio':
      return hecho.libre >= hecho.mide
        ? `No queda ningún hueco por mirar. Hay ${hecho.libre} bytes libres, pero no seguidos, y \`pedir\` devuelve \`nullptr\`.`
        : `No queda ningún hueco por mirar, y \`pedir\` devuelve \`nullptr\`.`;
    case 'coloca': {
      const sobra = hecho.hueco - hecho.mide;
      if (sobra >= MINIMO) {
        return `Parte el hueco de ${hecho.hueco}. Los primeros ${hecho.mide} son para \`${hecho.nombre}\` y los otros ${sobra} vuelven a la lista.`;
      }
      return sobra === 0
        ? `El hueco mide justo ${hecho.mide}. Entero para \`${hecho.nombre}\`.`
        : `Sobrarían ${sobra}, que no llegan para otro hueco. Los ${hecho.hueco} van enteros a \`${hecho.nombre}\`.`;
    }
    case 'empieza-a-liberar':
      return `Alguien libera \`${hecho.nombre}\`. Ocho bytes más atrás de su dirección está la etiqueta, que dice que mide ${hecho.mide}.`;
    case 'detras-ocupado':
      return 'Suma su tamaño a su dirección y llega al vecino de detrás. Está ocupado, así que lo deja en paz.';
    case 'delante-ocupado':
      return 'Su segunda marca dice que el vecino de delante está ocupado. No hay nada que juntar.';
    case 'funde-detras':
      return `El vecino de detrás está libre. Lo saca de la lista y suma sus ${hecho.suma}, con lo que ya son ${hecho.mide}.`;
    case 'funde-delante':
      return `El vecino de delante está libre. Su pie dice que mide ${hecho.suma}, así que retrocede hasta su principio y quedan ${hecho.mide} seguidos.`;
    case 'apunta':
      return `Escribe la etiqueta y el pie de un hueco de ${hecho.mide} y lo mete en la lista.`;
  }
}

function narrar(suceso: Suceso): Narracion {
  if ('piezas' in suceso) return { texto: contar(suceso), piezas: suceso.piezas };
  switch (suceso.tipo) {
    case 'nada':
      return { texto: 'El programa ha terminado. Puedes pedir o liberar tú.' };
    case 'a-medias':
      return { texto: 'Antes hay que terminar lo que está a medias.' };
    case 'medida-imposible':
      return { texto: 'Se piden bytes enteros, entre 0 y los que mide el terreno.' };
    case 'no-quedan-letras':
      return { texto: 'Hay un bloque vivo por cada letra. Libera alguno antes de pedir otro.' };
    case 'no-esta':
      return {
        texto: `Ahora mismo \`${suceso.nombre}\` no tiene ningún bloque. En C, liberarlo aquí sería comportamiento indefinido.`,
      };
  }
}

/* ---------------------------------------------------------------- El motor */

const LETRAS = Array.from('abcdefghijklmnopqrstuvwxyz');

function empezarOperacion(estado: Estado, operacion: Operacion): Efecto | Suceso {
  if (operacion.tipo === 'pedir') return empezarAPedir(estado, operacion.nombre, operacion.bytes);
  const bloque = elDe(estado, operacion.nombre);
  return bloque === undefined
    ? { tipo: 'no-esta', nombre: operacion.nombre }
    : empezarALiberar(estado, bloque);
}

function reducir(estado: Estado, accion: Accion) {
  const contado = (antes: Estado, efecto: Efecto | Suceso) => {
    if (!('estado' in efecto)) return { estado: antes, sucesos: [efecto] } as const;
    const piezas = [...new Set([...contables(efecto.estado), ...contables(estado)])].filter((id) =>
      haCambiado(examinar(estado, id), examinar(efecto.estado, id)),
    );
    return { estado: efecto.estado, sucesos: [{ ...efecto.hecho, piezas }] } as const;
  };

  if (accion.tipo === 'paso') {
    if (estado.enCurso !== null) return contado(estado, seguir(estado, estado.enCurso) ?? { tipo: 'nada' });
    const [operacion, ...programa] = estado.programa;
    return operacion === undefined
      ? contado(estado, { tipo: 'nada' })
      : contado({ ...estado, programa }, empezarOperacion({ ...estado, programa }, operacion));
  }
  if (estado.enCurso !== null) return contado(estado, { tipo: 'a-medias' });
  if (accion.tipo === 'liberar') return contado(estado, empezarOperacion(estado, accion));
  if (!Number.isInteger(accion.bytes) || accion.bytes < 0 || accion.bytes > estado.terreno) {
    return contado(estado, { tipo: 'medida-imposible' });
  }
  const cogidas = new Set([
    ...estado.bloques.map(({ de }) => de?.nombre),
    ...estado.programa.map(({ nombre }) => nombre),
  ]);
  const nombre = LETRAS.find((letra) => !cogidas.has(letra));
  return contado(
    estado,
    nombre === undefined ? { tipo: 'no-quedan-letras' } : empezarAPedir(estado, nombre, accion.bytes),
  );
}

function describir(accion: Accion, estado: Estado): string {
  if (accion.tipo === 'pedir') return `Pedir ${plural(accion.bytes, 'byte', 'bytes')}`;
  if (accion.tipo === 'liberar') return `Liberar \`${accion.nombre}\``;
  const { enCurso, programa } = estado;
  if (enCurso === null) {
    const [operacion] = programa;
    if (operacion === undefined) return 'No queda nada por hacer';
    return operacion.tipo === 'pedir'
      ? `El programa pide ${plural(operacion.bytes, 'byte', 'bytes')} para \`${operacion.nombre}\``
      : `El programa libera \`${operacion.nombre}\``;
  }
  switch (enCurso.fase) {
    case 'mirar':
      return enCurso.quedan.length === 0 ? 'Se acaba la lista' : 'Mirar el hueco que toca';
    case 'colocar':
      return `Colocar \`${enCurso.nombre}\` en el hueco elegido`;
    case 'detras':
      return 'Mirar al vecino de detrás';
    case 'delante':
      return 'Mirar al vecino de delante';
    case 'apuntar':
      return 'Meter el hueco en la lista';
  }
}

/** Lo que imprime la función `pintar`: los bloques en orden, con corchetes los ocupados. */
export const pintar = ({ bloques }: Estado): string =>
  bloques.map(({ mide, de }) => (de === null ? `  ${mide} ` : ` [${mide}]`)).join('');

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-asignador-de-lista-libre',
  iniciar: empezar,
  reducir,
  siguiente: ({ enCurso, programa }) => (enCurso === null && programa.length === 0 ? null : { tipo: 'paso' }),
  describir,
  narrar,
  piezas: raices,
  examinar,
  reloj: {
    momento: ({ hechas }) => hechas,
    describir: (hechas) => plural(hechas, 'operación hecha', 'operaciones hechas'),
  },
  invariantes: [
    {
      nombre: 'los bloques van pegados y suman el terreno entero',
      seCumple: ({ bloques, terreno }) =>
        bloques.every(({ en }, lugar) => {
          const antes = bloques[lugar - 1];
          return en === (antes === undefined ? PRIMERO : antes.en + antes.mide);
        }) && suma(bloques.map(({ mide }) => mide)) === terreno - DE_LOS_BORDES,
    },
    {
      nombre: 'en la lista están todos los huecos, cada uno una vez',
      seCumple: (estado) => {
        const huecos = libres(estado).map(({ en }) => en);
        return huecos.length === estado.lista.length && huecos.every((en) => estado.lista.includes(en));
      },
    },
    {
      nombre:
        'la segunda marca de cada etiqueta dice la verdad, salvo detrás del bloque que se está liberando',
      seCumple: (estado) =>
        estado.bloques.every(({ anteriorOcupado }, lugar) => {
          const delante = estado.bloques[lugar - 1];
          if (delante === undefined) return anteriorOcupado;
          return seEstaLiberando(estado, delante) || anteriorOcupado === (delante.de !== null);
        }),
    },
    {
      nombre: 'nunca hay dos huecos seguidos',
      seCumple: ({ bloques }) =>
        bloques.every(({ de }, lugar) => de !== null || bloques[lugar + 1]?.de !== null),
      exigible: ({ funde }) => funde,
    },
    {
      nombre: 'los datos de cada bloque empiezan en un múltiplo de 16 y caben en él',
      seCumple: ({ bloques }) =>
        bloques.every(
          ({ en, mide, de }) =>
            (en + ETIQUETA) % 16 === 0 && mide >= MINIMO && (de === null || de.pidio <= mide - ETIQUETA),
        ),
    },
  ],
};
