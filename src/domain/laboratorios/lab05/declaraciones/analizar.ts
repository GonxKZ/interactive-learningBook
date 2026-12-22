/** La actividad en la que se ve trabajar al analizador: símbolos, árbol y frase, un paso cada vez. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { PiezaViva, RelacionViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { numeroEscrito } from '#dominio/texto/numeros.ts';
import type { IdNodo, Nodo } from '../comun/arbol.ts';
import { textoDe } from '../comun/frase.ts';
import { bytesDe, escribirTipo } from '../comun/tipos.ts';
import type { Tipo } from '../comun/tipos.ts';
import { estudiar } from './estudio.ts';
import type { Estudio, NombreEstudiado } from './estudio.ts';
import { citar, codigo, noProcede } from './modelo.ts';
import type { Analizando, Maquina } from './modelo.ts';
import { contarNodo, contarPaso, textoDelPaso } from './relato.ts';
import { antesDeLeer, yaLeido } from './simbolos.ts';

const estudioDe = ({ texto, lenguaje }: Analizando): Estudio => estudiar(texto, lenguaje);

const simboloDe = (numero: number): IdPieza => `simbolo-${numero + 1}`;

/** Símbolos leídos hasta un paso: siempre los primeros del texto, salvo los que saltó un error. */
export function simbolosLeidos({ analisis }: Estudio, pasos: number): ReadonlySet<number> {
  return new Set(analisis.pasos.slice(0, pasos).flatMap(({ simbolos }) => simbolos));
}

/** ¿Ha empezado ya el analizador con ese nodo? */
const abierto = ({ analisis }: Estudio, pasos: number, id: IdNodo): boolean =>
  (analisis.momentos[id]?.abre ?? Number.POSITIVE_INFINITY) < pasos;

/** El padre que se ve en ese paso: un `[3]` que aún no se ha leído no puede contener al nombre. */
function padreVisible(estudio: Estudio, pasos: number, id: IdNodo): IdNodo | null {
  const { padres, abiertos } = estudio.analisis;
  let actual = padres[id] ?? abiertos.find((uno) => uno.id === id)?.padre ?? null;
  while (actual !== null && !abierto(estudio, pasos, actual)) {
    const buscado: IdNodo = actual;
    actual = padres[buscado] ?? abiertos.find((uno) => uno.id === buscado)?.padre ?? null;
  }
  return actual;
}

function hijosVisibles(estudio: Estudio, pasos: number, padre: IdNodo | null): IdNodo[] {
  const { nodos, momentos, abiertos } = estudio.analisis;
  const sitio = (id: IdNodo) => nodos[id]?.desde ?? abiertos.find((uno) => uno.id === id)?.desde ?? 0;
  return Object.keys(momentos)
    .filter((id) => abierto(estudio, pasos, id) && padreVisible(estudio, pasos, id) === padre)
    .sort((uno, otro) => sitio(uno) - sitio(otro) || Number(uno.slice(5)) - Number(otro.slice(5)));
}

const terminado = ({ analisis }: Estudio, pasos: number, id: IdNodo): boolean =>
  analisis.nodos[id] !== undefined && (analisis.momentos[id]?.cierra ?? Number.POSITIVE_INFINITY) < pasos;

const fraseVisible = ({ frase }: NombreEstudiado, pasos: number) => frase.filter(({ paso }) => paso < pasos);

const erroresVisibles = ({ errores }: Estudio, pasos: number) => errores.filter(({ paso }) => paso < pasos);

function piezas(estado: Analizando): readonly IdPieza[] {
  const estudio = estudioDe(estado);
  const { pasos } = estado;
  const conFrase = estudio.nombres.flatMap((nombre, posicion) => {
    const suyas: IdPieza[] = [];
    if (fraseVisible(nombre, pasos).length > 0) suyas.push(`frase-${posicion + 1}`);
    if (tipoVisible(nombre, pasos) !== null) suyas.push(`tipo-${posicion + 1}`);
    return suyas;
  });
  const conErrores = erroresVisibles(estudio, pasos).map((_, posicion) => `error-${posicion + 1}`);
  return ['texto', 'arbol', ...conFrase, ...conErrores];
}

const tipoVisible = ({ declarado, pasoDelTipo }: NombreEstudiado, pasos: number): Tipo | null =>
  pasoDelTipo < pasos ? declarado.lectura.tipo : null;

