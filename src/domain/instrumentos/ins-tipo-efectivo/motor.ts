import type { Cita } from '../../compartido/identificadores.ts';
import { mismoDato } from '../../laboratorios/nucleo/datos.ts';
import type { Motor, Narracion, PiezaViva, RelacionViva } from '../../laboratorios/nucleo/motor.ts';
import { acceder, vacia } from './memoria.ts';
import type { Acceso, Memoria, Operacion, Sitio, Vista } from './memoria.ts';
import { EN_C } from './tipos.ts';
import type { Motivo } from './tipos.ts';

export interface Configuracion {
  readonly sitio: Sitio;
  /** Lo que hace el programa de la escena si el lector no interviene. */
  readonly guion: readonly Operacion[];
}

export interface Estado {
  readonly memoria: Memoria;
  readonly guion: readonly Operacion[];
}

export interface Suceso {
  readonly acceso: Acceso;
  readonly sitio: Sitio;
  readonly antes: Memoria['efectivo'];
  readonly despues: Memoria['efectivo'];
}

export const CITA_TIPO_EFECTIVO: Cita = {
  recurso: '04-especificacion-2024-wg14-c23-n3220',
  lugar: '§6.5.1, párr. 6',
};
export const CITA_LISTA: Cita = {
  recurso: '04-especificacion-2024-wg14-c23-n3220',
  lugar: '§6.5.1, párr. 7',
};

const codigo = (texto: string): string => `\`${texto}\``;

/** Un valor tal como se lee en una frase, con la coma decimal. */
const enPalabras = (valor: number): string => String(valor).replace('.', ',');

function describir(operacion: Operacion): string {
  switch (operacion.clase) {
    case 'escribir':
      return `Escribe ${enPalabras(operacion.valor)} como ${codigo(EN_C[operacion.como])}`;
    case 'leer':
      return operacion.como === 'unsigned-char'
        ? 'Lee los bytes con `unsigned char`'
        : `Lee como ${codigo(EN_C[operacion.como])}`;
    case 'copiar':
      return `Copia con \`memcpy\` un ${codigo(EN_C[operacion.desde])} que vale ${enPalabras(operacion.valor)}`;
  }
}

/** La sentencia que hace esa operación sobre `sitio`, un `void *` o el nombre de la variable declarada. */
export function sentenciaDe(operacion: Operacion): string {
  switch (operacion.clase) {
    case 'escribir':
      return `*(${EN_C[operacion.como]} *)sitio = ${valorEnC(operacion.como, operacion.valor)};`;
    case 'leer':
      return operacion.como === 'unsigned-char'
        ? 'for (int i = 0; i < 4; i++) ((unsigned char *)sitio)[i];'
        : `*(${EN_C[operacion.como]} *)sitio;`;
    case 'copiar':
      return `memcpy(sitio, &otro, 4);  // ${EN_C[operacion.desde]} otro = ${valorEnC(operacion.desde, operacion.valor)};`;
  }
}

function valorEnC(tipo: Vista, valor: number): string {
  if (tipo !== 'float') return String(valor);
  return Number.isInteger(valor) ? `${String(valor)}.0f` : `${String(valor)}f`;
}

const PORQUES: Readonly<Record<Motivo, string>> = {
  'mismo-tipo': 'es el mismo tipo',
  'solo-cambia-el-signo': 'es el mismo tipo con otro signo',
  'lo-contiene': 'es una `struct` que lo contiene',
  'es-su-miembro': 'es el primer miembro de la `struct`',
  caracter: 'un tipo carácter puede mirar los bytes de cualquier objeto',
  extension: 'el atributo `may_alias` pide que se le trate como a un tipo carácter',
  ninguno: 'no hay nada en la lista que lo permita',
};

function narrarAcceso({ acceso, sitio, antes, despues }: Suceso): string {
  const { operacion, efectivo, permiso, leido } = acceso;
  const hecho = codigo(sentenciaDe(operacion));
  if (!permiso.permitido && operacion.clase !== 'copiar') {
    return `${hecho} llega como ${codigo(EN_C[operacion.como])} a un objeto de tipo efectivo ${codigo(EN_C[efectivo])}, y ${PORQUES.ninguno}. Es comportamiento indefinido.`;
  }
  const cambio =
    despues === null || antes === despues ? '' : ` El tipo efectivo pasa a ser ${codigo(EN_C[despues])}.`;
  if (operacion.clase === 'copiar') {
    const resto =
      sitio.clase === 'declarado'
        ? ` El objeto está declarado, así que sigue siendo ${codigo(EN_C[sitio.tipo])}.`
        : cambio;
    return `${hecho} copia los bytes, y eso siempre se puede.${resto}`;
  }
  if (operacion.clase === 'escribir') return `${hecho} está permitido: ${PORQUES[permiso.motivo]}.${cambio}`;
  if (leido === null) {
    return `${hecho} no choca con ningún tipo, pero faltan bytes por escribir y lo que se lea no es ningún valor.`;
  }
  return `${hecho} da ${codigo(leido)}. Está permitido porque ${PORQUES[permiso.motivo]}.`;
}

const categoria = 'norma' as const;

function piezaDeByte(memoria: Memoria, indice: number): PiezaViva | null {
  const byte = memoria.bytes[indice];
  if (byte === undefined) return null;
  return {
    id: `byte-${String(indice)}`,
    padre: 'sitio',
    nombre: `Byte ${String(indice)}`,
    valor: byte === null ? 'sin escribir' : byte.toString(16).padStart(2, '0'),
    explicacion:
      byte === null
        ? 'Nadie ha escrito aquí todavía. Leerlo no da ningún valor con el que se pueda contar.'
        : 'Ocho bits. No guardan de qué tipo son: eso lo pone la expresión que los lee.',
    partes: [],
    relaciones: [],
  };
}

