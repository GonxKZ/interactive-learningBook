/**
 * El mismo protocolo contado por una máquina de estados y por un hilo que se bloquea.
 *
 * Cada mensaje es una cifra del 1 al 9 y detrás ese número de letras. Las dos versiones son las de
 * `ejemplos/datos-y-operaciones/protocolo` y reciben los mismos bytes a la vez: una guarda por dónde va en
 * una `struct`, y la otra, en la línea en la que está parada y en sus variables.
 */
import type { Cifra } from '../../anatomia/anatomia.ts';
import type { IdPieza } from '../../compartido/identificadores.ts';
import type { Motor, Narracion, PiezaViva, RelacionViva } from '../../laboratorios/nucleo/motor.ts';
import { haCambiado } from '../../laboratorios/nucleo/motor.ts';

/** Lo que cabe en `char texto[9]`. */
const CABEN = 9;

/** Un byte de `texto`: lo último que se escribió en él, o `null` si nadie ha escrito. */
type Letra = string | null;

export interface Maquina {
  readonly estado: 'ESPERA_CIFRA' | 'ESPERA_LETRA';
  readonly faltan: number;
  readonly tiene: number;
  readonly texto: readonly Letra[];
  readonly entregados: readonly string[];
  /** Ha escrito fuera de `texto`. Desde ahí el comportamiento es indefinido y aquí no se inventa nada. */
  readonly rota: boolean;
}

export interface Hilo {
  /** En cuál de los dos `read` está parado. */
  readonly espera: 'cifra' | 'letra';
  readonly cifra: Letra;
  /** Solo existe dentro del `while`, después de leer la cifra. */
  readonly letras: number | null;
  /** Solo existe dentro del `for`. */
  readonly i: number | null;
  readonly texto: readonly Letra[];
  readonly entregados: readonly string[];
  readonly rota: boolean;
}

export interface Conversacion {
  /** Lo que ya está escrito al otro lado y todavía no ha llegado. */
  readonly pendientes: string;
  /** Ha llegado un 0 o una letra donde tocaba una cifra del 1 al 9. */
  readonly fueraDelTrato: boolean;
  readonly maquina: Maquina;
  readonly hilo: Hilo;
}

export interface Configuracion {
  /** Lo que llegará por cada conversación. */
  readonly llegan: readonly string[];
}

export interface Estado {
  readonly conversaciones: readonly Conversacion[];
}

export type Accion =
  | { readonly tipo: 'llega'; readonly conversacion: number }
  | { readonly tipo: 'escribe'; readonly conversacion: number; readonly byte: string };

type Version = 'maquina' | 'hilo';

interface DeUnaVersion {
  readonly conversacion: number;
  readonly quien: Version;
}

type Hecho =
  | { readonly tipo: 'lee-cifra'; readonly byte: string; readonly cuantas: number }
  | { readonly tipo: 'guarda-letra'; readonly byte: string; readonly lugar: number; readonly faltan: number }
  | { readonly tipo: 'entrega'; readonly texto: string }
  | { readonly tipo: 'fuera-de-texto'; readonly byte: string }
  | { readonly tipo: 'ya-rota' };

export type Suceso =
  | (Hecho & DeUnaVersion & { readonly piezas: readonly IdPieza[] })
  | { readonly tipo: 'nada-por-llegar' | 'no-existe'; readonly conversacion: number }
  | { readonly tipo: 'no-admite' };

interface Efecto<Lado> {
  readonly lado: Lado;
  readonly hechos: readonly Hecho[];
}

const vacio: readonly Letra[] = Array.from({ length: CABEN }, () => null);

const nueva = (pendientes: string): Conversacion => ({
  pendientes,
  fueraDelTrato: false,
  maquina: { estado: 'ESPERA_CIFRA', faltan: 0, tiene: 0, texto: vacio, entregados: [], rota: false },
  hilo: { espera: 'cifra', cifra: null, letras: null, i: null, texto: vacio, entregados: [], rota: false },
});

/** `byte - '0'`, como en C. */
const menosCero = (byte: string): number => byte.charCodeAt(0) - '0'.charCodeAt(0);

const poner = (texto: readonly Letra[], lugar: number, byte: string): readonly Letra[] =>
  texto.map((letra, sitio) => (sitio === lugar ? byte : letra));