function examinar(estado: Analizando, id: IdPieza): PiezaViva | null {
  const estudio = estudioDe(estado);
  const { pasos } = estado;
  if (id === 'texto') return elTexto(estudio, pasos);
  if (id === 'arbol') return elArbol(estudio, pasos);
  const [, familia = '', escrito = '', trozo] =
    /^(simbolo|nodo|frase|tipo|error)-([1-9]\d*)(?:\/trozo-([1-9]\d*))?$/u.exec(id) ?? [];
  const numero = Number(escrito);
  if (trozo !== undefined && familia !== 'frase') return null;
  switch (familia) {
    case 'simbolo':
      return unSimbolo(estudio, pasos, numero - 1);
    case 'nodo':
      return unNodo(estudio, pasos, id);
    case 'frase':
      return trozo === undefined
        ? unaFrase(estudio, pasos, numero - 1)
        : unTrozo(estudio, pasos, numero - 1, Number(trozo) - 1);
    case 'tipo':
      return unTipo(estudio, pasos, numero - 1);
    case 'error':
      return unError(estudio, pasos, numero - 1);
    default:
      return null;
  }
}

function elTexto(estudio: Estudio, pasos: number): PiezaViva {
  const { analisis } = estudio;
  const cuantos = analisis.simbolos.length - 1;
  const leidos = simbolosLeidos(estudio, pasos).size;
  return {
    id: 'texto',
    padre: null,
    nombre: 'La declaración',
    valor: `${leidos} de ${cuantos} símbolos leídos`,
    explicacion:
      'El texto ya partido en símbolos: palabras, nombres, números y signos. El analizador los toma de izquierda a derecha y nunca vuelve atrás.',
    partes: Array.from({ length: cuantos }, (_, posicion) => simboloDe(posicion)),
    relaciones: [
      { tipo: 'alimenta', hacia: 'arbol', explicacion: 'Cada símbolo leído pasa a ser parte de un nodo.' },
    ],
  };
}

function elArbol(estudio: Estudio, pasos: number): PiezaViva {
  const raices = hijosVisibles(estudio, pasos, null);
  const abiertos = Object.keys(estudio.analisis.momentos).filter((id) => abierto(estudio, pasos, id));
  const acabados = abiertos.filter((id) => terminado(estudio, pasos, id)).length;
  return {
    id: 'arbol',
    padre: null,
    nombre: 'El árbol',
    valor: abiertos.length === 0 ? 'Vacío' : `${abiertos.length} nodos, ${acabados} terminados`,
    explicacion:
      'Lo que el analizador ha entendido hasta ahora. Cada regla de la gramática es una función que se llama a sí misma, y cada llamada deja un nodo.',
    partes: raices,
    relaciones: [],
  };
}

function unSimbolo(estudio: Estudio, pasos: number, posicion: number): PiezaViva | null {
  const { simbolos, duenoDe } = estudio.analisis;
  const simbolo = simbolos[posicion];
  if (simbolo === undefined || simbolo.clase === 'fin') return null;
  const leido = simbolosLeidos(estudio, pasos).has(posicion);
  const dueno = duenoDe[posicion] ?? null;
  const visible = leido && dueno !== null && abierto(estudio, pasos, dueno);
  const relaciones: RelacionViva[] = visible
    ? [
        {
          tipo: 'alimenta',
          matiz: 'forma-parte',
          hacia: dueno,
          explicacion: 'El nodo que estaba abierto cuando se leyó se queda con él.',
        },
      ]
    : [];
  return {
    id: simboloDe(posicion),
    padre: 'texto',
    nombre: `Símbolo ${posicion + 1}: ${codigo(simbolo.texto)}`,
    valor: leido ? 'Leído' : 'Sin leer',
    explicacion: leido ? yaLeido(estudio, simbolo, dueno) : antesDeLeer(simbolo),
    partes: [],
    relaciones,
  };
}

function unNodo(estudio: Estudio, pasos: number, id: IdNodo): PiezaViva | null {
  if (!abierto(estudio, pasos, id)) return null;
  const { nodos, texto } = estudio.analisis;
  const nodo: Nodo | undefined = nodos[id];
  const partes = hijosVisibles(estudio, pasos, id);
  const padre = padreVisible(estudio, pasos, id) ?? 'arbol';
  const listo = terminado(estudio, pasos, id);
  const escrito = nodo === undefined ? '' : texto.slice(nodo.desde, nodo.hasta);
  // Un nodo que un error dejará a medias no llega a saberse qué era, y hasta ese paso solo está sin terminar.
  const abre = estudio.analisis.momentos[id]?.abre ?? 0;
  const cortado = [...estudio.analisis.fallos.keys()].some((paso) => paso >= abre && paso < pasos);
  const { nombre, explicacion } =
    nodo !== undefined
      ? contarNodo(nodo, texto)
      : cortado
        ? { nombre: 'Nodo sin terminar', explicacion: 'Un error cortó la lectura antes de que se cerrara.' }
        : {
            nombre: 'Nodo a medio leer',
            explicacion: 'Lo que resulte ser depende de los símbolos que faltan.',
          };
  return {
    id,
    padre,
    nombre: `${nombre} (nodo ${id.slice(5)})`,
    valor: !listo ? 'A medio leer' : escrito === '' ? 'Vacío' : codigo(escrito),
    explicacion,
    partes,
    relaciones: [],
  };
}

