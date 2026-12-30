/** La misma asignación de B con una lista de direcciones, recorriendo un árbol y con instrucciones. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { haCambiado } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Motor, PiezaViva, Transicion } from '#dominio/laboratorios/nucleo/motor.ts';
import { PROGRAMAS, SALTOS, arbolDe, calcular, listaDe, nodosDe, pasosDe } from './programas.ts';
import type { IdPrograma, Manera, Marco, Orden, Paso } from './programas.ts';

export interface Configuracion {
  readonly programa: IdPrograma;
  readonly manera: Manera;
  readonly x: number;
  readonly y: number;
}

/** Lo que hay en una casilla de la pila: un número, o la variable a la que hay que darle un valor. */
type Casilla = number | keyof Marco;

export interface Estado extends Configuracion {
  readonly hechos: number;
  readonly saltos: number;
  readonly marco: Marco;
  readonly pila: readonly Casilla[];
  /** Lo que hay en el registro, con instrucciones. */
  readonly registro: number | null;
}

export type Accion =
  | { readonly tipo: 'sigue' }
  | { readonly tipo: 'cambia-el-programa'; readonly programa: IdPrograma }
  | { readonly tipo: 'cambia-la-manera'; readonly manera: Manera }
  | { readonly tipo: 'cambia-una-variable'; readonly cual: 'x' | 'y'; readonly valor: number };

interface ConPiezas {
  readonly piezas: readonly IdPieza[];
}

export type Suceso =
  | ({ readonly tipo: 'hace'; readonly paso: Paso; readonly orden: Orden | null } & ConPiezas)
  | ({ readonly tipo: 'ejecuta'; readonly texto: string } & ConPiezas)
  | ({ readonly tipo: 'vuelve-a-empezar' } & ConPiezas)
  | { readonly tipo: 'ya-esta' };

const MAXIMO = 99;
const acotar = (valor: number): number =>
  Number.isFinite(valor) ? Math.min(MAXIMO, Math.max(-MAXIMO, Math.trunc(valor))) : 0;

function empezar({ programa, manera, x, y }: Configuracion): Estado {
  const marco = { a: 0, x: acotar(x), y: acotar(y) };
  return {
    programa,
    manera,
    x: marco.x,
    y: marco.y,
    hechos: 0,
    saltos: 0,
    marco,
    pila: [],
    registro: null,
  };
}

export const elQueToca = ({ programa, manera, hechos }: Estado): Paso | null =>
  pasosDe(programa, manera)[hechos] ?? null;

/** La orden de la lista que hace un paso. Entrar en un nodo todavía no hace ninguna. */
function ordenDe(programa: IdPrograma, paso: Paso): Orden | null {
  if (paso.tipo === 'trozo') return listaDe(programa)[paso.orden] ?? null;
  return paso.tipo === 'sale' ? (listaDe(programa)[paso.rama.orden] ?? null) : null;
}

const comoNumero = (casilla: Casilla | undefined, marco: Marco): number =>
  typeof casilla === 'number' ? casilla : casilla === undefined ? 0 : marco[casilla];

function aplicar(estado: Estado, orden: Orden): Estado {
  const { pila, marco } = estado;
  switch (orden.trozo) {
    case 'dirección':
      return { ...estado, pila: [...pila, orden.dato] };
    case 'valor':
      return { ...estado, pila: [...pila, marco[orden.dato]] };
    case 'número':
      return { ...estado, pila: [...pila, orden.dato] };
    case 'más':
    case 'menos':
    case 'por': {
      const [a, b] = [comoNumero(pila.at(-2), marco), comoNumero(pila.at(-1), marco)];
      const da = orden.trozo === 'más' ? a + b : orden.trozo === 'menos' ? a - b : a * b;
      return { ...estado, pila: [...pila.slice(0, -2), da] };
    }
    case 'guarda':
      return {
        ...estado,
        pila: pila.slice(0, -2),
        marco: { ...marco, a: comoNumero(pila.at(-1), marco) },
      };
  }
}

const QUE_HACE: Readonly<Record<Orden['trozo'], string>> = {
  dirección: 'Deja en la pila la dirección de la variable.',
  valor: 'Deja en la pila lo que vale la variable.',
  número: 'Deja en la pila el número que hay detrás en la lista.',
  más: 'Suma los dos de arriba y deja el resultado en su lugar.',
  menos: 'Resta los dos de arriba y deja el resultado en su lugar.',
  por: 'Multiplica los dos de arriba y deja el resultado en su lugar.',
  guarda: 'Guarda el de arriba en la dirección que hay debajo, y quita los dos.',
};

