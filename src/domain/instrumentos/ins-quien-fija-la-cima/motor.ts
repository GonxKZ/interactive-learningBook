/**
 * El montón de glibc 2.43 en x86-64, con las direcciones y los tamaños que tiene de verdad.
 *
 * Los números salen de seguir a `malloc` y a `free` con `ejemplos/asignador-por-dentro/contraste`, y las
 * pruebas exigen que cada operación deje aquí el mismo montón, byte a byte, que dejó allí.
 */
import type { IdPieza } from '../../compartido/identificadores.ts';
import type { Motor, Narracion, PiezaViva, RelacionViva } from '../../laboratorios/nucleo/motor.ts';
import { haCambiado } from '../../laboratorios/nucleo/motor.ts';

const PAGINA = 4096;
const CABECERA = 8;
/** De la dirección de un trozo a la de sus datos. */
const HASTA_LOS_DATOS = 16;
const MINIMO = 32;
/** Lo que glibc pide de más cada vez que amplía el montón, y lo que deja al recortarlo: `M_TOP_PAD`. */
const DE_SOBRA = 131_072;
/** Los dos umbrales empiezan en 128 KiB. */
const UMBRAL_INICIAL = 131_072;
/** El umbral de `mmap` sube solo, pero nunca pasa de 32 MiB. */
const UMBRAL_MAXIMO = 33_554_432;
/** El trozo más grande que se guarda en la caché del hilo. */
const MAYOR_DE_LA_CACHE = 1040;
const CABEN_EN_LA_CACHE = 16;
const TABLAS_DE_LA_CACHE = 768;
/** `free` solo piensa en recortar si el trozo que ha quedado llega a 64 KiB. */
const MERECE_COMPARAR = 65_536;

export type Operacion =
  | { readonly tipo: 'pedir'; readonly nombre: string; readonly bytes: number }
  | { readonly tipo: 'liberar'; readonly nombre: string }
  | { readonly tipo: 'recortar' };

export interface Configuracion {
  readonly programa: readonly Operacion[];
}

export type Uso =
  | { readonly tipo: 'vivo'; readonly nombre: string; readonly pidio: number }
  /** Liberado, pero guardado en la caché del hilo. Para sus vecinos sigue ocupado. */
  | { readonly tipo: 'guardado' }
  | { readonly tipo: 'tablas' }
  | { readonly tipo: 'hueco' };

export interface Trozo {
  /** Bytes desde el principio del montón. */
  readonly en: number;
  readonly mide: number;
  readonly uso: Uso;
}

export interface Aparte {
  readonly nombre: string;
  readonly pidio: number;
  readonly mide: number;
}

/** Páginas seguidas con memoria detrás, de `desde` a `hasta` sin contar la última. */
export interface Tramo {
  readonly desde: number;
  readonly hasta: number;
}

export type EnCurso =
  | { readonly fase: 'ampliar'; readonly nombre: string; readonly bytes: number; readonly mide: number }
  | { readonly fase: 'guardar'; readonly en: number }
  | { readonly fase: 'comparar' }
  | { readonly fase: 'recortar' };

export interface Estado {
  /** Todos los trozos menos el superior, de menor a mayor dirección. */
  readonly trozos: readonly Trozo[];
  /** Dónde acaba el montón, que es lo que mueve `brk`. */
  readonly fin: number;
  /** Los trozos de la caché. El último que entró sale el primero. */
  readonly cache: readonly number[];
  /** Los huecos que todavía no se han ordenado por tamaños, del más antiguo al más reciente. */
  readonly sinOrdenar: readonly number[];
  /** Lo que sobró la última vez que se partió un hueco para una petición pequeña. */
  readonly ultimoResto: number | null;
  readonly aparte: readonly Aparte[];
  readonly presentes: readonly Tramo[];
  readonly umbralDeMmap: number;
  readonly umbralDeRecorte: number;
  readonly llamadas: number;
  readonly enCurso: EnCurso | null;
  readonly programa: readonly Operacion[];
  readonly hechas: number;
}

export type Accion =
  | { readonly tipo: 'paso' }
  | { readonly tipo: 'pedir'; readonly bytes: number }
  | { readonly tipo: 'liberar'; readonly nombre: string }
  | { readonly tipo: 'recortar' };

type Origen = 'cache' | 'hueco' | 'cima';

type Hecho =
  | { readonly tipo: 'sirve'; readonly nombre: string; readonly mide: number; readonly origen: Origen }
  | { readonly tipo: 'no-llega'; readonly nombre: string; readonly mide: number; readonly cima: number }
  | { readonly tipo: 'amplia'; readonly nombre: string; readonly cuanto: number }
  | { readonly tipo: 'mapea'; readonly nombre: string; readonly mide: number }
  | {
      readonly tipo: 'desmapea';
      readonly nombre: string;
      readonly mide: number;
      readonly umbral: number | null;
    }
  | { readonly tipo: 'estrena'; readonly nombre: string }
  | { readonly tipo: 'guarda' }
  | { readonly tipo: 'funde'; readonly nombre: string; readonly mide: number }
  | { readonly tipo: 'sube-a-la-cima'; readonly nombre: string; readonly mide: number }
  | { readonly tipo: 'no-recorta'; readonly cima: number; readonly umbral: number }
  | { readonly tipo: 'recorta'; readonly cuanto: number; readonly cima: number }
  | { readonly tipo: 'suelta'; readonly paginas: number }
  | { readonly tipo: 'recorta-del-todo'; readonly cuanto: number };

