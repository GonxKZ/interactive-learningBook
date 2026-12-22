/**
 * La actividad en la que el lector va del nombre hacia fuera y elige qué capa se lee después. Con las
 * recetas puestas, cada una lee la misma declaración a su manera, y se ve en qué pieza se equivoca.
 */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Declarador, IdNodo } from '../comun/arbol.ts';
import { fraseEnOrden, textoDe } from '../comun/frase.ts';
import type { Fragmento } from '../comun/frase.ts';
import { dondeSeAparta, ordenDe, RECETAS } from '../comun/recetas.ts';
import type { Receta } from '../comun/recetas.ts';
import type { Capa, Declarado } from '../comun/significado.ts';
import { escribirTipo } from '../comun/tipos.ts';
import { cifrasDe } from './analizar.ts';
import { declaradorDe, estudiar, ultimoNombre } from './estudio.ts';
import type { Estudio } from './estudio.ts';
import { BASE, codigo, noProcede } from './modelo.ts';
import type { Leyendo, Maquina } from './modelo.ts';

/** Lo que hace falta saber de la declaración que se está leyendo. */
interface Materia {
  readonly estudio: Estudio;
  readonly declarado: Declarado;
  readonly declarador: Declarador;
  /** Las capas en su orden bueno y, al final, la base. Un constructor no tiene base: no dice qué devuelve. */
  readonly orden: readonly IdNodo[];
}

export function materiaDe({ texto, lenguaje }: Leyendo): Materia | null {
  const estudio = estudiar(texto, lenguaje);
  const nombre = ultimoNombre(estudio);
  if (nombre === null) return null;
  const { declarado } = nombre;
  const declarador = declaradorDe(estudio, declarado);
  if (declarador === null) return null;
  return {
    estudio,
    declarado,
    declarador,
    orden: [
      ...declarado.lectura.capas.map(({ nodo }) => nodo),
      ...(declarado.lectura.base.escrito === '' ? [] : [BASE]),
    ],
  };
}

/** Los signos de una capa, como están en el texto: `*const`, `[3]`, `(int)`. */
export function signosDe({ analisis }: Estudio, id: IdNodo): string {
  const nodo = analisis.nodos[id];
  if (nodo === undefined) return '';
  const propios = nodo.simbolos.map((indice) => analisis.simbolos[indice]);
  return analisis.texto.slice(propios[0]?.desde ?? nodo.desde, propios.at(-1)?.hasta ?? nodo.hasta);
}

export function ordenSegun(receta: Receta, { declarador, declarado }: Materia): readonly Capa[] {
  return ordenDe(receta, declarador, declarado.lectura.capas);
}

/** La primera pieza en la que una receta se equivoca, contando desde 0, o `null` si acierta. */
export function falloDe(receta: Receta, materia: Materia): number | null {
  return dondeSeAparta(ordenSegun(receta, materia), materia.declarado.lectura.capas);
}

function trozosLeidos(receta: Receta, materia: Materia, leidas: number): Fragmento[] {
  const frase = fraseEnOrden(materia.declarado, ordenSegun(receta, materia), materia.estudio.analisis);
  return frase.filter(({ orden }) => orden <= leidas);
}

const NOMBRES: Readonly<Record<Receta, string>> = {
  gramatica: 'Del nombre hacia fuera',
  'derecha-a-izquierda': 'De derecha a izquierda',
  espiral: 'En espiral',
};

const COMO: Readonly<Record<Receta, string>> = {
  gramatica:
    'Dentro de cada paréntesis, primero lo que hay a la derecha del nombre y después lo que hay a la izquierda. Es lo que hace el compilador.',
  'derecha-a-izquierda':
    'La receta manda empezar por el final de la línea e ir hacia atrás, sin mirar los paréntesis que agrupan.',
  espiral:
    'La receta manda dar vueltas alrededor del nombre: una pieza a la derecha, una a la izquierda, otra a la derecha.',
};

function piezas(estado: Leyendo): readonly IdPieza[] {
  const materia = materiaDe(estado);
  if (materia === null) return ['declaracion'];
  const lecturas = (estado.recetas ? RECETAS : (['gramatica'] as const)).map((receta) => `lectura-${receta}`);
  const completa = estado.leidas.length === materia.orden.length && materia.declarado.lectura.tipo !== null;
  return ['declaracion', ...lecturas, ...(completa ? ['tipo'] : [])];
}