const leer = (texto: readonly Letra[], cuantas: number): string => texto.slice(0, cuantas).join('');

/** La función `llega` de `estados.c`. */
function atiendeLaMaquina(maquina: Maquina, byte: string): Efecto<Maquina> {
  if (maquina.rota) return { lado: maquina, hechos: [{ tipo: 'ya-rota' }] };
  if (maquina.estado === 'ESPERA_CIFRA') {
    const cuantas = menosCero(byte);
    return {
      lado: { ...maquina, estado: 'ESPERA_LETRA', faltan: cuantas, tiene: 0 },
      hechos: [{ tipo: 'lee-cifra', byte, cuantas }],
    };
  }
  if (maquina.tiene === CABEN) {
    return { lado: { ...maquina, rota: true }, hechos: [{ tipo: 'fuera-de-texto', byte }] };
  }
  const texto = poner(maquina.texto, maquina.tiene, byte);
  const tiene = maquina.tiene + 1;
  const faltan = maquina.faltan - 1;
  const guarda: Hecho = { tipo: 'guarda-letra', byte, lugar: maquina.tiene, faltan };
  if (faltan !== 0) return { lado: { ...maquina, texto, tiene, faltan }, hechos: [guarda] };
  const mensaje = leer(texto, tiene);
  return {
    lado: {
      ...maquina,
      estado: 'ESPERA_CIFRA',
      texto,
      tiene,
      faltan,
      entregados: [...maquina.entregados, mensaje],
    },
    hechos: [guarda, { tipo: 'entrega', texto: mensaje }],
  };
}

/** Lo que hace `atender`, de `hilo.c`, desde que un `read` le da un byte hasta que se para en el siguiente. */
function atiendeElHilo(hilo: Hilo, byte: string): Efecto<Hilo> {
  if (hilo.rota) return { lado: hilo, hechos: [{ tipo: 'ya-rota' }] };
  const { letras, i } = hilo;
  if (letras === null || i === null) {
    const cuantas = menosCero(byte);
    const lee: Hecho = { tipo: 'lee-cifra', byte, cuantas };
    if (cuantas > 0) {
      return { lado: { ...hilo, espera: 'letra', cifra: byte, letras: cuantas, i: 0 }, hechos: [lee] };
    }
    // Con un 0, el `for` da cero vueltas y se entrega un mensaje sin letras.
    return {
      lado: { ...hilo, cifra: byte, entregados: [...hilo.entregados, ''] },
      hechos: [lee, { tipo: 'entrega', texto: '' }],
    };
  }
  if (i === CABEN) return { lado: { ...hilo, rota: true }, hechos: [{ tipo: 'fuera-de-texto', byte }] };
  const texto = poner(hilo.texto, i, byte);
  const guarda: Hecho = { tipo: 'guarda-letra', byte, lugar: i, faltan: letras - i - 1 };
  if (i + 1 < letras) return { lado: { ...hilo, texto, i: i + 1 }, hechos: [guarda] };
  const mensaje = leer(texto, letras);
  return {
    lado: {
      ...hilo,
      espera: 'cifra',
      letras: null,
      i: null,
      texto,
      entregados: [...hilo.entregados, mensaje],
    },
    hechos: [guarda, { tipo: 'entrega', texto: mensaje }],
  };
}

/** ¿Es un byte que el modelo sabe interpretar? Una eñe son dos bytes en UTF-8. */
const seAdmite = (byte: string): boolean => /^[0-9a-z]$/u.test(byte);

const esperaCifra = ({ hilo, maquina }: Conversacion): boolean =>
  hilo.espera === 'cifra' || maquina.estado === 'ESPERA_CIFRA';

function recibe(estado: Estado, numero: number, conversacion: Conversacion, byte: string) {
  const maquina = atiendeLaMaquina(conversacion.maquina, byte);
  const hilo = atiendeElHilo(conversacion.hilo, byte);
  const despues: Conversacion = {
    ...conversacion,
    fueraDelTrato: conversacion.fueraDelTrato || (esperaCifra(conversacion) && !/^[1-9]$/u.test(byte)),
    maquina: maquina.lado,
    hilo: hilo.lado,
  };
  const siguiente: Estado = {
    conversaciones: estado.conversaciones.map((otra, lugar) => (lugar === numero - 1 ? despues : otra)),
  };
  const contar = (quien: Version, hechos: readonly Hecho[]): readonly Suceso[] => {
    const piezas = idsDe(numero, quien, siguiente).filter((id) =>
      haCambiado(examinar(estado, id), examinar(siguiente, id)),
    );
    return hechos.map((hecho) => ({ ...hecho, conversacion: numero, quien, piezas }));
  };
  return {
    estado: siguiente,
    sucesos: [...contar('maquina', maquina.hechos), ...contar('hilo', hilo.hechos)],
  };
}