export type Suceso =
  | (Hecho & { readonly piezas: readonly IdPieza[] })
  | { readonly tipo: 'nada' | 'a-medias' | 'medida-imposible' | 'no-quedan-letras' }
  | { readonly tipo: 'no-esta'; readonly nombre: string };

/* ---------------------------------------------------------------- Las cuentas */

/** Un número como se escribe en el libro: `4096`, `135 168`. */
export const numero = (valor: number): string =>
  valor < 10_000 ? String(valor) : String(valor).replaceAll(/\B(?=(?:\d{3})+$)/gu, '\u202F');

const plural = (cuantos: number, uno: string, varios: string): string =>
  `${numero(cuantos)} ${cuantos === 1 ? uno : varios}`;

const haciaArriba = (valor: number, paso: number): number => Math.ceil(valor / paso) * paso;
const haciaAbajo = (valor: number, paso: number): number => Math.floor(valor / paso) * paso;

const redondear = (bytes: number): number => Math.max(MINIMO, haciaArriba(bytes + CABECERA, 16));

const suma = (numeros: readonly number[]): number => numeros.reduce((total, otro) => total + otro, 0);

/** Dónde empieza el trozo superior. */
export const cimaEn = ({ trozos }: Estado): number => {
  const ultimo = trozos.at(-1);
  return ultimo === undefined ? 0 : ultimo.en + ultimo.mide;
};

const cimaMide = (estado: Estado): number => estado.fin - cimaEn(estado);

const juntar = (tramos: readonly Tramo[]): readonly Tramo[] =>
  [...tramos]
    .sort((uno, otro) => uno.desde - otro.desde)
    .reduce<readonly Tramo[]>((juntos, tramo) => {
      const ultimo = juntos.at(-1);
      return ultimo !== undefined && tramo.desde <= ultimo.hasta
        ? [...juntos.slice(0, -1), { desde: ultimo.desde, hasta: Math.max(ultimo.hasta, tramo.hasta) }]
        : [...juntos, tramo];
    }, []);

/** Escribir en unos bytes trae sus páginas a la memoria. */
const tocar = (tramos: readonly Tramo[], ...bytes: readonly (readonly [number, number])[]) =>
  juntar([
    ...tramos,
    ...bytes.map(([desde, hasta]) => ({
      desde: Math.floor(desde / PAGINA),
      hasta: Math.floor((hasta - 1) / PAGINA) + 1,
    })),
  ]);

const soltar = (tramos: readonly Tramo[], fuera: Tramo): readonly Tramo[] =>
  tramos
    .flatMap(({ desde, hasta }) => [
      { desde, hasta: Math.min(hasta, fuera.desde) },
      { desde: Math.max(desde, fuera.hasta), hasta },
    ])
    .filter(({ desde, hasta }) => desde < hasta);

const cuantasPaginas = (tramos: readonly Tramo[]): number =>
  suma(tramos.map(({ desde, hasta }) => hasta - desde));

const paginasDe = ({ pidio }: Aparte): number => Math.ceil((pidio + HASTA_LOS_DATOS) / PAGINA);

/** Lo que `free` y `malloc` escriben en un hueco: su cabecera, sus enlaces y, al final, su tamaño otra vez. */
const marcasDeHueco = (en: number, mide: number): readonly (readonly [number, number])[] => [
  [en + CABECERA, en + (mide < 1024 ? 32 : 48)],
  [en + mide, en + mide + HASTA_LOS_DATOS],
];

const empezar = ({ programa }: Configuracion): Estado => ({
  trozos: [],
  fin: 0,
  cache: [],
  sinOrdenar: [],
  ultimoResto: null,
  aparte: [],
  presentes: [],
  umbralDeMmap: UMBRAL_INICIAL,
  umbralDeRecorte: UMBRAL_INICIAL,
  llamadas: 0,
  enCurso: null,
  programa,
  hechas: 0,
});

/* ---------------------------------------------------------------- malloc */

interface Efecto {
  readonly estado: Estado;
  readonly hecho: Hecho;
}

const buscarTrozo = ({ trozos }: Estado, en: number | null): Trozo | undefined =>
  trozos.find((trozo) => trozo.en === en);

const elDe = ({ trozos }: Estado, nombre: string): Trozo | undefined =>
  trozos.find(({ uso }) => uso.tipo === 'vivo' && uso.nombre === nombre);

const cambiar = (trozos: readonly Trozo[], en: number, ...por: readonly Trozo[]): readonly Trozo[] =>
  trozos.flatMap((trozo) => (trozo.en === en ? por : [trozo]));

/** Pone `mide` bytes en el trozo superior, que tiene que llegar. */
function deLaCima(estado: Estado, mide: number, uso: Uso, escritos: number): Estado {
  const en = cimaEn(estado);
  return {
    ...estado,
    trozos: [...estado.trozos, { en, mide, uso }],
    presentes: tocar(
      estado.presentes,
      [en + CABECERA, en + HASTA_LOS_DATOS + escritos],
      [en + mide + CABECERA, en + mide + HASTA_LOS_DATOS],
    ),
  };
}

