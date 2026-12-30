/** Las piezas de los árboles y del array: sus nodos, los campos de cada nodo y cada clave. */
import type { Cifra } from '#dominio/anatomia/anatomia.ts';
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { numeroEscrito } from '#dominio/texto/numeros.ts';
import { rango } from '../comun/numeros.ts';
import { cifrasDeAcceso, ultimosTocados } from '../comun/piezas.ts';
import type { Tramo } from '../comun/piezas.ts';
import type { Anatomia } from '../comun/taller.ts';
import { cuantas, decimal, hex } from '../comun/texto.ts';
import type { Paso, Resultado } from './hechos.ts';
import {
  BYTES_DEL_COLOR,
  BYTES_DE_LA_CUENTA,
  CAMPO,
  CLAVE,
  NADA,
  NEGRO,
  NODO,
  PUNTERO,
  bytesPorNodo,
  claveDelNodo,
  clavesPorNodo,
  hijoDelNodo,
  minimoPorNodo,
  mirar,
  nodoB,
  nodoRojinegro,
} from './modelo.ts';
import type { EstadoDelArbol, Forma, NodoB, NodoRojinegro, Operacion } from './modelo.ts';
import { piezaDeClave, piezaDeNodo } from './relato.ts';
import type { Estado } from './tipos.ts';

/** Con más nodos que estos, solo se enseñan la raíz y los últimos que ha tocado la operación, hasta tantos. */
export const NODOS_A_LA_VISTA = 40;
/** Con más casillas que estas, solo se enseñan las últimas que ha tocado la operación, hasta tantas. */
export const CASILLAS_A_LA_VISTA = 64;

type Nodo = { readonly piso: number } & (
  ({ readonly de: 'rojinegro' } & NodoRojinegro) | ({ readonly de: 'b' } & NodoB)
);

/** Dónde está cada cosa. Se calcula una vez por estado de la memoria. */
interface Plano {
  /** Los nodos, de arriba abajo y de izquierda a derecha. */
  readonly nodos: ReadonlyMap<number, Nodo>;
  /** Pisos que tiene el árbol. */
  readonly pisos: number;
  /** En un árbol, el nodo y el orden de cada clave. En el array, su casilla. */
  readonly claves: ReadonlyMap<number, IdPieza>;
}

const PLANOS = new WeakMap<EstadoDelArbol, Plano>();

const hijosDe = (nodo: Nodo): readonly number[] =>
  nodo.de === 'b' ? nodo.hijos : [nodo.izquierda, nodo.derecha].filter((hijo) => hijo !== NADA);

function levantarPlano({ forma, memoria, cabecera: { raiz, n } }: EstadoDelArbol): Plano {
  const claves = new Map<number, IdPieza>();
  const nodos = new Map<number, Nodo>();
  if (raiz === NADA) return { nodos, pisos: 0, claves };
  if (forma.estrategia === 'ordenado') {
    for (const orden of rango(0, n)) claves.set(mirar(memoria, raiz + orden * CLAVE), `casillas/${orden}`);
    return { nodos, pisos: 0, claves };
  }
  let piso = 0;
  for (let deEste: readonly number[] = [raiz]; deEste.length > 0; piso += 1) {
    const debajo: number[] = [];
    for (const direccion of deEste) {
      const nodo: Nodo =
        forma.estrategia === 'b'
          ? { de: 'b', piso, ...nodoB(forma, memoria, direccion) }
          : { de: 'rojinegro', piso, ...nodoRojinegro(memoria, direccion) };
      nodos.set(direccion, nodo);
      const suyas = nodo.de === 'b' ? nodo.claves : [nodo.clave];
      suyas.forEach((clave, orden) => {
        const donde = nodo.de === 'b' ? `clave-${orden}` : 'clave';
        // Mientras se quita una clave de dentro, la que ocupa su sitio está también en su hoja.
        if (!claves.has(clave)) claves.set(clave, `${piezaDeNodo(direccion)}/${donde}`);
      });
      debajo.push(...hijosDe(nodo));
    }
    deEste = debajo;
  }
  return { nodos, pisos: piso, claves };
}

export function planoDe(datos: EstadoDelArbol): Plano {
  const guardado = PLANOS.get(datos);
  if (guardado !== undefined) return guardado;
  const plano = levantarPlano(datos);
  PLANOS.set(datos, plano);
  return plano;
}

const bytesDeNodo = (forma: Forma): number => (forma.estrategia === 'b' ? bytesPorNodo(forma) : NODO);

const VISTAS = new WeakMap<Estado, ReadonlySet<number>>();