/* ---------------------------------------------------------------- Las piezas */

const deLaMaquina = ['estado', 'faltan', 'tiene', 'texto', 'entregados'] as const;
const delHilo = ['linea', 'cifra', 'letras', 'i', 'texto', 'entregados'] as const;

function partesDe(quien: Version, { hilo }: Conversacion): readonly string[] {
  if (quien === 'maquina') return deLaMaquina;
  return delHilo.filter((parte) => (parte !== 'letras' && parte !== 'i') || hilo[parte] !== null);
}

const idsDe = (numero: number, quien: Version, estado: Estado): readonly IdPieza[] => {
  const conversacion = estado.conversaciones[numero - 1];
  const raiz = `conversacion-${numero}/${quien}`;
  return conversacion === undefined
    ? []
    : [raiz, ...partesDe(quien, conversacion).map((parte) => `${raiz}/${parte}`)];
};

const enFila = (texto: readonly Letra[]): string => texto.map((letra) => letra ?? '·').join(' ');

const mensajes = (entregados: readonly string[]): string =>
  entregados.length === 0
    ? 'ninguno'
    : entregados.map((texto) => (texto === '' ? 'uno vacío' : `«${texto}»`)).join(', ');

const LINEA = {
  cifra: '`while (read(e->lectura, &cifra, 1) == 1)`',
  letra: '`if (read(e->lectura, &texto[i], 1) != 1)`',
} as const;

const TAMANO: Cifra = {
  nombre: 'Ocupa',
  valor: '24 bytes',
  categoria: 'observacion',
  matiz: '`sizeof(struct conexion)` en x86-64',
};
const PILA: Cifra = {
  nombre: 'Ocupa',
  valor: 'unos 9 KiB de memoria y 8 MiB de direcciones',
  categoria: 'observacion',
  matiz: 'por hilo, con 400 hilos esperando en la máquina del libro',
};

type Ficha = Pick<PiezaViva, 'nombre' | 'valor' | 'explicacion'> & Partial<PiezaViva>;

const equivale = (hacia: string, explicacion: string): RelacionViva => ({
  tipo: 'equivale',
  hacia,
  explicacion,
});

function fichaDeLaMaquina(
  parte: string,
  maquina: Maquina,
  { hilo }: Conversacion,
  raiz: string,
): Ficha | null {
  const suHilo = `${raiz}/hilo`;
  switch (parte) {
    case 'estado':
      return {
        nombre: '`estado`',
        valor: `\`${maquina.estado}\``,
        explicacion:
          maquina.estado === 'ESPERA_CIFRA'
            ? 'El próximo byte se tomará por una cifra.'
            : 'El próximo byte se tomará por una letra del mensaje.',
        termino: 'maquina-de-estados',
        relaciones: [
          equivale(
            `${suHilo}/linea`,
            'Ninguna variable del hilo guarda esto. Lo dice la línea en la que está parado.',
          ),
          {
            tipo: 'controla',
            hacia: `${raiz}/maquina/texto`,
            explicacion: 'Decide si el byte que llega se guarda o se toma por una cifra.',
          },
        ],
      };
    case 'faltan':
      return {
        nombre: '`faltan`',
        valor: String(maquina.faltan),
        explicacion:
          'Cuántas letras quedan para acabar el mensaje. Baja de una en una, y el mensaje se entrega al llegar a 0.',
        relaciones:
          hilo.letras === null
            ? []
            : [equivale(`${suHilo}/letras`, 'El hilo no guarda cuántas faltan. Es `letras` menos `i`.')],
      };
    case 'tiene':
      return {
        nombre: '`tiene`',
        valor: String(maquina.tiene),
        explicacion: 'Cuántas letras hay guardadas, que es también el sitio de la próxima.',
        relaciones:
          hilo.i === null
            ? []
            : [equivale(`${suHilo}/i`, 'Los dos dicen en qué sitio cae la próxima letra.')],
      };
    case 'texto':
      return {
        nombre: '`texto`',
        valor: enFila(maquina.texto),
        explicacion: maquina.rota
          ? 'Ha llegado una décima letra y aquí solo caben nueve. Se ha escrito fuera del array.'
          : 'Nueve bytes. Solo cuentan los primeros, tantos como dice `tiene`. Los demás son lo que quedó de antes.',
        relaciones: [
          equivale(`${suHilo}/texto`, 'Es el mismo array, aquí en la `struct` y allí en la pila.'),
        ],
      };
    case 'entregados':
      return {
        nombre: 'Lo que ha entregado la máquina',
        valor: mensajes(maquina.entregados),
        explicacion: 'Los mensajes completos, en el orden en que se han pasado a `entregar`.',
      };
    default:
      return null;
  }
}