/** De qué hueco saca glibc un trozo: el más pequeño de los que llegan. */
function elegirHueco(estado: Estado, mide: number): Trozo | undefined {
  const huecos = estado.trozos.filter(({ uso }) => uso.tipo === 'hueco');
  const [unico, ...otros] = estado.sinOrdenar;
  const resto = buscarTrozo(estado, estado.ultimoResto);
  if (
    mide < 1024 &&
    otros.length === 0 &&
    resto !== undefined &&
    unico === resto.en &&
    resto.mide > mide + MINIMO &&
    !huecos.some((hueco) => hueco.mide === mide)
  ) {
    return resto;
  }
  return huecos
    .filter((hueco) => hueco.mide >= mide)
    .reduce<Trozo | undefined>(
      (mejor, hueco) => (mejor === undefined || hueco.mide < mejor.mide ? hueco : mejor),
      undefined,
    );
}

function delHueco(estado: Estado, hueco: Trozo, mide: number, uso: Uso, escritos: number): Estado {
  const sobra = hueco.mide - mide;
  const parte = sobra >= MINIMO;
  const resto: Trozo = { en: hueco.en + mide, mide: sobra, uso: { tipo: 'hueco' } };
  const suyo: Trozo = { en: hueco.en, mide: parte ? mide : hueco.mide, uso };
  const escribe = tocar(estado.presentes, [hueco.en + CABECERA, hueco.en + HASTA_LOS_DATOS + escritos]);
  return {
    ...estado,
    trozos: cambiar(estado.trozos, hueco.en, ...(parte ? [suyo, resto] : [suyo])),
    // Al buscar se ordenan por tamaños todos los huecos pendientes. Lo que sobra se queda sin ordenar.
    sinOrdenar: parte ? [resto.en] : [],
    ultimoResto: parte && mide < 1024 ? resto.en : estado.ultimoResto,
    presentes: tocar(
      escribe,
      ...(parte
        ? marcasDeHueco(resto.en, resto.mide)
        : [[hueco.en + hueco.mide + CABECERA, hueco.en + hueco.mide + HASTA_LOS_DATOS] as const]),
    ),
  };
}

function pedir(estado: Estado, nombre: string, bytes: number): Efecto {
  const mide = redondear(bytes);
  const uso: Uso = { tipo: 'vivo', nombre, pidio: bytes };
  const acabado = { ...estado, hechas: estado.hechas + 1 };
  const guardado = estado.cache.findLast((en) => buscarTrozo(estado, en)?.mide === mide);
  if (guardado !== undefined) {
    return {
      estado: {
        ...acabado,
        cache: estado.cache.filter((en) => en !== guardado),
        trozos: cambiar(estado.trozos, guardado, { en: guardado, mide, uso }),
      },
      hecho: { tipo: 'sirve', nombre, mide, origen: 'cache' },
    };
  }
  const hueco = elegirHueco(estado, mide);
  if (hueco !== undefined) {
    return {
      estado: delHueco(acabado, hueco, mide, uso, bytes),
      hecho: { tipo: 'sirve', nombre, mide, origen: 'hueco' },
    };
  }
  if (cimaMide(estado) >= mide + MINIMO) {
    return {
      estado: deLaCima({ ...acabado, sinOrdenar: [] }, mide, uso, bytes),
      hecho: { tipo: 'sirve', nombre, mide, origen: 'cima' },
    };
  }
  return {
    estado: { ...estado, sinOrdenar: [], enCurso: { fase: 'ampliar', nombre, bytes, mide } },
    hecho: { tipo: 'no-llega', nombre, mide, cima: cimaMide(estado) },
  };
}

function ampliar(estado: Estado, { nombre, bytes, mide }: EnCurso & { fase: 'ampliar' }): Efecto {
  const acabado = { ...estado, enCurso: null, hechas: estado.hechas + 1, llamadas: estado.llamadas + 1 };
  if (mide >= estado.umbralDeMmap) {
    const mapa = haciaArriba(mide + CABECERA, PAGINA);
    return {
      estado: { ...acabado, aparte: [...estado.aparte, { nombre, pidio: bytes, mide: mapa }] },
      hecho: { tipo: 'mapea', nombre, mide: mapa },
    };
  }
  const cuanto = haciaArriba(mide + DE_SOBRA + MINIMO - cimaMide(estado), PAGINA);
  return {
    estado: deLaCima(
      { ...acabado, fin: estado.fin + cuanto },
      mide,
      { tipo: 'vivo', nombre, pidio: bytes },
      bytes,
    ),
    hecho: { tipo: 'amplia', nombre, cuanto },
  };
}

/* ---------------------------------------------------------------- free */

function liberarAparte(estado: Estado, bloque: Aparte): Efecto {
  const { nombre, mide } = bloque;
  const sube = mide > estado.umbralDeMmap && mide <= UMBRAL_MAXIMO;
  return {
    estado: {
      ...estado,
      aparte: estado.aparte.filter((otro) => otro !== bloque),
      umbralDeMmap: sube ? mide : estado.umbralDeMmap,
      umbralDeRecorte: sube ? 2 * mide : estado.umbralDeRecorte,
      llamadas: estado.llamadas + 1,
      hechas: estado.hechas + 1,
    },
    hecho: { tipo: 'desmapea', nombre, mide, umbral: sube ? mide : null },
  };
}