/** Los trozos de código, en el orden en que se dibujan, con el nombre que llevan como piezas. */
export const TROZOS: Readonly<Record<Orden['trozo'], string>> = {
  dirección: 'direccion',
  valor: 'valor',
  número: 'numero',
  más: 'mas',
  menos: 'menos',
  por: 'por',
  guarda: 'guarda',
};
export const idDelTrozo = ({ trozo }: Orden): IdPieza => `trozos/${TROZOS[trozo]}`;

const comoTexto = ({ trozo, dato }: Orden): string => (dato === null ? trozo : `${trozo} ${dato}`);

const SUELTA = { padre: null, partes: [], relaciones: [] };

const LO_QUE_HAY: Readonly<Record<Manera, { readonly nombre: string; readonly explicacion: string }>> = {
  lista: {
    nombre: 'La lista de direcciones',
    explicacion:
      'Lo que escribió el compilador. Cada línea es la dirección de un trozo de código, y los trozos son los mismos para todos los programas.',
  },
  arbol: {
    nombre: 'El árbol',
    explicacion:
      'La expresión sin aplanar. Para hacer lo de un nodo hay que entrar antes en los que cuelgan de él.',
  },
  instrucciones: {
    nombre: 'Las instrucciones',
    explicacion: 'Van una detrás de otra y la máquina pasa sola a la siguiente.',
  },
};

function examinarNodo({ programa, hechos }: Estado, camino: string): PiezaViva | null {
  const nodo = nodosDe(arbolDe(programa)).find((uno) => uno.camino === camino);
  const orden = nodo === undefined ? undefined : listaDe(programa)[nodo.orden];
  if (nodo === undefined || orden === undefined) return null;
  const dados = pasosDe(programa, 'arbol').slice(0, hechos);
  const pasa = (tipo: 'entra' | 'sale'): boolean =>
    dados.some((paso) => paso.tipo === tipo && paso.rama.camino === camino);
  const comoEsta = pasa('sale')
    ? `el ${nodo.orden + 1}.º en acabar`
    : pasa('entra')
      ? 'a medias'
      : 'sin entrar';
  return {
    ...SUELTA,
    id: `programa/${camino}`,
    padre: 'programa',
    nombre: 'Un nodo del árbol',
    valor: `\`${nodo.texto}\`, ${comoEsta}`,
    explicacion: `${QUE_HACE[orden.trozo]} En la lista es la orden ${nodo.orden + 1}.`,
    relaciones: nodo.hijos.map((hijo) => ({
      tipo: 'necesita',
      hacia: `programa/${hijo.camino}`,
      explicacion: 'Hay que entrar en él y acabarlo antes.',
    })),
  };
}

/** Los trozos ya hechos, y cada uno de ellos. Solo están si se ejecuta con una lista. */
function examinarTrozos({ programa, hechos }: Estado, id: string): PiezaViva | null {
  if (id === 'trozos')
    return {
      ...SUELTA,
      id,
      nombre: 'Los trozos de código',
      valor: `${Object.keys(TROZOS).length}, ya hechos`,
      explicacion:
        'Se escriben una vez y valen para todos los programas. Cada uno acaba con un salto a la dirección que haya detrás en la lista.',
      partes: Object.values(TROZOS).map((cual) => `trozos/${cual}`),
    };
  const orden = listaDe(programa).find((una) => idDelTrozo(una) === id);
  const [trozo] = Object.entries(TROZOS).find(([, cual]) => id === `trozos/${cual}`) ?? [];
  if (trozo === undefined) return null;
  const veces = listaDe(programa).filter((una, lugar) => lugar < hechos && idDelTrozo(una) === id).length;
  return {
    ...SUELTA,
    id,
    padre: 'trozos',
    nombre: 'Un trozo de código',
    valor: veces === 0 ? 'sin usar' : `usado ${veces} ${veces === 1 ? 'vez' : 'veces'}`,
    explicacion:
      orden === undefined
        ? 'A este programa no le hace falta.'
        : `${QUE_HACE[orden.trozo]} Y salta al siguiente.`,
  };
}