/** Los nodos que se enseñan. */
function nodosVisibles(estado: Estado): ReadonlySet<number> {
  const guardados = VISTAS.get(estado);
  if (guardados !== undefined) return guardados;
  const { datos, medida } = estado;
  const { nodos } = planoDe(datos);
  const bytes = bytesDeNodo(datos.forma);
  /** El nodo en el que cae una dirección, o `null` si es de uno que ya no está. */
  const nodoDe = (direccion: number): number | null => {
    for (let nodo = direccion - (direccion % 8); nodo > direccion - bytes; nodo -= 8)
      if (nodos.has(nodo)) return nodo;
    return null;
  };
  const tocados = ultimosTocados(medida.traza, NODOS_A_LA_VISTA, nodoDe);
  const visibles = new Set(
    [...nodos.keys()].filter(
      (nodo) => nodos.size <= NODOS_A_LA_VISTA || nodo === datos.cabecera.raiz || tocados.has(nodo),
    ),
  );
  VISTAS.set(estado, visibles);
  return visibles;
}

const tramoDeCasilla = ({ cabecera: { raiz } }: EstadoDelArbol, orden: number): Tramo => ({
  desde: raiz + orden * CLAVE,
  bytes: CLAVE,
});

/** Las casillas del array que se enseñan, con las que quedan libres al final. */
function casillasVisibles({ datos, medida }: Estado): readonly number[] {
  const { forma, cabecera } = datos;
  if (forma.estrategia !== 'ordenado' || cabecera.raiz === NADA) return [];
  const todas = rango(0, cabecera.capacidad);
  if (cabecera.capacidad <= CASILLAS_A_LA_VISTA) return todas;
  const casillaDe = (direccion: number): number | null => {
    const orden = (direccion - cabecera.raiz) / CLAVE;
    return orden >= 0 && orden < cabecera.capacidad ? orden : null;
  };
  const tocadas = ultimosTocados(medida.traza, CASILLAS_A_LA_VISTA, casillaDe);
  return todas.filter((orden) => tocadas.has(orden));
}

// ---------------------------------------------------------------------------------------------------
// Los campos de un nodo

interface Campo {
  readonly id: string;
  readonly tramo: Tramo;
  readonly nombre: string;
  readonly ingles: string;
  readonly valor: string;
  readonly explicacion: string;
  readonly partes?: readonly IdPieza[];
  readonly apunta?: number;
}

const aDonde = (puntero: number): string => (puntero === NADA ? 'A ninguna parte' : hex(puntero));

function camposDelRojinegro({
  nodo,
  color,
  padre,
  izquierda,
  derecha,
  clave,
  piso,
}: Nodo & { readonly de: 'rojinegro' }): readonly Campo[] {
  const puntero = (
    id: 'padre' | 'izquierda' | 'derecha',
    a: number,
    resto: Pick<Campo, 'nombre' | 'ingles' | 'explicacion'>,
  ): Campo => ({
    id,
    tramo: { desde: nodo + CAMPO[id], bytes: PUNTERO },
    valor: aDonde(a),
    ...(a === NADA ? {} : { apunta: a }),
    ...resto,
  });
  return [
    {
      id: 'color',
      tramo: { desde: nodo + CAMPO.color, bytes: BYTES_DEL_COLOR },
      nombre: `El color del nodo de la ${numeroEscrito(clave)}`,
      ingles: 'color',
      valor: color === NEGRO ? 'Negro' : 'Rojo',
      explicacion:
        'Bastaría un bit. Ocupa cuatro bytes porque es un `enum` de C++, y detrás van otros cuatro de relleno: los punteros tienen que empezar en múltiplo de ocho.',
    },
    puntero('padre', padre, {
      nombre: `Puntero al padre, en el nodo de la ${numeroEscrito(clave)}`,
      ingles: 'parent',
      explicacion:
        piso === 0
          ? 'Es la raíz y no tiene padre.'
          : 'Buscar no lo usa. Hace falta para arreglar el árbol hacia arriba y para pasar a la clave siguiente.',
    }),
    puntero('izquierda', izquierda, {
      nombre: `Puntero a la hija izquierda, en el nodo de la ${numeroEscrito(clave)}`,
      ingles: 'left',
      explicacion: `Por aquí se llega a todas las menores que la ${numeroEscrito(clave)} que cuelgan de este nodo.`,
    }),
    puntero('derecha', derecha, {
      nombre: `Puntero a la hija derecha, en el nodo de la ${numeroEscrito(clave)}`,
      ingles: 'right',
      explicacion: `Por aquí se llega a todas las mayores que la ${numeroEscrito(clave)} que cuelgan de este nodo.`,
    }),
    {
      id: 'clave',
      tramo: { desde: nodo + CAMPO.clave, bytes: CLAVE },
      nombre: `Los bytes de la clave ${numeroEscrito(clave)}`,
      ingles: 'key',
      valor: numeroEscrito(clave),
      explicacion:
        'Ocho de los cuarenta bytes. De los demás, cuatro son relleno, y el resto sirve para encontrarla y para equilibrar el árbol.',
      partes: [piezaDeClave(clave)],
    },
  ];
}