const hayTablas = ({ trozos }: Estado): boolean => trozos.some(({ uso }) => uso.tipo === 'tablas');

const cabeEnLaCache = (estado: Estado, mide: number): boolean =>
  mide <= MAYOR_DE_LA_CACHE &&
  estado.cache.filter((en) => buscarTrozo(estado, en)?.mide === mide).length < CABEN_EN_LA_CACHE;

function guardar(estado: Estado, trozo: Trozo): Efecto {
  return {
    estado: {
      ...estado,
      trozos: cambiar(estado.trozos, trozo.en, { ...trozo, uso: { tipo: 'guardado' } }),
      cache: [...estado.cache, trozo.en],
      enCurso: null,
      hechas: estado.hechas + 1,
    },
    hecho: { tipo: 'guarda' },
  };
}

/** Junta un trozo con sus vecinos libres y, si toca el trozo superior, también con él. */
function fundir(estado: Estado, trozo: Trozo, nombre: string): Efecto {
  const esHueco = (otro: Trozo | undefined): otro is Trozo => otro?.uso.tipo === 'hueco';
  const antes = estado.trozos.find(({ en, mide }) => en + mide === trozo.en);
  const despues = buscarTrozo(estado, trozo.en + trozo.mide);
  const juntos = [antes, trozo, despues].filter((otro) => otro === trozo || esHueco(otro));
  const absorbidos = juntos.flatMap((otro) => (otro === undefined ? [] : [otro.en]));
  const en = Math.min(...absorbidos);
  const mide = suma(juntos.map((otro) => otro?.mide ?? 0));
  const fuera = estado.trozos.filter((otro) => !absorbidos.includes(otro.en));
  const sinOrdenar = estado.sinOrdenar.filter((otro) => !absorbidos.includes(otro));
  const ultimoResto =
    estado.ultimoResto !== null && absorbidos.includes(estado.ultimoResto) ? null : estado.ultimoResto;
  const aLaCima = en + mide === cimaEn(estado);
  const total = aLaCima ? estado.fin - en : mide;
  const compara = total >= MERECE_COMPARAR;
  const comun = {
    ...estado,
    ultimoResto,
    enCurso: compara ? ({ fase: 'comparar' } as const) : null,
    hechas: compara ? estado.hechas : estado.hechas + 1,
  };
  if (aLaCima) {
    return {
      estado: {
        ...comun,
        trozos: fuera,
        sinOrdenar,
        presentes: tocar(estado.presentes, [en + CABECERA, en + HASTA_LOS_DATOS]),
      },
      hecho: { tipo: 'sube-a-la-cima', nombre, mide: total },
    };
  }
  const hueco: Trozo = { en, mide, uso: { tipo: 'hueco' } };
  return {
    estado: {
      ...comun,
      trozos: [...fuera, hueco].sort((uno, otro) => uno.en - otro.en),
      sinOrdenar: [...sinOrdenar, en],
      presentes: tocar(estado.presentes, ...marcasDeHueco(en, mide)),
    },
    hecho: { tipo: 'funde', nombre, mide },
  };
}

function estrenarCache(estado: Estado, trozo: Trozo, nombre: string): Efecto {
  const uso: Uso = { tipo: 'tablas' };
  const hueco = elegirHueco(estado, TABLAS_DE_LA_CACHE);
  const escritos = TABLAS_DE_LA_CACHE - HASTA_LOS_DATOS;
  const puestas =
    hueco === undefined
      ? deLaCima(conSitioEnLaCima(estado, TABLAS_DE_LA_CACHE), TABLAS_DE_LA_CACHE, uso, escritos)
      : delHueco(estado, hueco, TABLAS_DE_LA_CACHE, uso, escritos);
  return {
    estado: { ...puestas, enCurso: { fase: 'guardar', en: trozo.en } },
    hecho: { tipo: 'estrena', nombre },
  };
}

/** El mismo estado, con el montón ampliado si al trozo superior no le caben `mide` bytes. */
function conSitioEnLaCima(estado: Estado, mide: number): Estado {
  if (cimaMide(estado) >= mide + MINIMO) return estado;
  const cuanto = haciaArriba(mide + DE_SOBRA + MINIMO - cimaMide(estado), PAGINA);
  return { ...estado, fin: estado.fin + cuanto, llamadas: estado.llamadas + 1 };
}

function liberar(estado: Estado, nombre: string): Efecto | null {
  const aparte = estado.aparte.find((bloque) => bloque.nombre === nombre);
  if (aparte !== undefined) return liberarAparte(estado, aparte);
  const trozo = elDe(estado, nombre);
  if (trozo === undefined) return null;
  if (trozo.mide <= MAYOR_DE_LA_CACHE && !hayTablas(estado)) return estrenarCache(estado, trozo, nombre);
  return cabeEnLaCache(estado, trozo.mide) ? guardar(estado, trozo) : fundir(estado, trozo, nombre);
}

