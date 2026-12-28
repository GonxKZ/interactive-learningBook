/**
 * Ana quiere una entrada y no sabe si la han oído. Cada vez que insiste sale otro paquete igual, y los paquetes llegan en
 * cualquier orden, tarde o nunca. Sigue las reglas de `tienda.py` y `tarde.py`, del capítulo.
 */

/** El que lleva la compra en todos sus intentos. */
export const IDENTIFICADOR = '7f3a';
export const INTENTOS = { minimo: 1, maximo: 3 } as const;

/** Una petición, o la respuesta a ella. Van numeradas por el intento. */
export interface Paquete {
  readonly clase: 'peticion' | 'respuesta';
  readonly intento: number;
}
export interface Entrada {
  readonly butaca: number;
  readonly estado: 'vendida' | 'devuelta';
}

export type Accion =
  /** La primera vez o las siguientes: el paquete es el mismo. */
  | { readonly tipo: 'pide' }
  | { readonly tipo: 'llega'; readonly paquete: Paquete }
  | { readonly tipo: 'se-pierde'; readonly paquete: Paquete }
  | { readonly tipo: 'devuelve' }
  | { readonly tipo: 'olvida' };

interface Reglas {
  /** Si la petición lleva un identificador y la tienda lo mira. */
  readonly conIdentificador: boolean;
  readonly intentos: number;
  readonly sePierden: boolean;
  /** Si Ana, cuando ya tiene la entrada, la devuelve. */
  readonly seArrepiente: boolean;
  /** Si la tienda, después de una devolución, tira lo que tenía apuntado. */
  readonly olvida: boolean;
}
export interface Configuracion extends Reglas {
  /** Lo que ocurre si nadie elige otra cosa. */
  readonly guion: readonly Accion[];
}

export interface EnCamino {
  readonly paquete: Paquete;
  /** Lo que contesta la tienda. `null` en una petición. */
  readonly dice: Entrada | null;
}

export interface Estado extends Reglas {
  readonly guion: readonly Accion[];
  readonly pedidas: number;
  /** Por orden de intento, que es como se ven. En qué orden salieron no cambia nada. */
  readonly enCamino: readonly EnCamino[];
  /** Las que ha vendido la tienda, en el orden en que las vendió. */
  readonly entradas: readonly Entrada[];
  /** La butaca que hay apuntada al lado del identificador. */
  readonly apuntada: number | null;
  /** La butaca que había apuntada cuando se tiró, si se ha tirado. */
  readonly olvidada: number | null;
  /** Lo que sabe Ana de sus entradas, por lo que le han contestado. */
  readonly sabe: readonly Entrada[];
}

export type Suceso =
  | { readonly tipo: 'sale'; readonly intento: number; readonly conIdentificador: boolean }
  | { readonly tipo: 'vende'; readonly intento: number; readonly butaca: number; readonly apunta: boolean }
  | { readonly tipo: 'repetida'; readonly intento: number; readonly entrada: Entrada }
  | {
      readonly tipo: 'contestan';
      readonly intento: number;
      readonly entrada: Entrada;
      /** Si ya sabía de esa butaca. */
      readonly yaLoSabia: boolean;
      /** Si le hablan de una segunda butaca, que no ha pedido. */
      readonly deMas: boolean;
    }
  | { readonly tipo: 'se-pierde'; readonly paquete: Paquete }
  | { readonly tipo: 'devuelve'; readonly butaca: number }
  | { readonly tipo: 'olvida' }
  | { readonly tipo: 'no-procede' };

export const iniciar = ({ guion, ...reglas }: Configuracion): Estado => ({
  ...reglas,
  guion,
  pedidas: 0,
  enCamino: [],
  entradas: [],
  apuntada: null,
  olvidada: null,
  sabe: [],
});

export const esElMismo = (uno: Paquete, otro: Paquete): boolean =>
  uno.clase === otro.clase && uno.intento === otro.intento;

/** La que tiene y no ha devuelto. */
export const laDeAna = ({ sabe }: Estado): Entrada | undefined =>
  sabe.find(({ estado }) => estado === 'vendida');
/** Las que la tienda le ha vendido y siguen siendo suyas, lo sepa ella o no. */
export const aSuNombre = ({ entradas }: Estado): number =>
  entradas.filter(({ estado }) => estado === 'vendida').length;

/**
 * Todo lo que puede ocurrir ahora. Ana insiste mientras no le contesten y devuelve la entrada una sola vez. La tienda
 * limpia la libreta una vez como mucho.
 */
export function alternativas(estado: Estado): readonly Accion[] {
  const { pedidas, intentos, sabe, enCamino, sePierden, seArrepiente, apuntada, entradas } = estado;
  const haDevuelto = entradas.some((una) => una.estado === 'devuelta');
  return [
    ...enCamino.map(({ paquete }): Accion => ({ tipo: 'llega', paquete })),
    ...(pedidas < intentos && sabe.length === 0 ? [{ tipo: 'pide' } as const] : []),
    ...(seArrepiente && !haDevuelto && laDeAna(estado) !== undefined ? [{ tipo: 'devuelve' } as const] : []),
    ...(estado.olvida && estado.olvidada === null && haDevuelto && apuntada !== null
      ? [{ tipo: 'olvida' } as const]
      : []),
    ...(sePierden ? enCamino.map(({ paquete }): Accion => ({ tipo: 'se-pierde', paquete })) : []),
  ];
}