function examinar(estado: Leyendo, id: IdPieza): PiezaViva | null {
  const materia = materiaDe(estado);
  if (id === 'declaracion') return laDeclaracion(estado, materia);
  if (materia === null) return null;
  if (id === 'tipo') return elTipo(estado, materia);
  const receta = RECETAS.find((una) => id === `lectura-${una}` || id.startsWith(`lectura-${una}/`));
  if (receta !== undefined) {
    if (!estado.recetas && receta !== 'gramatica') return null;
    return id === `lectura-${receta}`
      ? unaLectura(estado, materia, receta)
      : unTramo(estado, materia, receta, id);
  }
  return id === 'nombre' || materia.orden.includes(id) ? unaCapa(estado, materia, id) : null;
}

function laDeclaracion({ texto, leidas }: Leyendo, materia: Materia | null): PiezaViva {
  return {
    id: 'declaracion',
    padre: null,
    nombre: 'La declaración',
    valor: codigo(texto.split('\n').at(-1) ?? texto),
    explicacion:
      materia === null
        ? 'Este texto no declara ningún nombre, así que no hay por dónde empezar a leer.'
        : `Se lee desde ${codigo(materia.declarado.nombre)} hacia fuera. Van ${leidas.length} piezas de ${materia.orden.length}.`,
    partes: materia === null ? [] : ['nombre', ...materia.orden],
    relaciones: [],
  };
}

const NOMBRE_DE_CAPA: Readonly<Record<Capa['clase'], string>> = {
  puntero: 'Puntero',
  referencia: 'Referencia',
  miembro: 'Puntero a miembro',
  array: 'Array',
  funcion: 'Función',
};

function unaCapa({ leidas }: Leyendo, { estudio, declarado, orden }: Materia, id: IdNodo): PiezaViva {
  const puesto = leidas.indexOf(id);
  const siguiente = puesto === -1 ? undefined : leidas[puesto + 1];
  const relaciones: PiezaViva['relaciones'] =
    siguiente === undefined
      ? []
      : [
          {
            tipo: 'precede',
            hacia: siguiente,
            explicacion: 'Está más cerca del nombre, así que se lee antes.',
          },
        ];
  if (id === 'nombre') {
    const [primera] = leidas;
    return {
      id,
      padre: 'declaracion',
      nombre: `El nombre, ${codigo(declarado.nombre)}`,
      valor: 'Punto de partida',
      explicacion: 'La lectura empieza siempre aquí.',
      partes: [],
      relaciones:
        primera === undefined
          ? []
          : [{ tipo: 'precede', hacia: primera, explicacion: 'Es la pieza pegada al nombre.' }],
    };
  }
  const capa = declarado.lectura.capas.find(({ nodo }) => nodo === id);
  const signos = capa === undefined ? declarado.lectura.base.escrito : signosDe(estudio, id);
  const numero = orden.indexOf(id) + 1;
  return {
    id,
    padre: 'declaracion',
    nombre: `${capa === undefined ? 'Tipo base' : NOMBRE_DE_CAPA[capa.clase]} ${codigo(signos)} (pieza ${numero})`,
    valor: puesto === -1 ? 'Sin leer' : `Leída en el puesto ${puesto + 1}`,
    explicacion:
      capa === undefined
        ? 'Lo que hay al final de la cadena. Se lee cuando ya no queda ninguna capa.'
        : esSufijo(capa)
          ? 'Va a la derecha del nombre. Dentro de su paréntesis se lee antes que cualquier `*`.'
          : 'Va a la izquierda del nombre. Espera a que se acabe lo que hay a la derecha.',
    partes: [],
    relaciones,
  };
}

const esSufijo = ({ clase }: Capa): boolean => clase === 'array' || clase === 'funcion';

function unaLectura({ leidas }: Leyendo, materia: Materia, receta: Receta): PiezaViva {
  const id = `lectura-${receta}`;
  const trozos = trozosLeidos(receta, materia, leidas.length);
  const fallo = falloDe(receta, materia);
  const visible = fallo !== null && fallo < leidas.length;
  const mal = visible ? ordenSegun(receta, materia)[fallo] : undefined;
  const bien = visible ? materia.declarado.lectura.capas[fallo] : undefined;
  const falla =
    mal === undefined || bien === undefined
      ? ''
      : ` Aquí se equivoca en la pieza ${fallo === null ? '' : fallo + 1}: lee ${codigo(signosDe(materia.estudio, mal.nodo))} y tocaba ${codigo(signosDe(materia.estudio, bien.nodo))}.`;
  const entera = leidas.length === materia.orden.length;
  return {
    id,
    padre: null,
    nombre: NOMBRES[receta],
    valor: `${textoDe(trozos).trimEnd()}${entera ? '.' : ' …'}`,
    explicacion: `${COMO[receta]}${falla}`,
    partes: Array.from(
      { length: Math.min(leidas.length, materia.orden.length) },
      (_, posicion) => `${id}/${posicion + 1}`,
    ),
    relaciones: [],
  };
}