function examinar(estado: Estado, id: string): PiezaViva | null {
  const { programa, manera, hechos, saltos, marco, pila, registro } = estado;
  const pasos = pasosDe(programa, manera);
  if (manera === 'lista' && id.startsWith('trozos')) return examinarTrozos(estado, id);
  if (manera === 'arbol' && id.startsWith('programa/'))
    return examinarNodo(estado, id.slice('programa/'.length));
  const cual = /^programa\/(0|[1-9]\d*)$/u.exec(id)?.[1];
  if (cual !== undefined) {
    const lugar = Number(cual);
    const orden = manera === 'lista' ? listaDe(programa)[lugar] : undefined;
    const instruccion = manera === 'lista' ? undefined : PROGRAMAS[programa].instrucciones[lugar];
    const texto = orden === undefined ? instruccion?.texto : comoTexto(orden);
    if (texto === undefined) return null;
    return {
      ...SUELTA,
      id: `programa/${lugar}`,
      padre: 'programa',
      nombre: orden === undefined ? 'Una instrucción' : 'Una orden de la lista',
      valor: `\`${texto}\`, ${lugar < hechos ? 'hecha' : lugar === hechos ? 'la que toca' : 'sin hacer'}`,
      explicacion: orden === undefined ? 'La ejecuta el procesador directamente.' : QUE_HACE[orden.trozo],
      relaciones:
        orden === undefined
          ? []
          : [{ tipo: 'apunta', hacia: idDelTrozo(orden), explicacion: 'Es la dirección de ese trozo.' }],
    };
  }
  switch (id) {
    case 'programa':
      return {
        ...SUELTA,
        id,
        ...LO_QUE_HAY[manera],
        valor: `\`${PROGRAMAS[programa].texto}\`, ${hechos} de ${pasos.length} pasos`,
        partes:
          manera === 'arbol'
            ? nodosDe(arbolDe(programa)).map(({ camino }) => `programa/${camino}` as const)
            : pasos.map((_, lugar) => `programa/${lugar}` as const),
        relaciones: [
          {
            tipo: 'controla',
            hacia: manera === 'instrucciones' ? 'registro' : 'pila',
            explicacion: 'Dice qué se hace con lo que hay.',
          },
        ],
      };
    case 'pila':
      return manera === 'instrucciones'
        ? null
        : {
            ...SUELTA,
            id,
            nombre: 'La pila',
            valor:
              pila.length === 0
                ? 'vacía'
                : pila.map((una) => (typeof una === 'number' ? una : `dirección de ${una}`)).join(', '),
            explicacion: 'Las cuentas a medias. El último es el de arriba.',
          };
    case 'registro':
      return manera !== 'instrucciones'
        ? null
        : {
            ...SUELTA,
            id,
            nombre: 'El registro',
            valor: registro === null ? 'sin usar' : `\`r0\` vale ${registro}`,
            explicacion:
              'Todo se hace aquí, y a la memoria se va para traer las variables y para guardar `a`.',
          };
    case 'marco':
      return {
        ...SUELTA,
        id,
        nombre: 'Las variables',
        valor: `\`a\` vale ${marco.a}, \`x\` vale ${marco.x}, \`y\` vale ${marco.y}`,
        explicacion: 'Solo cambia `a`, y al final.',
      };
    case 'saltos':
      return {
        ...SUELTA,
        id,
        nombre: 'Los saltos',
        valor: String(saltos),
        explicacion: {
          lista: 'Uno por orden. Cada trozo acaba saltando al siguiente de la lista.',
          arbol:
            'Tres por nodo. Se entra con una llamada, se salta según la clase de nodo y se vuelve al acabar.',
          instrucciones: 'Ninguno. No hay que decidir qué toca.',
        }[manera],
      };
    default:
      return null;
  }
}

const raices = ({ manera }: Estado): readonly IdPieza[] => [
  'programa',
  ...(manera === 'lista' ? ['trozos'] : []),
  manera === 'instrucciones' ? 'registro' : 'pila',
  'marco',
  'saltos',
];

const todas = (estado: Estado): readonly IdPieza[] =>
  raices(estado).flatMap((id) => [id, ...(examinar(estado, id)?.partes ?? [])]);

const cambiadas = (antes: Estado, ahora: Estado): readonly IdPieza[] =>
  todas(ahora).filter((id) => haCambiado(examinar(antes, id), examinar(ahora, id)));

function seguir(estado: Estado): Transicion<Estado, Suceso> {
  const paso = elQueToca(estado);
  if (paso === null) return { estado, sucesos: [{ tipo: 'ya-esta' }] };
  const { programa, marco } = estado;
  const base = { ...estado, hechos: estado.hechos + 1, saltos: estado.saltos + SALTOS[paso.tipo] };
  if (paso.tipo === 'instruccion') {
    const instruccion = PROGRAMAS[programa].instrucciones[paso.cual];
    if (instruccion === undefined) return { estado, sucesos: [{ tipo: 'ya-esta' }] };
    const registro = instruccion.efecto(estado.registro ?? 0, marco);
    const siguiente = {
      ...base,
      registro,
      marco: instruccion.guarda ? { ...marco, a: registro } : marco,
    };
    return {
      estado: siguiente,
      sucesos: [{ tipo: 'ejecuta', texto: instruccion.texto, piezas: cambiadas(estado, siguiente) }],
    };
  }
  const orden = ordenDe(programa, paso);
  const siguiente = orden === null ? base : aplicar(base, orden);
  return {
    estado: siguiente,
    sucesos: [{ tipo: 'hace', paso, orden, piezas: cambiadas(estado, siguiente) }],
  };
}