function fichaDelHilo(parte: string, hilo: Hilo): Ficha | null {
  switch (parte) {
    case 'linea':
      return {
        nombre: 'La línea en la que está parado',
        valor: LINEA[hilo.espera],
        explicacion:
          hilo.espera === 'cifra'
            ? 'Está en el primer `read`, así que lo próximo que lea será una cifra. En la máquina lo dice `estado`.'
            : 'Está en el segundo `read`, así que lo próximo que lea será una letra. En la máquina lo dice `estado`.',
      };
    case 'cifra':
      return {
        nombre: '`cifra`',
        valor: hilo.cifra === null ? 'sin valor todavía' : `«${hilo.cifra}»`,
        explicacion:
          'La última cifra que leyó, tal como llegó. No se vuelve a usar después de calcular `letras`.',
      };
    case 'letras':
      return hilo.letras === null
        ? null
        : {
            nombre: '`letras`',
            valor: String(hilo.letras),
            explicacion:
              'Cuántas letras tiene el mensaje entero. La variable existe mientras dura este mensaje.',
          };
    case 'i':
      return hilo.i === null
        ? null
        : {
            nombre: '`i`',
            valor: String(hilo.i),
            explicacion: 'Por qué letra va. Existe solo mientras dura el `for`.',
          };
    case 'texto':
      return {
        nombre: '`texto`, en la pila',
        valor: enFila(hilo.texto),
        explicacion: hilo.rota
          ? 'Ha llegado una décima letra y aquí solo caben nueve. Se ha escrito en otra parte de la pila.'
          : 'Nueve bytes en la pila del hilo. Solo cuentan los que lleva leídos de este mensaje.',
      };
    case 'entregados':
      return {
        nombre: 'Lo que ha entregado el hilo',
        valor: mensajes(hilo.entregados),
        explicacion: 'Los mensajes completos, en el orden en que se han pasado a `entregar`.',
      };
    default:
      return null;
  }
}

const INDEFINIDO = 'ha escrito fuera de `texto`';

function fichaDeLaVersion(quien: Version, { maquina, hilo }: Conversacion, raiz: string): Ficha {
  return quien === 'maquina'
    ? {
        nombre: 'La máquina de estados',
        valor: maquina.rota
          ? INDEFINIDO
          : maquina.estado === 'ESPERA_CIFRA'
            ? 'espera una cifra'
            : 'espera una letra',
        explicacion:
          'Entre un byte y otro no se está ejecutando. Lo que recuerda son estos miembros de una `struct`.',
        cifras: [TAMANO],
      }
    : {
        nombre: 'El hilo',
        valor: hilo.rota
          ? INDEFINIDO
          : `duerme en el ${hilo.espera === 'cifra' ? 'primer' : 'segundo'} \`read\``,
        explicacion:
          'Entre un byte y otro está bloqueado. Lo que recuerda está en su pila y en la línea por la que va.',
        termino: 'hilo',
        cifras: [PILA],
        relaciones: [
          {
            tipo: 'espera',
            hacia: raiz,
            explicacion: 'No sigue hasta que llegue otro byte de esta conversación.',
          },
        ],
      };
}