function unTramo({ leidas }: Leyendo, materia: Materia, receta: Receta, id: IdPieza): PiezaViva | null {
  const numero = Number(/\/([1-9]\d*)$/u.exec(id)?.[1]);
  if (!(numero <= Math.min(leidas.length, materia.orden.length))) return null;
  const capa = ordenSegun(receta, materia)[numero - 1];
  const palabras = textoDe(trozosLeidos(receta, materia, numero).filter(({ orden }) => orden === numero));
  const fallo = falloDe(receta, materia);
  return {
    id,
    padre: `lectura-${receta}`,
    nombre: `${NOMBRES[receta]}, pieza ${numero}`,
    valor: palabras.trim() || 'Nada',
    explicacion:
      fallo === numero - 1
        ? 'Aquí se aparta de lo que entiende el compilador.'
        : fallo !== null && numero - 1 > fallo
          ? 'Viene después de una equivocación, así que ya no cuenta la declaración que está escrita.'
          : 'Dice lo mismo que entiende el compilador.',
    partes: [],
    relaciones: [
      {
        tipo: 'describe',
        matiz: 'dice',
        hacia: capa?.nodo ?? BASE,
        explicacion: 'Estas palabras salen de esa pieza.',
      },
    ],
  };
}

function elTipo(estado: Leyendo, { estudio, declarado, orden }: Materia): PiezaViva | null {
  const { tipo } = declarado.lectura;
  if (tipo === null || estado.leidas.length < orden.length) return null;
  return {
    id: 'tipo',
    padre: null,
    nombre: `El tipo de ${codigo(declarado.nombre)}`,
    valor: codigo(escribirTipo(tipo, '', { lenguaje: estudio.analisis.lenguaje })),
    explicacion: 'El tipo que ve el compilador cuando ha aplicado todas las capas sobre la base.',
    ...cifrasDe(tipo),
    partes: [],
    relaciones: [
      {
        tipo: 'transforma',
        hacia: 'lectura-gramatica',
        explicacion: 'La frase dice este mismo tipo con palabras.',
      },
    ],
  };
}

/** En qué paréntesis está cada capa: 0 es el de dentro, el del nombre. */
function nivelDe(declarador: Declarador, id: IdNodo): number {
  let nivel = 0;
  let encontrado = 0;
  let actual = declarador;
  while (actual.forma !== 'nombre' && actual.forma !== 'hueco') {
    if (actual.forma === 'parentesis') nivel += 1;
    if (actual.id === id) encontrado = nivel;
    actual = actual.dentro;
  }
  return nivel - encontrado;
}

/** Por qué no toca todavía la pieza elegida. */
function porQueNo(materia: Materia, elegida: IdNodo, toca: IdNodo): string {
  const { declarador, declarado, estudio } = materia;
  const buena = declarado.lectura.capas.find(({ nodo }) => nodo === toca);
  const mala = declarado.lectura.capas.find(({ nodo }) => nodo === elegida);
  const antes = codigo(signosDe(estudio, toca));
  if (mala === undefined) return `El tipo base se lee el último, y todavía falta ${antes}.`;
  const signos = codigo(signosDe(estudio, elegida));
  if (nivelDe(declarador, elegida) > nivelDe(declarador, toca)) {
    return `Todavía no: ${signos} está fuera del paréntesis, y dentro queda ${antes}. Lo que está encerrado con el nombre se lee antes (\`[dcl.meaning.general]\` ¶8).`;
  }
  if (buena !== undefined && esSufijo(buena)) {
    return esSufijo(mala)
      ? `Antes va ${antes}: a la derecha del nombre se lee de izquierda a derecha, y está más cerca.`
      : `Antes va ${antes}. Lo que hay a la derecha se pega al nombre con más fuerza que ${signos}: así es la gramática (\`[dcl.decl.general]\` ¶5).`;
  }
  return `Antes va ${antes}: a la izquierda del nombre se lee de derecha a izquierda, y está más cerca.`;
}