function camposDelB(
  datos: EstadoDelArbol,
  { nodo, claves, hijos, hoja }: Nodo & { readonly de: 'b' },
): readonly Campo[] {
  const { forma } = datos;
  const { claves: donde } = planoDe(datos);
  const caben = clavesPorNodo(forma);
  return [
    {
      id: 'cuenta',
      tramo: { desde: nodo, bytes: 2 * BYTES_DE_LA_CUENTA },
      nombre: `Cuántas claves tiene el nodo de ${hex(nodo)}`,
      ingles: 'count',
      valor: `${claves.length} de ${caben}`,
      explicacion: `Con ella va una marca que dice si el nodo es una hoja. ${hoja ? 'Este lo es' : 'Este no lo es'}.`,
    },
    ...claves.map((clave, orden): Campo => ({
      id: `clave-${orden}`,
      tramo: { desde: claveDelNodo(nodo, orden), bytes: CLAVE },
      nombre: `Clave ${orden} del nodo de ${hex(nodo)}`,
      ingles: 'key',
      valor: numeroEscrito(clave),
      explicacion: hoja
        ? 'Es una hoja: entre esta clave y la siguiente no hay ninguna más en el árbol.'
        : 'Separa dos hijos: en uno están las menores y en el otro, las mayores.',
      partes: donde.get(clave) === `${piezaDeNodo(nodo)}/clave-${orden}` ? [piezaDeClave(clave)] : [],
    })),
    ...hijos.map((hijo, orden): Campo => ({
      id: `hijo-${orden}`,
      tramo: { desde: hijoDelNodo(forma, nodo, orden), bytes: PUNTERO },
      nombre: `Puntero al hijo ${orden} del nodo de ${hex(nodo)}`,
      ingles: 'child',
      valor: hex(hijo),
      explicacion: entreQue(claves, orden),
      apunta: hijo,
    })),
  ];
}

/** Qué claves hay en un hijo, según las que lo separan de sus hermanos. */
function entreQue(claves: readonly number[], orden: number): string {
  const antes = claves[orden - 1];
  const despues = claves[orden];
  if (antes === undefined)
    return despues === undefined
      ? 'El nodo no tiene claves todavía: aquí está todo el árbol.'
      : `Lleva a las menores que la ${numeroEscrito(despues)} que cuelgan de este nodo.`;
  return despues === undefined
    ? `Lleva a las mayores que la ${numeroEscrito(antes)} que cuelgan de este nodo.`
    : `Lleva a las que están entre la ${numeroEscrito(antes)} y la ${numeroEscrito(despues)}.`;
}

/** Los de cada nodo se calculan una vez: al examinarlo se pregunta por todos, uno a uno. */
const CAMPOS = new WeakMap<Nodo, readonly Campo[]>();

function camposDe(datos: EstadoDelArbol, nodo: Nodo): readonly Campo[] {
  const guardados = CAMPOS.get(nodo);
  if (guardados !== undefined) return guardados;
  const campos = nodo.de === 'b' ? camposDelB(datos, nodo) : camposDelRojinegro(nodo);
  CAMPOS.set(nodo, campos);
  return campos;
}

function examinarCampo(estado: Estado, nodo: Nodo, id: string): PiezaViva | null {
  const campo = camposDe(estado.datos, nodo).find((uno) => uno.id === id);
  if (campo === undefined) return null;
  const { nombre, ingles, valor, explicacion, tramo, partes = [], apunta } = campo;
  const padre = piezaDeNodo(nodo.nodo);
  return {
    id: `${padre}/${id}`,
    padre,
    nombre,
    ingles,
    valor,
    explicacion,
    cifras: cifrasDeAcceso(estado, tramo),
    partes,
    relaciones:
      apunta !== undefined && nodosVisibles(estado).has(apunta)
        ? [
            {
              tipo: 'apunta',
              hacia: piezaDeNodo(apunta),
              explicacion: 'Quien viene por aquí no puede pedir el nodo hasta haber leído su dirección.',
            },
          ]
        : [],
  };
}

// ---------------------------------------------------------------------------------------------------
// Los nodos

