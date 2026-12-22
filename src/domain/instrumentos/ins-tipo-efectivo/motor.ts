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
  /** El acceso que ya había dejado el programa sin definir, contando desde cero. */
  readonly rota: Memoria['primeraRota'];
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

/** Cómo se llega al objeto en C: por el `void *` que dio `malloc` o por la variable `n`. */
function llegada(sitio: Sitio): string {
  if (sitio.clase === 'pedido') return 'sitio';
  return sitio.tipo === 'unsigned-char' ? 'n' : '&n';
}

/** La sentencia que hace esa operación sobre el objeto. */
export function sentenciaDe(operacion: Operacion, sitio: Sitio): string {
  const donde = llegada(sitio);
  switch (operacion.clase) {
    case 'escribir':
      return `*(${EN_C[operacion.como]} *)${donde} = ${valorEnC(operacion.como, operacion.valor)};`;
    case 'leer':
      return operacion.como === 'unsigned-char'
        ? `for (int i = 0; i < 4; i++) ((unsigned char *)${donde})[i];`
        : `*(${EN_C[operacion.como]} *)${donde};`;
    case 'copiar':
      return `memcpy(${donde}, &otro, sizeof otro);  // ${EN_C[operacion.desde]} otro = ${valorEnC(operacion.desde, operacion.valor)};`;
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

/** Por qué vale o no vale un acceso. Quien escribe en memoria sin tipo declarado no se compara con nada. */
const porQue = ({ operacion, permiso }: Acceso, sitio: Sitio): string =>
  sitio.clase === 'pedido' && operacion.clase === 'escribir' && operacion.como !== 'unsigned-char'
    ? 'el objeto no tiene tipo declarado y toma el de quien escribe'
    : PORQUES[permiso.motivo];

function narrarAcceso(suceso: Suceso): string {
  const { acceso, rota } = suceso;
  const hecho = narrarSolo(suceso);
  return rota === null || !acceso.permiso.permitido
    ? hecho
    : `${hecho} Pero el programa dejó de estar definido en el acceso ${String(rota + 1)}.`;
}

function narrarSolo({ acceso, sitio, antes, despues }: Suceso): string {
  const { operacion, efectivo, permiso, leido } = acceso;
  const hecho = codigo(sentenciaDe(operacion, sitio));
  if (!permiso.permitido && operacion.clase !== 'copiar') {
    return `${hecho} llega como ${codigo(EN_C[operacion.como])} a un objeto de tipo efectivo ${codigo(EN_C[efectivo])}, y ${PORQUES.ninguno}. Es comportamiento indefinido.`;
  }
  const cambio =
    despues === null
      ? ''
      : antes === despues
        ? ` El tipo efectivo sigue siendo ${codigo(EN_C[despues])}.`
        : ` El tipo efectivo pasa a ser ${codigo(EN_C[despues])}.`;
  if (operacion.clase === 'copiar') {
    const resto =
      sitio.clase === 'declarado'
        ? ` El objeto está declarado, así que sigue siendo ${codigo(EN_C[sitio.tipo])}.`
        : cambio;
    return `${hecho} copia los bytes, y eso siempre se puede.${resto}`;
  }
  if (operacion.clase === 'escribir') return `${hecho} está permitido: ${porQue(acceso, sitio)}.${cambio}`;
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
    explicacion: `${codigo(sentenciaDe(operacion, memoria.sitio))} sobre un objeto de tipo efectivo ${codigo(EN_C[efectivo])}: ${porQue(acceso, memoria.sitio)}.`,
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
          ? `${memoria.accesos.some(({ operacion }) => operacion.clase !== 'leer') ? 'Nadie le ha puesto tipo todavía, y escribir como carácter no se lo pone.' : 'Todavía no ha escrito nadie.'} Hasta entonces, cada acceso se juzga con su propio tipo.`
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
          : [
              {
                acceso,
                sitio: memoria.sitio,
                antes: memoria.efectivo,
                despues: despues.efectivo,
                rota: memoria.primeraRota,
              },
            ],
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