function unaFrase(estudio: Estudio, pasos: number, posicion: number): PiezaViva | null {
  const nombre = estudio.nombres[posicion];
  if (nombre === undefined) return null;
  const visibles = fraseVisible(nombre, pasos);
  if (visibles.length === 0) return null;
  const entera = visibles.length === nombre.frase.length;
  return {
    id: `frase-${posicion + 1}`,
    padre: null,
    nombre: `La frase de ${codigo(nombre.declarado.nombre)}${repetido(estudio, posicion)}`,
    valor: entera ? `${textoDe(visibles)}.` : `${textoDe(visibles).trimEnd()} …`,
    explicacion:
      'Lo que dice la declaración, en español. Se escribe del nombre hacia fuera, en el mismo orden en que el analizador cierra los nodos.',
    partes: visibles.map((_, numero) => `frase-${posicion + 1}/trozo-${numero + 1}`),
    relaciones: [],
  };
}

/** Dos nombres iguales, como dos constructores, se distinguen por su número. */
function repetido({ nombres }: Estudio, posicion: number): string {
  const suyo = nombres[posicion]?.declarado.nombre;
  const iguales = nombres.filter(({ declarado }) => declarado.nombre === suyo).length;
  return iguales > 1 ? ` (${posicion + 1})` : '';
}

function unTrozo(estudio: Estudio, pasos: number, posicion: number, numero: number): PiezaViva | null {
  const nombre = estudio.nombres[posicion];
  const trozo = nombre === undefined ? undefined : fraseVisible(nombre, pasos)[numero];
  if (trozo === undefined) return null;
  return {
    id: `frase-${posicion + 1}/trozo-${numero + 1}`,
    padre: `frase-${posicion + 1}`,
    nombre: `Palabras ${numero + 1} de la frase ${posicion + 1}`,
    valor: trozo.texto.trim(),
    explicacion: 'Unas palabras de la frase y el nodo del que salen.',
    partes: [],
    relaciones: abierto(estudio, pasos, trozo.nodo)
      ? [
          {
            tipo: 'describe',
            matiz: 'dice',
            hacia: trozo.nodo,
            explicacion: 'Estas palabras son la traducción de ese nodo.',
          },
        ]
      : [],
  };
}

function unTipo(estudio: Estudio, pasos: number, posicion: number): PiezaViva | null {
  const nombre = estudio.nombres[posicion];
  const tipo = nombre === undefined ? null : tipoVisible(nombre, pasos);
  if (nombre === undefined || tipo === null) return null;
  return {
    id: `tipo-${posicion + 1}`,
    padre: null,
    nombre: `El tipo de ${codigo(nombre.declarado.nombre)}${repetido(estudio, posicion)}`,
    valor: codigo(escribirTipo(tipo, '', { lenguaje: estudio.analisis.lenguaje })),
    explicacion:
      'El tipo sin el nombre y con los alias deshechos. Es lo que el compilador compara cuando pregunta si dos cosas son del mismo tipo.',
    categoria: 'norma',
    // A un campo de bits no se le puede pedir `sizeof`.
    ...(nombre.declarado.bits === null ? cifrasDe(tipo) : {}),
    partes: [],
    relaciones: [
      {
        tipo: 'transforma',
        hacia: `frase-${posicion + 1}`,
        explicacion: 'La frase dice este mismo tipo con palabras.',
      },
    ],
  };
}

/** Lo que ocupa, si se sabe. */
export function cifrasDe(tipo: Tipo): Pick<PiezaViva, 'cifras'> {
  const bytes = bytesDe(tipo);
  if (bytes === null) return {};
  const conMiembro = tipo.clase === 'miembro';
  return {
    cifras: [
      {
        nombre: '`sizeof`',
        valor: bytes === 1 ? '1 byte' : `${numeroEscrito(bytes)} bytes`,
        categoria: 'abi',
        matiz: 'En x86-64 con Linux',
        cita: conMiembro
          ? { recurso: '06-2026-itanium-cxx-abi', lugar: '§2.3, «Member Pointers»' }
          : { recurso: 'system-v-2025-amd64-psabi', lugar: 'figura 3.1, «Scalar Types»' },
      },
    ],
  };
}