function examinar(estado: Estado, id: IdPieza): PiezaViva | null {
  const partes = /^conversacion-(\d+)(?:\/(maquina|hilo)(?:\/([a-z]+))?)?$/u.exec(id);
  const conversacion = estado.conversaciones[Number(partes?.[1]) - 1];
  if (partes === null || conversacion === undefined) return null;
  const raiz = `conversacion-${partes[1] ?? ''}`;
  const completar = (
    ficha: Ficha | null,
    padre: IdPieza | null,
    hijas: readonly IdPieza[],
  ): PiezaViva | null => (ficha === null ? null : { relaciones: [], ...ficha, id, padre, partes: hijas });

  const quien = partes[2];
  if (quien !== 'maquina' && quien !== 'hilo') {
    const { pendientes } = conversacion;
    return completar(
      {
        nombre: `Conversación ${partes[1] ?? ''}`,
        valor: pendientes === '' ? 'no queda nada por llegar' : `por llegar «${pendientes}»`,
        explicacion: 'Cada byte que llega se entrega a la vez a la máquina de estados y al hilo.',
      },
      null,
      [`${raiz}/maquina`, `${raiz}/hilo`],
    );
  }
  const version = `${raiz}/${quien}`;
  const parte = partes[3];
  if (parte === undefined) {
    const hijas = partesDe(quien, conversacion).map((nombre) => `${version}/${nombre}`);
    return completar(fichaDeLaVersion(quien, conversacion, raiz), raiz, hijas);
  }
  const ficha =
    quien === 'maquina'
      ? fichaDeLaMaquina(parte, conversacion.maquina, conversacion, raiz)
      : fichaDelHilo(parte, conversacion.hilo);
  return completar(ficha, version, []);
}

/* ---------------------------------------------------------------- La narración */

function contarDeLaMaquina(suceso: Hecho): string {
  switch (suceso.tipo) {
    case 'lee-cifra':
      return `La máquina lee «${suceso.byte}», pone \`faltan\` a ${suceso.cuantas} y pasa a \`ESPERA_LETRA\`.`;
    case 'guarda-letra':
      return `La máquina guarda la «${suceso.byte}» en \`texto[${suceso.lugar}]\` y deja \`faltan\` en ${suceso.faltan}.`;
    case 'entrega':
      return `\`faltan\` ha llegado a 0. La máquina entrega «${suceso.texto}» y vuelve a \`ESPERA_CIFRA\`.`;
    case 'fuera-de-texto':
      return `La máquina escribe la «${suceso.byte}» en \`texto[9]\`, que no existe. Desde aquí el comportamiento es indefinido.`;
    case 'ya-rota':
      return 'La máquina ya había escrito fuera de `texto`. No se puede decir qué hace.';
  }
}

function contarDelHilo(suceso: Hecho): string {
  switch (suceso.tipo) {
    case 'lee-cifra':
      return suceso.cuantas > 0
        ? `El hilo despierta con «${suceso.byte}», entra en el \`for\` y se duerme en el segundo \`read\`.`
        : `El hilo despierta con «${suceso.byte}», y el \`for\` da cero vueltas.`;
    case 'guarda-letra':
      return suceso.faltan > 0
        ? `El hilo despierta, tiene la «${suceso.byte}» en \`texto[${suceso.lugar}]\` y vuelve a dormirse en el mismo \`read\`.`
        : `El hilo despierta con la «${suceso.byte}» en \`texto[${suceso.lugar}]\` y sale del \`for\`.`;
    case 'entrega':
      return `El hilo entrega ${suceso.texto === '' ? 'un mensaje vacío' : `«${suceso.texto}»`} y se duerme en el primer \`read\`.`;
    case 'fuera-de-texto':
      return `El hilo ha pedido que la «${suceso.byte}» caiga en \`texto[9]\`, que no existe. Desde aquí el comportamiento es indefinido.`;
    case 'ya-rota':
      return 'El hilo ya había escrito fuera de `texto`. No se puede decir qué hace.';
  }
}

function narrar(suceso: Suceso): Narracion {
  switch (suceso.tipo) {
    case 'no-admite':
      return {
        texto: 'Solo se admiten cifras y letras minúsculas, de una en una. La eñe no, porque son dos bytes.',
      };
    case 'no-existe':
      return { texto: `No hay ninguna conversación ${suceso.conversacion}.` };
    case 'nada-por-llegar':
      return { texto: `En la conversación ${suceso.conversacion} no queda nada por llegar.` };
    case 'lee-cifra':
    case 'guarda-letra':
    case 'entrega':
    case 'fuera-de-texto':
    case 'ya-rota':
      return {
        texto: suceso.quien === 'maquina' ? contarDeLaMaquina(suceso) : contarDelHilo(suceso),
        piezas: suceso.piezas,
      };
  }
}