const enQuePiso = (piso: number): string => (piso === 0 ? 'Es la raíz' : `Está en el piso ${piso + 1}`);

/** Cuántas líneas pisa un nodo entero. */
function enCuantasLineas(desde: number, bytes: number, porLinea: number): string {
  const lineas = Math.floor((desde + bytes - 1) / porLinea) - Math.floor(desde / porLinea) + 1;
  return `Ocupa ${bytes} bytes${lineas === 1 ? ' de una sola línea' : `, repartidos en ${lineas} líneas`}`;
}

function examinarNodo(estado: Estado, nodo: Nodo): PiezaViva {
  const { datos, geometria } = estado;
  const { forma } = datos;
  const bytes = bytesDeNodo(forma);
  const id = piezaDeNodo(nodo.nodo);
  const donde = `${enQuePiso(nodo.piso)}. ${enCuantasLineas(nodo.nodo, bytes, geometria.bytesPorLinea)}.`;
  const comun = {
    id,
    padre: 'arbol',
    cifras: cifrasDeAcceso(estado, { desde: nodo.nodo, bytes }),
    partes: camposDe(datos, nodo).map((campo) => `${id}/${campo.id}`),
    relaciones: [],
  };
  if (nodo.de === 'rojinegro')
    return {
      ...comun,
      nombre: `Nodo de la ${numeroEscrito(nodo.clave)}`,
      ingles: 'node',
      termino: 'arbol-rojinegro',
      valor: nodo.color === NEGRO ? 'Negro' : 'Rojo',
      explicacion: `${donde} ${
        nodo.color === NEGRO
          ? 'Es negro: cuenta para la regla de que todos los caminos tengan los mismos.'
          : 'Es rojo: ni su padre ni sus hijas pueden serlo.'
      }`,
    };
  const minimo = minimoPorNodo(forma);
  return {
    ...comun,
    nombre: `Nodo de ${hex(nodo.nodo)}`,
    ingles: 'node',
    termino: 'arbol-b',
    valor: `${cuantas(nodo.claves.length, 'clave', 'claves')} de ${clavesPorNodo(forma)}`,
    explicacion: `${donde} ${
      nodo.piso === 0
        ? 'Puede tener las claves que sea, desde una.'
        : `Tiene que tener ${cuantas(minimo, 'clave', 'claves')} como poco.`
    }`,
  };
}

function examinarArbol(estado: Estado): PiezaViva {
  const { datos } = estado;
  const { forma, cabecera } = datos;
  const { nodos, pisos } = planoDe(datos);
  const { n } = cabecera;
  const cifras: Cifra[] = [
    { nombre: 'Nodos', valor: numeroEscrito(nodos.size), categoria: 'ilustracion' },
    { nombre: 'Pisos', valor: numeroEscrito(pisos), categoria: 'ilustracion' },
  ];
  if (n > 0)
    cifras.push({
      nombre: 'Bytes de nodo por clave',
      valor: decimal((nodos.size * bytesDeNodo(forma)) / n),
      categoria: 'ilustracion',
    });
  const visibles = nodosVisibles(estado);
  return {
    id: 'arbol',
    padre: null,
    nombre: forma.estrategia === 'b' ? 'El B-tree' : 'El árbol rojinegro',
    ingles: forma.estrategia === 'b' ? 'B-tree' : 'red-black tree',
    termino: forma.estrategia === 'b' ? 'arbol-b' : 'arbol-rojinegro',
    valor: n === 0 ? 'Vacío' : `${cuantas(n, 'clave', 'claves')} en ${cuantas(pisos, 'piso', 'pisos')}`,
    explicacion:
      forma.estrategia === 'b'
        ? `Cada nodo guarda hasta ${clavesPorNodo(forma)} claves en orden y tiene un hijo más que claves. Todas las hojas están en el mismo piso.`
        : 'Cada nodo guarda una clave: las menores cuelgan a su izquierda y las mayores, a su derecha. Los colores impiden que un camino mida más del doble que otro.',
    cifras,
    partes: [...visibles].map(piezaDeNodo),
    relaciones: [],
  };
}

// ---------------------------------------------------------------------------------------------------
// El array y las claves

function examinarArray(estado: Estado): PiezaViva {
  const { n, capacidad, raiz } = estado.datos.cabecera;
  return {
    id: 'array',
    padre: null,
    nombre: 'El array ordenado',
    ingles: 'sorted array',
    valor: `${cuantas(n, 'clave', 'claves')} en ${capacidad} casillas`,
    explicacion:
      raiz === NADA
        ? 'Todavía no ha pedido memoria.'
        : `Empieza en ${hex(raiz)} y no tiene punteros: la casilla del medio se calcula. En cada línea de caché caben ocho claves.`,
    partes: casillasVisibles(estado).map((orden) => `casillas/${orden}`),
    relaciones: [],
  };
}