const esLaMisma = (una: Accion, otra: Accion): boolean =>
  una.tipo === otra.tipo &&
  (!('paquete' in una) || !('paquete' in otra) || esElMismo(una.paquete, otra.paquete));

/** Lo que diga el guion. Cuando se acaba, van llegando los paquetes y luego ocurre lo demás. */
export function siguiente(estado: Estado): Accion | null {
  const posibles = alternativas(estado);
  const [prevista] = estado.guion;
  return posibles.find((una) => prevista !== undefined && esLaMisma(una, prevista)) ?? posibles[0] ?? null;
}

const quitar = (estado: Estado, paquete: Paquete): Estado => ({
  ...estado,
  enCamino: estado.enCamino.filter((uno) => !esElMismo(uno.paquete, paquete)),
});
const poner = (estado: Estado, nuevo: EnCamino): Estado => ({
  ...estado,
  enCamino: [...estado.enCamino, nuevo].toSorted((uno, otro) => uno.paquete.intento - otro.paquete.intento),
});
const contestar = (estado: Estado, intento: number, dice: Entrada): Estado =>
  poner(estado, { paquete: { clase: 'respuesta', intento }, dice });
const cambiar = (entradas: readonly Entrada[], nueva: Entrada): readonly Entrada[] =>
  entradas.some(({ butaca }) => butaca === nueva.butaca)
    ? entradas.map((una) => (una.butaca === nueva.butaca ? nueva : una))
    : [...entradas, nueva];

interface Paso {
  readonly estado: Estado;
  readonly sucesos: readonly Suceso[];
}

/** La tienda mira si ese identificador ya está. Si no hay ninguno, no tiene con qué comparar y vende. */
function atender(estado: Estado, intento: number): Paso {
  const { conIdentificador, apuntada, entradas } = estado;
  const suya = entradas.find(({ butaca }) => butaca === apuntada);
  if (conIdentificador && suya !== undefined)
    return {
      estado: contestar(estado, intento, suya),
      sucesos: [{ tipo: 'repetida', intento, entrada: suya }],
    };
  const nueva: Entrada = { butaca: entradas.length + 1, estado: 'vendida' };
  return {
    estado: contestar(
      {
        ...estado,
        entradas: [...entradas, nueva],
        apuntada: conIdentificador ? nueva.butaca : null,
      },
      intento,
      nueva,
    ),
    sucesos: [{ tipo: 'vende', intento, butaca: nueva.butaca, apunta: conIdentificador }],
  };
}

function llegar(estado: Estado, paquete: Paquete): Paso {
  const este = estado.enCamino.find((uno) => esElMismo(uno.paquete, paquete));
  if (este === undefined) return { estado, sucesos: [{ tipo: 'no-procede' }] };
  const sinEl = quitar(estado, paquete);
  if (este.dice === null) return atender(sinEl, paquete.intento);
  const entrada = este.dice;
  const antes = estado.sabe.find(({ butaca }) => butaca === entrada.butaca);
  // Lo que ella ha devuelto está devuelto, aunque le llegue tarde un «vendida» de antes.
  const quedaClaro = antes?.estado === 'devuelta' ? antes : entrada;
  return {
    estado: { ...sinEl, sabe: cambiar(estado.sabe, quedaClaro) },
    sucesos: [
      {
        tipo: 'contestan',
        intento: paquete.intento,
        entrada,
        yaLoSabia: antes !== undefined,
        deMas: antes === undefined && estado.sabe.length > 0,
      },
    ],
  };
}

function aplicar(estado: Estado, accion: Accion): Paso {
  switch (accion.tipo) {
    case 'pide': {
      const intento = estado.pedidas + 1;
      return {
        estado: poner(
          { ...estado, pedidas: intento },
          { paquete: { clase: 'peticion', intento }, dice: null },
        ),
        sucesos: [{ tipo: 'sale', intento, conIdentificador: estado.conIdentificador }],
      };
    }
    case 'llega':
      return llegar(estado, accion.paquete);
    case 'se-pierde':
      return {
        estado: quitar(estado, accion.paquete),
        sucesos: [{ tipo: 'se-pierde', paquete: accion.paquete }],
      };
    case 'devuelve': {
      const suya = laDeAna(estado);
      if (suya === undefined) return { estado, sucesos: [{ tipo: 'no-procede' }] };
      const devuelta: Entrada = { ...suya, estado: 'devuelta' };
      return {
        estado: {
          ...estado,
          entradas: cambiar(estado.entradas, devuelta),
          sabe: cambiar(estado.sabe, devuelta),
        },
        sucesos: [{ tipo: 'devuelve', butaca: suya.butaca }],
      };
    }
    case 'olvida':
      return {
        estado: { ...estado, apuntada: null, olvidada: estado.apuntada },
        sucesos: [{ tipo: 'olvida' }],
      };
  }
}

/** Acepta cualquier acción en cualquier momento. La que ahora no puede ocurrir deja todo como estaba. */
export function reducir(estado: Estado, accion: Accion): Paso {
  if (!alternativas(estado).some((una) => esLaMisma(una, accion)))
    return { estado, sucesos: [{ tipo: 'no-procede' }] };
  const [prevista, ...resto] = estado.guion;
  const guion = prevista !== undefined && esLaMisma(prevista, accion) ? resto : estado.guion;
  return aplicar({ ...estado, guion }, accion);
}