function piezaDeAcceso(memoria: Memoria, indice: number): PiezaViva | null {
  const acceso = memoria.accesos[indice];
  if (acceso === undefined) return null;
  const { operacion, permiso, efectivo, leido } = acceso;
  const relaciones: readonly RelacionViva[] = [
    { tipo: 'apunta', hacia: 'sitio', explicacion: 'Llega a estos cuatro bytes.', categoria },
    ...(operacion.clase !== 'leer' && memoria.sitio.clase === 'pedido' && permiso.motivo !== 'caracter'
      ? [
          {
            tipo: 'controla',
            hacia: 'tipo-efectivo',
            explicacion: 'Al escribir en memoria sin tipo declarado, le da el suyo.',
            categoria,
          } as const,
        ]
      : []),
  ];
  return {
    id: `acceso-${String(indice)}`,
    padre: null,
    nombre: `Acceso ${String(indice + 1)}`,
    categoria,
    valor: permiso.permitido ? (leido ?? 'permitido') : 'prohibido',
    explicacion: `${codigo(sentenciaDe(operacion))} sobre un objeto de tipo efectivo ${codigo(EN_C[efectivo])}: ${PORQUES[permiso.motivo]}.`,
    partes: [],
    relaciones,
    cita: CITA_LISTA,
  };
}

const indiceDe = (id: string, prefijo: string): number =>
  id.startsWith(prefijo) && /^\d+$/u.test(id.slice(prefijo.length)) ? Number(id.slice(prefijo.length)) : -1;

function examinar({ memoria }: Estado, id: string): PiezaViva | null {
  if (id === 'sitio') {
    const { sitio } = memoria;
    return {
      id,
      padre: null,
      nombre: sitio.clase === 'pedido' ? 'Los cuatro bytes que dio malloc' : 'La variable declarada',
      categoria,
      valor: sitio.clase === 'pedido' ? 'sin tipo declarado' : `declarado como ${EN_C[sitio.tipo]}`,
      explicacion:
        sitio.clase === 'pedido'
          ? 'La memoria dinámica no tiene tipo declarado, así que su tipo lo van poniendo las escrituras.'
          : 'Una declaración fija el tipo efectivo del objeto para toda su vida.',
      partes: memoria.bytes.map((_, indice) => `byte-${String(indice)}`),
      relaciones: [],
      cita: CITA_TIPO_EFECTIVO,
    };
  }
  if (id === 'tipo-efectivo') {
    return {
      id,
      padre: null,
      nombre: 'Tipo efectivo',
      ingles: 'effective type',
      termino: 'tipo-efectivo',
      categoria,
      valor: memoria.efectivo === null ? 'ninguno' : EN_C[memoria.efectivo],
      explicacion:
        memoria.efectivo === null
          ? 'Todavía no ha escrito nadie. Hasta entonces, cada acceso se juzga con su propio tipo.'
          : 'No está en los bytes ni en ninguna otra parte de la máquina. Es la cuenta que lleva la norma para decidir qué accesos valen.',
      partes: [],
      relaciones: [
        {
          tipo: 'describe',
          hacia: 'sitio',
          explicacion: 'Dice con qué tipos se puede llegar a él.',
          categoria,
        },
      ],
      cita: CITA_TIPO_EFECTIVO,
    };
  }
  const byte = indiceDe(id, 'byte-');
  if (byte >= 0) return piezaDeByte(memoria, byte);
  const acceso = indiceDe(id, 'acceso-');
  return acceso >= 0 ? piezaDeAcceso(memoria, acceso) : null;
}

export const motor: Motor<Configuracion, Estado, Operacion, Suceso> = {
  id: 'ins-tipo-efectivo',
  iniciar: ({ sitio, guion }) => ({ memoria: vacia(sitio), guion }),
  reducir: ({ memoria, guion }, operacion) => {
    const despues = acceder(memoria, operacion);
    const acceso = despues.accesos[memoria.accesos.length];
    return {
      // Si el lector se sale del guion, lo que queda de él ya no viene a cuento.
      estado: { memoria: despues, guion: mismoDato(guion[0], operacion) ? guion.slice(1) : [] },
      sucesos:
        acceso === undefined
          ? []
          : [{ acceso, sitio: memoria.sitio, antes: memoria.efectivo, despues: despues.efectivo }],
    };
  },
  siguiente: ({ guion }) => guion[0] ?? null,
  describir,
  narrar: (suceso): Narracion => ({ texto: narrarAcceso(suceso), categoria }),
  piezas: ({ memoria }) => [
    'sitio',
    'tipo-efectivo',
    ...memoria.accesos.map((_, indice) => `acceso-${String(indice)}`),
  ],
  examinar,
  invariantes: [
    {
      nombre: 'El tipo efectivo de un objeto declarado es el de su declaración',
      seCumple: ({ memoria: { sitio, efectivo } }) => sitio.clase === 'pedido' || efectivo === sitio.tipo,
    },
    {
      nombre: 'Escribir en memoria recién pedida nunca rompe la regla',
      seCumple: ({ memoria: { sitio, accesos } }) =>
        sitio.clase === 'declarado' ||
        accesos.every(({ operacion, permiso }) => operacion.clase === 'leer' || permiso.permitido),
    },
  ],
};