export const leyendo: Maquina<Leyendo> = {
  aplicar: (estado, accion) => {
    const materia = materiaDe(estado);
    if (materia === null) return noProcede('Este texto no declara ningún nombre: no hay nada que leer.');
    const { orden } = materia;
    const toca = orden[estado.leidas.length];
    if (toca === undefined) return noProcede('La declaración ya está leída entera, del nombre al tipo base.');
    if (accion.tipo === 'terminar') {
      const siguiente = { ...estado, leidas: orden };
      return {
        procede: true,
        estado: siguiente,
        texto: `Leída entera. ${textoDe(trozosLeidos('gramatica', materia, orden.length))}.`,
        tocadas: ['declaracion', 'nombre', ...orden, ...piezas(siguiente), ...tramosDe(siguiente)],
      };
    }
    if (accion.tipo !== 'elegir' && accion.tipo !== 'seguir') {
      return noProcede('Aquí se lee una declaración que ya está escrita: elige qué pieza va después.');
    }
    const elegida = accion.tipo === 'seguir' ? toca : accion.pieza;
    if (elegida === 'nombre') return noProcede('El nombre es el punto de partida: ya está leído.');
    if (!orden.includes(elegida)) return noProcede('Esa pieza no es de esta declaración.');
    if (estado.leidas.includes(elegida)) return noProcede('Esa pieza ya está leída.');
    if (elegida !== toca) return noProcede(porQueNo(materia, elegida, toca));
    const siguiente = { ...estado, leidas: [...estado.leidas, toca] };
    return {
      procede: true,
      estado: siguiente,
      texto: contarLectura(siguiente, materia, toca),
      tocadas: ['declaracion', 'nombre', ...siguiente.leidas, ...piezas(siguiente), ...tramosDe(siguiente)],
    };
  },
  siguiente: (estado) => {
    const toca = materiaDe(estado)?.orden[estado.leidas.length];
    return toca === undefined ? null : { tipo: 'elegir', pieza: toca };
  },
  describir: (accion, estado) => {
    if (accion.tipo === 'terminar') return 'Leer todo lo que falta';
    const materia = materiaDe(estado);
    const elegida = accion.tipo === 'elegir' ? accion.pieza : materia?.orden[estado.leidas.length];
    if (accion.tipo !== 'elegir' && accion.tipo !== 'seguir') return 'Escribir una capa';
    if (materia === null || elegida === undefined || !materia.orden.includes(elegida))
      return 'Leer otra pieza';
    if (elegida === BASE) return `Leer el tipo base, ${codigo(materia.declarado.lectura.base.escrito)}`;
    return `Leer ${codigo(signosDe(materia.estudio, elegida))} (pieza ${materia.orden.indexOf(elegida) + 1})`;
  },
  piezas,
  examinar,
};

const tramosDe = (estado: Leyendo): IdPieza[] =>
  RECETAS.flatMap((receta) => estado.leidas.map((_, posicion) => `lectura-${receta}/${posicion + 1}`));

function contarLectura({ leidas, recetas }: Leyendo, materia: Materia, toca: IdNodo): string {
  const numero = leidas.length;
  const capa = materia.declarado.lectura.capas.find(({ nodo }) => nodo === toca);
  const frase = textoDe(trozosLeidos('gramatica', materia, numero)).trimEnd();
  const queda =
    capa === undefined
      ? `Llega al tipo base, ${codigo(materia.declarado.lectura.base.escrito)}. ${frase}.`
      : `Lee ${codigo(signosDe(materia.estudio, toca))}: ${frase}${numero === materia.orden.length ? '.' : '…'}`;
  if (!recetas) return queda;
  const equivocadas = RECETAS.filter((receta) => falloDe(receta, materia) === numero - 1);
  const [una, otra] = equivocadas.map((receta) =>
    receta === 'espiral' ? 'La espiral' : 'La de derecha a izquierda',
  );
  if (una === undefined) return queda;
  const mal = equivocadas.map((receta) => {
    const suya = ordenSegun(receta, materia)[numero - 1];
    return codigo(suya === undefined ? '' : signosDe(materia.estudio, suya.nodo));
  });
  return otra === undefined
    ? `${queda} ${una} se equivoca aquí: lee ${mal[0] ?? ''}.`
    : `${queda} Las dos recetas se equivocan aquí: una lee ${mal[0] ?? ''} y la otra, ${mal[1] ?? ''}.`;
}