function unError(estudio: Estudio, pasos: number, posicion: number): PiezaViva | null {
  const error = erroresVisibles(estudio, pasos)[posicion];
  if (error === undefined) return null;
  const { texto, simbolos } = estudio.analisis;
  const donde = simbolos.findIndex(
    ({ clase, desde, hasta }) => clase !== 'fin' && hasta > error.desde && desde <= error.desde,
  );
  const trozo = texto.slice(error.desde, error.hasta);
  return {
    id: `error-${posicion + 1}`,
    padre: null,
    nombre: `Error ${posicion + 1}`,
    valor: trozo.trim() === '' ? 'Al final del texto' : `En ${codigo(trozo)}`,
    explicacion: error.regla === null ? error.mensaje : `${error.mensaje} Lo dice ${citar(error.regla)}.`,
    partes: [],
    relaciones:
      donde === -1
        ? []
        : [
            {
              tipo: 'describe',
              matiz: 'senala',
              hacia: simboloDe(donde),
              explicacion: 'Aquí es donde deja de encajar.',
            },
          ],
  };
}

export const analizando: Maquina<Analizando> = {
  aplicar: (estado, accion) => {
    const estudio = estudioDe(estado);
    const { pasos } = estudio.analisis;
    if (accion.tipo !== 'seguir' && accion.tipo !== 'terminar') {
      return noProcede(
        'Aquí trabaja el analizador, y su orden lo fija la gramática: solo se puede dejar que siga.',
      );
    }
    if (estado.pasos >= pasos.length) {
      return noProcede('Ya no queda nada por leer. Cambia el texto para que el analizador empiece otra vez.');
    }
    if (accion.tipo === 'terminar') {
      return {
        procede: true,
        estado: { ...estado, pasos: pasos.length },
        texto: contarFinal(estudio),
        tocadas: [
          'texto',
          'arbol',
          ...piezas({ ...estado, pasos: pasos.length }).filter((id) => id !== 'texto' && id !== 'arbol'),
        ],
      };
    }
    const siguiente = { ...estado, pasos: estado.pasos + 1 };
    const paso = pasos[estado.pasos];
    return {
      procede: true,
      estado: siguiente,
      texto: paso === undefined ? contarFinal(estudio) : contarPaso(estudio, estado.pasos),
      tocadas: tocadasPor(estudio, estado.pasos),
    };
  },
  siguiente: (estado) => (estado.pasos < estudioDe(estado).analisis.pasos.length ? { tipo: 'seguir' } : null),
  describir: (accion, estado) => {
    if (accion.tipo === 'terminar') return 'Leer todo lo que falta';
    if (accion.tipo !== 'seguir') return 'Elegir por el analizador';
    const estudio = estudioDe(estado);
    const paso = estudio.analisis.pasos[estado.pasos];
    if (paso === undefined) return 'Seguir leyendo';
    const texto = textoDelPaso(estudio, paso);
    if (texto !== '') return `Leer ${codigo(texto)}`;
    if (paso.clase === 'aplica-prefijo') return 'Aplicar lo que estaba pendiente';
    if (paso.clase === 'error') return 'Seguir leyendo';
    if (paso.clase === 'hueco') return 'Pasar por el hueco del nombre';
    return estudio.nombres.some(({ pasoDelTipo }) => pasoDelTipo === estado.pasos)
      ? 'Llegar al tipo base'
      : 'Cerrar lo que está completo';
  },
  piezas,
  examinar,
};

/** Las piezas que puede haber cambiado un paso; el motor se queda con las que de verdad cambian. */
function tocadasPor(estudio: Estudio, paso: number): IdPieza[] {
  const { analisis, nombres } = estudio;
  const { momentos } = analisis;
  const nodos = Object.entries(momentos).flatMap(([id, { abre, cierra }]) =>
    abre === paso || cierra === paso ? [id] : [],
  );
  return [
    'texto',
    'arbol',
    ...(analisis.pasos[paso]?.simbolos ?? []).map(simboloDe),
    ...nodos,
    ...nodos.flatMap((id) => [
      padreVisible(estudio, paso + 1, id) ?? 'arbol',
      ...(estudio.hijos.get(id) ?? []),
    ]),
    ...nombres.flatMap((_, posicion) => [`frase-${posicion + 1}`, `tipo-${posicion + 1}`]),
    ...estudio.errores.map((_, posicion) => `error-${posicion + 1}`),
  ];
}

function contarFinal({ nombres, errores }: Estudio): string {
  if (errores.length > 0) {
    const [primero] = errores;
    return `Ha llegado al final con ${errores.length === 1 ? 'un error' : `${errores.length} errores`}. ${primero?.mensaje ?? ''}`;
  }
  if (nombres.length === 0) return 'Ha leído el texto entero y no declara ningún nombre.';
  return `Leído entero. ${nombres.map(({ frase }) => `${textoDe(frase)}.`).join(' ')}`;
}