/** Baja el final del montón y deja `pad` bytes de sobra en el trozo superior. */
function recortarCima(estado: Estado, pad: number): { readonly estado: Estado; readonly cuanto: number } {
  const cuanto = Math.max(0, haciaAbajo(cimaMide(estado) - MINIMO - 1 - pad, PAGINA));
  if (cuanto === 0) return { estado, cuanto };
  const fin = estado.fin - cuanto;
  return {
    estado: {
      ...estado,
      fin,
      llamadas: estado.llamadas + 1,
      presentes: soltar(estado.presentes, { desde: fin / PAGINA, hasta: estado.fin / PAGINA }),
    },
    cuanto,
  };
}

function comparar(estado: Estado): Efecto {
  const cima = cimaMide(estado);
  const acabado = { ...estado, enCurso: null, hechas: estado.hechas + 1 };
  const recorte =
    cima >= estado.umbralDeRecorte ? recortarCima(acabado, DE_SOBRA) : { estado: acabado, cuanto: 0 };
  return {
    estado: recorte.estado,
    hecho:
      recorte.cuanto === 0
        ? { tipo: 'no-recorta', cima, umbral: estado.umbralDeRecorte }
        : { tipo: 'recorta', cuanto: recorte.cuanto, cima },
  };
}

/** La primera mitad de `malloc_trim(0)`: suelta las páginas enteras que caen dentro de un hueco. */
function soltarHuecos(estado: Estado): Efecto {
  let presentes = estado.presentes;
  let llamadas = estado.llamadas;
  for (const { en, mide, uso } of estado.trozos) {
    const desde = haciaArriba(en + 48, PAGINA) / PAGINA;
    const hasta = Math.floor((en + mide) / PAGINA);
    if (uso.tipo !== 'hueco' || hasta <= desde) continue;
    presentes = soltar(presentes, { desde, hasta });
    llamadas += 1;
  }
  return {
    estado: { ...estado, presentes, llamadas, enCurso: { fase: 'recortar' } },
    hecho: { tipo: 'suelta', paginas: cuantasPaginas(estado.presentes) - cuantasPaginas(presentes) },
  };
}

function recortarDelTodo(estado: Estado): Efecto {
  const { estado: recortado, cuanto } = recortarCima(
    { ...estado, enCurso: null, hechas: estado.hechas + 1 },
    0,
  );
  return { estado: recortado, hecho: { tipo: 'recorta-del-todo', cuanto } };
}

function seguir(estado: Estado, curso: EnCurso): Efecto | null {
  switch (curso.fase) {
    case 'ampliar':
      return ampliar(estado, curso);
    case 'guardar': {
      const trozo = buscarTrozo(estado, curso.en);
      return trozo === undefined ? null : guardar(estado, trozo);
    }
    case 'comparar':
      return comparar(estado);
    case 'recortar':
      return recortarDelTodo(estado);
  }
}

/* ---------------------------------------------------------------- Las piezas */

const idDe = (en: number): IdPieza => `trozo-${en}`;

const raices = (estado: Estado): readonly IdPieza[] => [
  'monton',
  ...estado.aparte.map(({ nombre }) => `aparte-${nombre}`),
  'umbrales',
  'memoria',
  ...(estado.enCurso === null ? [] : ['a-medias']),
];

const presentesDe = (estado: Estado, desde: number, hasta: number): number =>
  cuantasPaginas(estado.presentes) -
  cuantasPaginas(
    soltar(estado.presentes, { desde: Math.floor(desde / PAGINA), hasta: Math.ceil(hasta / PAGINA) }),
  );

type Ficha = Pick<PiezaViva, 'nombre' | 'valor' | 'explicacion'> & Partial<PiezaViva>;

function fichaDeTrozo(estado: Estado, { en, mide, uso }: Trozo): Ficha {
  const valor = plural(mide, 'byte', 'bytes');
  const tapa: readonly RelacionViva[] =
    uso.tipo !== 'hueco' && en + mide === cimaEn(estado)
      ? [
          {
            tipo: 'protege',
            hacia: 'cima',
            explicacion:
              'Es el último. Mientras siga aquí, lo que se libere debajo no puede llegar a la cima.',
          },
        ]
      : [];
  switch (uso.tipo) {
    case 'vivo':
      return {
        nombre: `Bloque \`${uso.nombre}\``,
        valor,
        explicacion: `El programa pidió ${plural(uso.pidio, 'byte', 'bytes')} y todavía los está usando.`,
        relaciones: tapa,
      };
    case 'guardado':
      return {
        nombre: `Trozo guardado en el byte ${numero(en)}`,
        valor,
        explicacion:
          'Está liberado, pero la caché del hilo lo guarda para la próxima petición de su tamaño. Sus vecinos lo ven ocupado y no se juntan con él.',
        relaciones: tapa,
      };
    case 'tablas':
      return {
        nombre: 'Las tablas de la caché del hilo',
        valor,
        explicacion:
          'Se crean la primera vez que se libera un bloque pequeño, y ya no se quitan. Dicen qué trozos hay guardados de cada tamaño.',
        relaciones: [
          ...tapa,
          ...estado.cache.map((guardado): RelacionViva => ({
            tipo: 'apunta',
            hacia: idDe(guardado),
            explicacion: 'Lo tiene guardado para la próxima petición de su tamaño.',
          })),
        ],
      };
    case 'hueco':
      return {
        nombre: `Hueco del byte ${numero(en)}`,
        valor,
        explicacion: `Está libre para el asignador. Para el sistema sigue siendo memoria del proceso, con ${plural(presentesDe(estado, en, en + mide), 'página', 'páginas')} detrás.`,
        termino: 'lista-libre',
      };
  }
}