/* ---------------------------------------------------------------- El motor */

function reducir(estado: Estado, accion: Accion) {
  const { conversacion: numero } = accion;
  const conversacion = estado.conversaciones[numero - 1];
  if (conversacion === undefined) {
    return { estado, sucesos: [{ tipo: 'no-existe', conversacion: numero }] } as const;
  }
  if (accion.tipo === 'escribe') {
    return seAdmite(accion.byte)
      ? recibe(estado, numero, conversacion, accion.byte)
      : ({ estado, sucesos: [{ tipo: 'no-admite' }] } as const);
  }
  const byte = conversacion.pendientes[0];
  if (byte === undefined) {
    return { estado, sucesos: [{ tipo: 'nada-por-llegar', conversacion: numero }] } as const;
  }
  return recibe(estado, numero, { ...conversacion, pendientes: conversacion.pendientes.slice(1) }, byte);
}

const alternativas = ({ conversaciones }: Estado): readonly Accion[] =>
  conversaciones.flatMap(({ pendientes }, lugar) =>
    pendientes === '' ? [] : [{ tipo: 'llega', conversacion: lugar + 1 } as const],
  );

/** Le toca a la que tiene más por llegar: así dos conversaciones igual de largas se turnan. */
function siguiente(estado: Estado): Accion | null {
  const porLlegar = ({ conversacion }: Accion): number =>
    estado.conversaciones[conversacion - 1]?.pendientes.length ?? 0;
  return alternativas(estado).reduce<Accion | null>(
    (mejor, otra) => (mejor === null || porLlegar(otra) > porLlegar(mejor) ? otra : mejor),
    null,
  );
}

const cumpleElTrato = ({ conversaciones }: Estado): boolean =>
  conversaciones.every(({ fueraDelTrato }) => !fueraDelTrato);

const iguales = (unos: readonly string[], otros: readonly string[]): boolean =>
  unos.length === otros.length && unos.every((texto, lugar) => texto === otros[lugar]);

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-maquina-de-estados-o-hilo',
  iniciar: ({ llegan }) => ({ conversaciones: llegan.map(nueva) }),
  reducir,
  siguiente,
  alternativas,
  describir: (accion, { conversaciones }) => {
    const { conversacion } = accion;
    const byte = accion.tipo === 'escribe' ? accion.byte : conversaciones[conversacion - 1]?.pendientes[0];
    return byte === undefined || !seAdmite(byte)
      ? `No llega nada a la conversación ${conversacion}`
      : `Llega «${byte}» a la conversación ${conversacion}`;
  },
  narrar,
  piezas: ({ conversaciones }) => conversaciones.map((_, lugar) => `conversacion-${lugar + 1}`),
  examinar,
  invariantes: [
    {
      nombre: 'las dos versiones entregan los mismos mensajes',
      seCumple: ({ conversaciones }) =>
        conversaciones.every(({ maquina, hilo }) => iguales(maquina.entregados, hilo.entregados)),
      exigible: cumpleElTrato,
    },
    {
      nombre: '`estado` dice en qué línea está parado el hilo, y `faltan` vale `letras` menos `i`',
      seCumple: ({ conversaciones }) =>
        conversaciones.every(({ maquina, hilo }) =>
          hilo.letras === null || hilo.i === null
            ? maquina.estado === 'ESPERA_CIFRA' && hilo.espera === 'cifra'
            : maquina.estado === 'ESPERA_LETRA' &&
              hilo.espera === 'letra' &&
              maquina.faltan === hilo.letras - hilo.i &&
              maquina.tiene === hilo.i,
        ),
      exigible: cumpleElTrato,
    },
    {
      nombre: 'nadie escribe fuera de `texto`',
      seCumple: ({ conversaciones }) =>
        conversaciones.every(({ maquina, hilo }) => !maquina.rota && !hilo.rota),
      exigible: cumpleElTrato,
    },
  ],
};