function volverAEmpezar(estado: Estado, nueva: Partial<Configuracion>): Transicion<Estado, Suceso> {
  const siguiente = empezar({ ...estado, ...nueva });
  return {
    estado: siguiente,
    sucesos: [{ tipo: 'vuelve-a-empezar', piezas: cambiadas(estado, siguiente) }],
  };
}

const MANERAS: Readonly<Record<Manera, string>> = {
  lista: 'una lista de direcciones',
  arbol: 'un árbol',
  instrucciones: 'instrucciones',
};

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-threaded-code-de-b',
  iniciar: empezar,
  reducir: (estado, accion) => {
    switch (accion.tipo) {
      case 'sigue':
        return seguir(estado);
      case 'cambia-el-programa':
        return volverAEmpezar(estado, { programa: accion.programa });
      case 'cambia-la-manera':
        return volverAEmpezar(estado, { manera: accion.manera });
      case 'cambia-una-variable':
        return volverAEmpezar(estado, { [accion.cual]: accion.valor });
    }
  },
  siguiente: (estado) => (elQueToca(estado) === null ? null : { tipo: 'sigue' }),
  describir: (accion, estado) => {
    switch (accion.tipo) {
      case 'cambia-el-programa':
        return `Pasa a \`${PROGRAMAS[accion.programa].texto}\``;
      case 'cambia-la-manera':
        return `Lo ejecuta con ${MANERAS[accion.manera]}`;
      case 'cambia-una-variable':
        return `Empieza con \`${accion.cual}\` igual a ${acotar(accion.valor)}`;
      case 'sigue': {
        const paso = elQueToca(estado);
        if (paso === null) return 'No queda nada que hacer';
        if (paso.tipo === 'entra') return `Entra en el nodo \`${paso.rama.texto}\``;
        if (paso.tipo === 'sale') return `Acaba el nodo \`${paso.rama.texto}\``;
        if (paso.tipo === 'instruccion')
          return `Ejecuta \`${PROGRAMAS[estado.programa].instrucciones[paso.cual]?.texto ?? ''}\``;
        const orden = ordenDe(estado.programa, paso);
        return `Salta al trozo \`${orden === null ? '' : comoTexto(orden)}\``;
      }
    }
  },
  narrar: (suceso) => {
    switch (suceso.tipo) {
      case 'hace': {
        const { paso, orden, piezas } = suceso;
        if (paso.tipo === 'entra')
          return {
            texto: `Llama para entrar en el nodo \`${paso.rama.texto}\` y mira de qué clase es.${paso.rama.hijos.length > 0 ? ' Antes de hacer lo suyo hay que bajar.' : ''}`,
            piezas,
          };
        const que = orden === null ? '' : QUE_HACE[orden.trozo];
        return paso.tipo === 'sale'
          ? { texto: `Hace lo del nodo \`${paso.rama.texto}\` y vuelve arriba. ${que}`, piezas }
          : { texto: `Salta a \`${orden === null ? '' : comoTexto(orden)}\`. ${que}`, piezas };
      }
      case 'ejecuta':
        return { texto: `Ejecuta \`${suceso.texto}\` y sigue por la de detrás.`, piezas: suceso.piezas };
      case 'vuelve-a-empezar':
        return { texto: 'Se empieza la cuenta otra vez.', piezas: suceso.piezas };
      case 'ya-esta':
        return { texto: 'La asignación ya está hecha.' };
    }
  },
  piezas: raices,
  examinar,
  invariantes: [
    {
      nombre: 'al acabar no queda nada en la pila y `a` tiene lo que da la cuenta',
      seCumple: (estado) =>
        elQueToca(estado) !== null ||
        (estado.pila.length === 0 &&
          estado.marco.a === calcular(PROGRAMAS[estado.programa].valor, estado.marco)),
    },
    {
      nombre: 'para operar hay dos valores en la pila',
      seCumple: (estado) => {
        const paso = elQueToca(estado);
        const orden = paso === null ? null : ordenDe(estado.programa, paso);
        return orden?.dato !== null || estado.pila.length >= 2;
      },
    },
  ],
};