function fichaDeMemoria(estado: Estado, cual: string): Ficha | null {
  const paginas = cuantasPaginas(estado.presentes) + suma(estado.aparte.map((bloque) => paginasDe(bloque)));
  switch (cual) {
    case 'presente':
      return {
        nombre: 'Memoria que ocupa',
        valor: `${plural(paginas, 'página', 'páginas')}, ${numero(paginas * 4)} KiB`,
        explicacion: 'Las páginas que tienen un marco detrás. Es lo que `top` enseña en la columna RES.',
      };
    case 'pedida':
      return {
        nombre: 'Lo que usa el programa',
        valor: plural(
          suma([
            ...estado.trozos.map(({ uso }) => (uso.tipo === 'vivo' ? uso.pidio : 0)),
            ...estado.aparte.map(({ pidio }) => pidio),
          ]),
          'byte',
          'bytes',
        ),
        explicacion: 'Lo que ha pedido y todavía no ha liberado.',
      };
    case 'monton':
      return {
        nombre: 'Lo que mide el montón',
        valor: plural(estado.fin, 'byte', 'bytes'),
        explicacion: 'Desde su principio hasta donde lo ha dejado el último `brk`.',
      };
    case 'llamadas':
      return {
        nombre: 'Llamadas al sistema',
        valor: String(estado.llamadas),
        explicacion: 'Las que han cambiado algo: `brk`, `mmap`, `munmap` y `madvise`.',
      };
    default:
      return null;
  }
}

const QUE_FALTA = {
  ampliar: ['pedir memoria al sistema', 'Lo que hay no basta, y toca elegir entre `brk` y `mmap`.'],
  guardar: ['guardar el bloque', 'Las tablas ya existen. Falta apuntar en ellas el bloque que se libera.'],
  comparar: ['comparar la cima', 'Falta ver si el trozo superior llega al umbral de recorte.'],
  recortar: ['recortar la cima', 'Los huecos ya no tienen páginas enteras. Falta bajar el final del montón.'],
} as const;

function fichaDeRaiz(estado: Estado, id: IdPieza): Ficha | null {
  const cima = cimaMide(estado);
  switch (id) {
    case 'monton':
      return {
        nombre: 'El montón',
        valor: plural(estado.fin, 'byte', 'bytes'),
        explicacion:
          'Una sola zona de direcciones seguidas. Solo puede crecer y encoger por arriba, porque `brk` mueve su final y nada más.',
        partes: [...estado.trozos.map(({ en }) => idDe(en)), 'cima'],
        relaciones: [{ tipo: 'necesita', hacia: 'cima', explicacion: 'Solo encoge si la cima está libre.' }],
      };
    case 'umbrales':
      return {
        nombre: 'Los umbrales',
        valor: `${numero(estado.umbralDeMmap)} y ${numero(estado.umbralDeRecorte)}`,
        explicacion: 'Deciden con qué llamada se pide un bloque grande y cuándo se recorta el montón.',
        partes: ['umbrales/mmap', 'umbrales/recorte'],
      };
    case 'umbrales/mmap':
      return {
        nombre: '`M_MMAP_THRESHOLD`',
        valor: plural(estado.umbralDeMmap, 'byte', 'bytes'),
        explicacion:
          'Si nada de lo que hay llega, un trozo de este tamaño o mayor se pide con `mmap`, fuera del montón.',
        padre: 'umbrales',
        relaciones: [
          { tipo: 'controla', hacia: 'monton', explicacion: 'Decide qué bloques no pasan por él.' },
        ],
      };
    case 'umbrales/recorte':
      return {
        nombre: '`M_TRIM_THRESHOLD`',
        valor: plural(estado.umbralDeRecorte, 'byte', 'bytes'),
        explicacion: `Cuando el trozo superior llega a este tamaño, \`free\` baja el final del montón. Ahora mide ${numero(cima)}.`,
        padre: 'umbrales',
        relaciones: [{ tipo: 'controla', hacia: 'cima', explicacion: 'Decide cuándo se recorta.' }],
      };
    case 'cima':
      return {
        nombre: 'El trozo superior',
        valor: plural(cima, 'byte', 'bytes'),
        explicacion: `Lo que queda libre hasta el final del montón, con ${plural(presentesDe(estado, estado.fin - cima, estado.fin), 'página', 'páginas')} detrás. De aquí sale lo que no cabe en ningún hueco.`,
        padre: 'monton',
      };
    case 'memoria':
      return {
        nombre: 'La memoria',
        valor: `${numero((cuantasPaginas(estado.presentes) + suma(estado.aparte.map(paginasDe))) * 4)} KiB`,
        explicacion: 'Lo que ocupa el proceso, comparado con lo que usa el programa.',
        partes: ['presente', 'pedida', 'monton', 'llamadas'].map((cual) => `memoria/${cual}`),
      };
    case 'a-medias':
      return estado.enCurso === null
        ? null
        : {
            nombre: 'Lo que está a medias',
            valor: QUE_FALTA[estado.enCurso.fase][0],
            explicacion: QUE_FALTA[estado.enCurso.fase][1],
          };
    default:
      return null;
  }
}