function examinarCasilla(estado: Estado, orden: number): PiezaViva {
  const { datos } = estado;
  const { memoria, cabecera } = datos;
  const libre = orden >= cabecera.n;
  const clave = libre ? null : mirar(memoria, cabecera.raiz + orden * CLAVE);
  return {
    id: `casillas/${orden}`,
    padre: 'array',
    nombre: `Casilla ${orden}`,
    ingles: 'slot',
    valor: clave === null ? 'Libre' : numeroEscrito(clave),
    explicacion:
      clave === null
        ? 'Está reservada para la próxima vez que haya que hacer sitio.'
        : `Tiene delante ${cuantas(orden, 'clave menor', 'claves menores')}.`,
    cifras: cifrasDeAcceso(estado, tramoDeCasilla(datos, orden)),
    partes: clave === null ? [] : [piezaDeClave(clave)],
    relaciones: [],
  };
}

function examinarClave(estado: Estado, clave: number): PiezaViva | null {
  const { datos } = estado;
  const padre = planoDe(datos).claves.get(clave);
  if (padre === undefined || examinar(estado, padre) === null) return null;
  return {
    id: piezaDeClave(clave),
    padre,
    nombre: `La clave ${numeroEscrito(clave)}`,
    ingles: 'key',
    valor: 'Dentro',
    explicacion:
      datos.forma.estrategia === 'rojinegro'
        ? 'Mientras esté en el árbol no cambia de nodo, así que un puntero a ella sigue valiendo.'
        : 'Al meter o quitar otras puede cambiar de sitio, y un puntero a ella dejaría de valer.',
    partes: [],
    relaciones: [],
  };
}

const NUMERO = /^(?:0|[1-9]\d*)$/u;
const PATRON_DE_NODO = /^nodos\/([1-9a-f][0-9a-f]*)(?:\/([a-z]+(?:-\d+)?))?$/u;

function examinar(estado: Estado, id: IdPieza): PiezaViva | null {
  const { datos } = estado;
  const enArray = datos.forma.estrategia === 'ordenado';
  if (id === 'arbol') return enArray ? null : examinarArbol(estado);
  if (id === 'array') return enArray ? examinarArray(estado) : null;
  if (id.startsWith('clave-')) {
    const numero = id.slice('clave-'.length);
    return NUMERO.test(numero) ? examinarClave(estado, Number(numero)) : null;
  }
  if (id.startsWith('casillas/')) {
    const numero = id.slice('casillas/'.length);
    const orden = Number(numero);
    return NUMERO.test(numero) && casillasVisibles(estado).includes(orden)
      ? examinarCasilla(estado, orden)
      : null;
  }
  const [, direccion = '', campo] = PATRON_DE_NODO.exec(id) ?? [];
  const nodo = planoDe(datos).nodos.get(Number.parseInt(direccion, 16));
  if (nodo === undefined || !nodosVisibles(estado).has(nodo.nodo)) return null;
  return campo === undefined ? examinarNodo(estado, nodo) : examinarCampo(estado, nodo, campo);
}

export const anatomia: Anatomia<EstadoDelArbol, Operacion, Paso, Resultado> = {
  ocupa: (datos) => {
    const { forma, cabecera } = datos;
    if (forma.estrategia === 'ordenado')
      return cabecera.raiz === NADA ? [] : [{ desde: cabecera.raiz, bytes: cabecera.capacidad * CLAVE }];
    const bytes = bytesDeNodo(forma);
    return [...planoDe(datos).nodos.keys()].map((desde) => ({ desde, bytes }));
  },
  quienVive: (estado, { desde, bytes }) => {
    const { datos } = estado;
    const cae = (suyo: number, cuantos: number): boolean => suyo < desde + bytes && desde < suyo + cuantos;
    if (datos.forma.estrategia === 'ordenado')
      return casillasVisibles(estado).flatMap((orden) =>
        cae(tramoDeCasilla(datos, orden).desde, CLAVE) ? [`casillas/${orden}`] : [],
      );
    const cuantos = bytesDeNodo(datos.forma);
    return [...nodosVisibles(estado)].flatMap((nodo) => (cae(nodo, cuantos) ? [piezaDeNodo(nodo)] : []));
  },
  piezas: ({ datos }) => [datos.forma.estrategia === 'ordenado' ? 'array' : 'arbol'],
  examinar,
};