function examinar(estado: Estado, id: IdPieza): PiezaViva | null {
  const completar = (ficha: Ficha | null, padre: IdPieza | null): PiezaViva | null =>
    ficha === null ? null : { partes: [], relaciones: [], padre, ...ficha, id };
  const trozo = estado.trozos.find(({ en }) => idDe(en) === id);
  if (trozo !== undefined) return completar(fichaDeTrozo(estado, trozo), 'monton');
  const bloque = estado.aparte.find(({ nombre }) => `aparte-${nombre}` === id);
  if (bloque !== undefined) {
    return completar(
      {
        nombre: `Bloque \`${bloque.nombre}\`, aparte`,
        valor: plural(bloque.mide, 'byte', 'bytes'),
        explicacion: `Tiene su propia zona, pedida con \`mmap\`. Son ${plural(bloque.mide / PAGINA, 'página entera', 'páginas enteras')} para ${plural(bloque.pidio, 'byte', 'bytes')}.`,
      },
      null,
    );
  }
  const cual = /^memoria\/([a-z]+)$/u.exec(id)?.[1];
  return cual === undefined
    ? completar(fichaDeRaiz(estado, id), null)
    : completar(fichaDeMemoria(estado, cual), 'memoria');
}

const contables = (estado: Estado): readonly IdPieza[] => [
  'monton',
  ...estado.trozos.map(({ en }) => idDe(en)),
  'cima',
  ...estado.aparte.map(({ nombre }) => `aparte-${nombre}`),
  'umbrales/mmap',
  'umbrales/recorte',
  'memoria/presente',
  'a-medias',
];

/* ---------------------------------------------------------------- La narración */

const DE_DONDE: Readonly<Record<Origen, string>> = {
  cache: 'La caché del hilo tenía guardado uno de ese tamaño, y lo da sin mirar nada más.',
  hueco: 'Lo saca de un hueco.',
  cima: 'No hay ningún hueco que valga, y lo corta del trozo superior.',
};

function contar(hecho: Hecho): string {
  switch (hecho.tipo) {
    case 'sirve':
      return `Para \`${hecho.nombre}\` hace falta un trozo de ${numero(hecho.mide)}. ${DE_DONDE[hecho.origen]}`;
    case 'no-llega':
      return `Para \`${hecho.nombre}\` hace falta un trozo de ${numero(hecho.mide)}. No hay ningún hueco que valga, y ${
        hecho.cima === 0 ? 'el montón está vacío' : `en la cima quedan ${numero(hecho.cima)}`
      }.`;
    case 'amplia':
      return `No llega al umbral de \`mmap\`, así que \`brk\` sube el final del montón ${numero(hecho.cuanto)} bytes. De ahí sale \`${hecho.nombre}\`, y sobran más de 128 KiB para lo que venga.`;
    case 'mapea':
      return `Llega al umbral de \`mmap\`. El bloque \`${hecho.nombre}\` tendrá una zona para él solo, de ${numero(hecho.mide)} bytes.`;
    case 'desmapea':
      return `La zona de \`${hecho.nombre}\` era solo suya. \`munmap\` la quita, y sus ${numero(hecho.mide)} bytes vuelven al sistema.${
        hecho.umbral === null
          ? ''
          : ` A partir de ahora, el umbral de \`mmap\` es ${numero(hecho.umbral)} y el de recorte, el doble.`
      }`;
    case 'estrena':
      return `El bloque \`${hecho.nombre}\` es el primero pequeño que se libera. Para apuntarlo hacen falta las tablas de la caché, y glibc les da ahora ${TABLAS_DE_LA_CACHE} bytes del montón.`;
    case 'guarda':
      return 'Es pequeño y cabe en la caché del hilo. Se queda donde está, guardado para la próxima petición de su tamaño.';
    case 'funde':
      return `El bloque \`${hecho.nombre}\` queda libre, junto con los huecos que tenía al lado. Son ${numero(hecho.mide)} bytes seguidos, y entre ellos y la cima hay algo que no está libre.`;
    case 'sube-a-la-cima':
      return `Desde el bloque \`${hecho.nombre}\` hasta el final ya no hay nada ocupado. Todo pasa al trozo superior, que mide ${numero(hecho.mide)}.`;
    case 'no-recorta':
      return hecho.cima >= hecho.umbral
        ? `El trozo superior llega al umbral, pero descontando los 128 KiB que se guardan no sobra ni una página entera.`
        : `El trozo superior mide ${numero(hecho.cima)}, menos que los ${numero(hecho.umbral)} del umbral de recorte. Se queda todo como está.`;
    case 'recorta':
      return `El trozo superior mide ${numero(hecho.cima)} y pasa del umbral. \`brk\` baja el final del montón ${numero(hecho.cuanto)} bytes y deja unos 128 KiB para la próxima vez.`;
    case 'suelta':
      return hecho.paginas === 0
        ? '`malloc_trim` busca huecos con alguna página entera dentro que todavía tenga memoria. No hay ninguno.'
        : `\`malloc_trim\` recorre los huecos y suelta con \`madvise\` sus páginas enteras. Son ${numero(hecho.paginas)}. Las direcciones siguen siendo del montón.`;
    case 'recorta-del-todo':
      return hecho.cuanto === 0
        ? 'En la cima no sobra ninguna página entera.'
        : `Y baja con \`brk\` el final del montón ${numero(hecho.cuanto)} bytes, sin guardarse nada de sobra.`;
  }
}

function narrar(suceso: Suceso): Narracion {
  switch (suceso.tipo) {
    case 'nada':
      return { texto: 'El programa ha terminado. Puedes seguir tú.' };
    case 'a-medias':
      return { texto: 'Antes hay que terminar lo que está a medias.' };
    case 'medida-imposible':
      return { texto: `Se piden bytes enteros, entre 0 y ${numero(UMBRAL_MAXIMO)}.` };
    case 'no-quedan-letras':
      return { texto: 'Hay un bloque vivo por cada letra. Libera alguno antes de pedir otro.' };
    case 'no-esta':
      return { texto: `Ahora mismo \`${suceso.nombre}\` no tiene ningún bloque que liberar.` };
    default:
      return { texto: contar(suceso), piezas: suceso.piezas };
  }
}

/* ---------------------------------------------------------------- El motor */

const LETRAS = Array.from('abcdefghijklmnopqrstuvwxyz');

function empezarOperacion(estado: Estado, operacion: Operacion): Efecto | Suceso {
  if (operacion.tipo === 'pedir') return pedir(estado, operacion.nombre, operacion.bytes);
  if (operacion.tipo === 'recortar') return soltarHuecos(estado);
  return liberar(estado, operacion.nombre) ?? { tipo: 'no-esta', nombre: operacion.nombre };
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
  if (accion.tipo !== 'pedir') return contado(estado, empezarOperacion(estado, accion));
  if (!Number.isInteger(accion.bytes) || accion.bytes < 0 || accion.bytes > UMBRAL_MAXIMO) {
    return contado(estado, { tipo: 'medida-imposible' });
  }
  const nombre = LETRAS.find(
    (letra) =>
      elDe(estado, letra) === undefined &&
      !estado.aparte.some((bloque) => bloque.nombre === letra) &&
      !estado.programa.some((operacion) => 'nombre' in operacion && operacion.nombre === letra),
  );
  return contado(
    estado,
    nombre === undefined ? { tipo: 'no-quedan-letras' } : pedir(estado, nombre, accion.bytes),
  );
}

const nombrar = (operacion: Operacion | Accion, quien: string): string => {
  switch (operacion.tipo) {
    case 'pedir':
      return `${quien} pide ${plural(operacion.bytes, 'byte', 'bytes')}${'nombre' in operacion ? ` para \`${operacion.nombre}\`` : ''}`;
    case 'liberar':
      return `${quien} libera \`${operacion.nombre}\``;
    case 'recortar':
      return `${quien} llama a \`malloc_trim(0)\``;
    case 'paso':
      return 'No queda nada por hacer';
  }
};

const CONTINUAR = {
  ampliar: 'Pedir memoria al sistema',
  guardar: 'Guardar el bloque en la caché',
  comparar: 'Comparar la cima con el umbral de recorte',
  recortar: 'Recortar la cima',
} as const;

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-quien-fija-la-cima',
  iniciar: empezar,
  reducir,
  siguiente: ({ enCurso, programa }) => (enCurso === null && programa.length === 0 ? null : { tipo: 'paso' }),
  describir: (accion, { enCurso, programa }) => {
    if (accion.tipo !== 'paso') return nombrar(accion, 'El lector');
    return enCurso === null ? nombrar(programa[0] ?? accion, 'El programa') : CONTINUAR[enCurso.fase];
  },
  narrar,
  piezas: raices,
  examinar,
  reloj: {
    momento: ({ hechas }) => hechas,
    describir: (hechas) => plural(hechas, 'operación hecha', 'operaciones hechas'),
  },
  invariantes: [
    {
      nombre: 'los trozos van pegados desde el principio del montón, y el superior llega hasta el final',
      seCumple: (estado) =>
        estado.trozos.every(({ en }, lugar) => {
          const antes = estado.trozos[lugar - 1];
          return en === (antes === undefined ? 0 : antes.en + antes.mide);
        }) && cimaEn(estado) <= estado.fin,
    },
    {
      nombre: 'el montón termina en el borde de una página',
      seCumple: ({ fin }) => fin % PAGINA === 0,
    },
    {
      nombre: 'no hay dos huecos seguidos, ni uno pegado al trozo superior',
      seCumple: ({ trozos }) =>
        trozos.every(
          ({ uso }, lugar) =>
            uso.tipo !== 'hueco' ||
            (trozos[lugar + 1] !== undefined && trozos[lugar + 1]?.uso.tipo !== 'hueco'),
        ),
    },
    {
      nombre: 'los bytes que usa el programa tienen memoria detrás',
      seCumple: (estado) =>
        estado.trozos.every(({ en, uso }) => {
          if (uso.tipo !== 'vivo') return true;
          const desde = Math.floor((en + HASTA_LOS_DATOS) / PAGINA);
          const hasta = Math.floor((en + HASTA_LOS_DATOS + Math.max(uso.pidio, 1) - 1) / PAGINA) + 1;
          return estado.presentes.some((tramo) => tramo.desde <= desde && hasta <= tramo.hasta);
        }),
    },
  ],
};
