/**
 * La actividad de las dos preguntas. Cada expresión, y cada trozo de ella que también lo es, contesta:
 *
 * 1. ¿Tiene identidad? Si dice de qué objeto habla, y no solo cuánto vale ([basic.lval] ¶1.1).
 * 2. ¿Permite que lo vacíen? Si quien lo reciba puede quedarse con lo que lleva dentro (¶1.3).
 *
 * Sí y no: lvalue. Sí y sí: xvalue. Si no tiene identidad, prvalue.
 */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { analizar } from '../comun/analizador.ts';
import type { Analisis } from '../comun/analizador.ts';
import { hijosDe } from '../comun/arbol.ts';
import type { Expresion, IdNodo } from '../comun/arbol.ts';
import { decltypeDe, juzgar } from '../comun/categorias.ts';
import type { FalloDeExpresion, Juicio } from '../comun/categorias.ts';
import { convertir, elegir, ligar } from '../comun/conversiones.ts';
import type { Categoria, Conversion } from '../comun/conversiones.ts';
import { noSeLee } from '../comun/consejos.ts';
import { citar, codigo } from '../comun/citas.ts';
import { entender } from '../comun/significado.ts';
import { calificar, cvDe, escribirTipo, esVoid, sinCv } from '../comun/tipos.ts';
import type { Tipo } from '../comun/tipos.ts';
import { noProcede } from './modelo.ts';
import type { Clasificando, Maquina } from './modelo.ts';

export interface EstudioDeExpresion {
  readonly analisis: Analisis;
  /** La expresión entera, o `null` si el texto no es una expresión. */
  readonly raiz: Expresion | null;
  /** Todos los trozos que también son expresiones, de fuera hacia dentro. */
  readonly nodos: readonly Expresion[];
  /** El trozo que contiene a cada uno. */
  readonly padres: ReadonlyMap<IdNodo, IdNodo>;
  /** Los que se clasifican, de dentro hacia fuera. */
  readonly juicios: ReadonlyMap<IdNodo, Juicio>;
  readonly fallo:
    (Pick<FalloDeExpresion, 'clase' | 'mensaje' | 'regla'> & { readonly nodo: IdNodo | null }) | null;
}

const GUARDADOS = 64;
const guardados = new Map<string, EstudioDeExpresion>();

export function estudiarExpresion(cabecera: string, expresion: string): EstudioDeExpresion {
  const clave = `${cabecera}\n(${expresion});`;
  const guardado = guardados.get(clave);
  if (guardado !== undefined) return guardado;
  const nuevo = calcular(clave);
  const [primera] = guardados.keys();
  if (guardados.size >= GUARDADOS && primera !== undefined) guardados.delete(primera);
  guardados.set(clave, nuevo);
  return nuevo;
}

function calcular(texto: string): EstudioDeExpresion {
  const analisis = analizar(texto, 'cpp');
  const significado = entender(analisis);
  const ultima = analisis.sentencias.at(-1);
  const [error] = significado.errores;
  const entera =
    ultima?.clase === 'expresion' && ultima.expresion.clase === 'parentesis' ? ultima.expresion.dentro : null;
  if (entera === null || error !== undefined) {
    return {
      analisis,
      raiz: null,
      nodos: [],
      padres: new Map(),
      juicios: new Map(),
      fallo: {
        clase: error !== undefined && noSeLee(error) ? 'limite' : 'error',
        mensaje: error?.mensaje ?? 'Eso no es una expresión.',
        regla: error?.regla ?? null,
        nodo: null,
      },
    };
  }
  const nodos: Expresion[] = [];
  const padres = new Map<IdNodo, IdNodo>();
  const recorrer = (nodo: Expresion): void => {
    nodos.push(nodo);
    for (const hijo of hijosDe(nodo)) {
      if (hijo.regla !== 'expresion') continue;
      padres.set(hijo.id, nodo.id);
      recorrer(hijo);
    }
  };
  recorrer(entera);
  return { analisis, raiz: entera, nodos, padres, ...juzgar(entera, analisis, significado) };
}

const estudioDe = ({ cabecera, expresion }: Clasificando) => estudiarExpresion(cabecera, expresion);

/** Lo que se clasifica en cada paso. Si algo no compila, ahí se acaba. */
function ordenDe({ juicios, fallo }: EstudioDeExpresion): readonly IdNodo[] {
  const nodo = fallo?.nodo ?? null;
  return nodo === null ? [...juicios.keys()] : [...juicios.keys(), nodo];
}

const textoDe = ({ analisis }: EstudioDeExpresion, { desde, hasta }: Expresion): string =>
  analisis.texto.slice(desde, hasta);

// ─── Las dos preguntas ──────────────────────────────────────────────────────────────────────────

export const CASILLAS: readonly Categoria[] = ['lvalue', 'xvalue', 'prvalue'];

/** Las respuestas de cada casilla: si tiene identidad y si permite que lo vacíen. */
export const RESPUESTAS: Readonly<Record<Categoria, readonly [boolean, boolean]>> = {
  lvalue: [true, false],
  xvalue: [true, true],
  prvalue: [false, true],
};

const siONo = (respuesta: boolean): string => (respuesta ? 'sí' : 'no');

const tipoEscrito = (tipo: Tipo): string => codigo(escribirTipo(tipo));

function contarJuicio(estudio: EstudioDeExpresion, nodo: Expresion, juicio: Juicio): string {
  const [identidad, vaciar] = RESPUESTAS[juicio.categoria];
  return `${codigo(textoDe(estudio, nodo))}. ¿Tiene identidad? ${siONo(identidad)}. ¿Permite que lo vacíen? ${siONo(vaciar)}. Es un ${juicio.categoria} de tipo ${tipoEscrito(juicio.tipo)}. ${juicio.porque}`;
}

function contarFallo({ fallo }: EstudioDeExpresion): string {
  if (fallo === null) return '';
  return fallo.regla === null ? fallo.mensaje : `${fallo.mensaje} Lo dice ${citar(fallo.regla)}.`;
}

// ─── Las referencias ────────────────────────────────────────────────────────────────────────────

const REFERENCIAS = [
  { valor: 'lvalue', constante: false },
  { valor: 'lvalue', constante: true },
  { valor: 'rvalue', constante: false },
  { valor: 'rvalue', constante: true },
] as const;

export interface Ligadura {
  readonly tipo: Tipo;
  /** Cómo se liga, o `null` si no compila. */
  readonly conversion: Conversion | null;
  /**
   * Con lo que cuenta una función al elegir entre sus versiones. Ahí no se mira si es un campo de bits: se
   * elige como si no lo fuera, y puede que después no compile ([over.best.ics.general] ¶2).
   */
  readonly alElegir: Conversion | null;
}

/** Las cuatro referencias al tipo de la expresión, y si cada una se le puede ligar. */
export function ligadurasDe({ raiz, juicios, fallo }: EstudioDeExpresion): readonly Ligadura[] {
  const juicio = raiz === null || fallo !== null ? undefined : juicios.get(raiz.id);
  return juicio === undefined ? [] : ligadurasDelJuicio(juicio);
}

export function ligadurasDelJuicio(juicio: Juicio): readonly Ligadura[] {
  if (esVoid(juicio.tipo) || juicio.tipo.clase === 'funcion') return [];
  const suyo = sinCv(juicio.tipo);
  return REFERENCIAS.map(({ valor, constante }) => {
    const a = constante ? calificar(suyo, ['const']) : suyo;
    const tipo: Tipo = { clase: 'referencia', valor, a };
    return {
      tipo,
      conversion: ligar(juicio, tipo, () => []),
      alElegir: convertir(juicio, tipo, () => []),
    };
  });
}

/** Si una función tuviera las tres versiones de siempre, `T&`, `const T&` y `T&&`, a cuál llamaría. */
export function elegidaEntreTres(ligaduras: readonly Ligadura[]): Ligadura | null {
  const validas = ligaduras.slice(0, 3).filter(({ alElegir }) => alElegir !== null);
  const eleccion = elegir(validas.map(({ alElegir }) => (alElegir === null ? [] : [alElegir])));
  return eleccion.clase === 'una' ? (validas[eleccion.cual] ?? null) : null;
}

function porQueNo({ tipo, alElegir }: Ligadura, juicio: Juicio): string {
  if (tipo.clase !== 'referencia') return '';
  if (alElegir !== null)
    return 'Es un campo de bits y no tiene dirección propia, así que no hay a qué ligarla.';
  if (cvDe(juicio.tipo).includes('const') && !cvDe(tipo.a).includes('const'))
    return 'Por ella se podría cambiar algo que es `const`.';
  return tipo.valor === 'lvalue'
    ? 'Sin `const`, un `&` pide algo con identidad que no se pueda vaciar: un lvalue.'
    : 'Un `&&` solo se liga a lo que permite que lo vacíen, y un lvalue no lo permite.';
}

function porQueSi({ tipo, conversion }: Ligadura, { categoria, bits }: Juicio): string {
  if (bits !== null)
    return 'Un campo de bits no tiene dirección propia: se copia su valor a un temporal, y la referencia se liga a ese temporal.';
  if (conversion?.enlace?.aUnTemporal === true || categoria === 'prvalue')
    return 'Todavía no hay objeto: se crea un temporal y la referencia se liga a él.';
  if (tipo.clase === 'referencia' && tipo.valor === 'lvalue' && categoria === 'xvalue')
    return 'Un `const &` se liga a todo. Por ella se puede leer, y no vaciar.';
  return 'Se liga al objeto que ya hay.';
}

function contarLigadura(ligadura: Ligadura, juicio: Juicio): string {
  const { tipo, conversion } = ligadura;
  const escrita = codigo(escribirTipo(tipo));
  return conversion === null
    ? `${escrita} no se liga. ${porQueNo(ligadura, juicio)}`
    : `${escrita} se liga. ${porQueSi(ligadura, juicio)}`;
}

/** Con todo probado: a cuál de las tres versiones habituales de una función iría a parar. */
function contarEleccion(ligaduras: readonly Ligadura[]): string {
  const elegida = elegidaEntreTres(ligaduras);
  if (elegida === null) return 'Ninguna de las tres versiones habituales de una función la recibiría.';
  const [una, otra, tercera] = ligaduras.map(({ tipo }) => codigo(`f(${escribirTipo(tipo)})`));
  return `Entre ${una ?? ''}, ${otra ?? ''} y ${tercera ?? ''}, la llamada elegiría ${codigo(`f(${escribirTipo(elegida.tipo)})`)}${elegida.conversion === null ? ', y entonces no compilaría: al elegir no se mira que es un campo de bits' : ''}.`;
}

// ─── La máquina ─────────────────────────────────────────────────────────────────────────────────

const idDeReferencia = (posicion: number): IdPieza => `referencia-${posicion + 1}`;
const numeroDeReferencia = (id: IdPieza): number => Number(/^referencia-([1-4])$/u.exec(id)?.[1]) - 1;
const idDeCasilla = (categoria: Categoria): IdPieza => `casilla-${categoria}`;
/** La expresión entera: el sitio del que cuelga su árbol. */
const ENTERA = 'expresion';

const terminada = (estado: Clasificando, estudio: EstudioDeExpresion): boolean =>
  estado.juzgados.length >= ordenDe(estudio).length;

function clasificarNodo(estado: Clasificando, id: IdNodo) {
  const estudio = estudioDe(estado);
  const orden = ordenDe(estudio);
  const nodo = estudio.nodos.find((uno) => uno.id === id);
  if (nodo === undefined) return noProcede('Ahí no hay ninguna expresión que clasificar.');
  const escrito = codigo(textoDe(estudio, nodo));
  if (estado.juzgados.includes(id)) return noProcede(`${escrito} ya está en su casilla.`);
  if (!orden.includes(id)) {
    return noProcede(
      estudio.fallo === null
        ? porQueNoSola(estudio, nodo)
        : `${escrito} no llega a clasificarse, porque algo de dentro no compila.`,
    );
  }
  const falta = orden
    .slice(0, orden.indexOf(id))
    .find((otro) => !estado.juzgados.includes(otro) && dentroDe(estudio, otro, id));
  if (falta !== undefined) {
    const suyo = estudio.nodos.find((uno) => uno.id === falta);
    return noProcede(
      `Antes hay que clasificar ${suyo === undefined ? 'lo de dentro' : codigo(textoDe(estudio, suyo))}, que está dentro.`,
    );
  }
  const juicio = estudio.juicios.get(id);
  const siguiente = { ...estado, juzgados: [...estado.juzgados, id] };
  const acaba = id === estudio.raiz?.id;
  return {
    procede: true,
    estado: siguiente,
    texto: juicio === undefined ? contarFallo(estudio) : contarJuicio(estudio, nodo, juicio),
    tocadas: [
      id,
      ENTERA,
      ...(juicio === undefined ? [] : [idDeCasilla(juicio.categoria)]),
      ...(acaba ? ['decltype', ...ligadurasDe(estudio).map((_, posicion) => idDeReferencia(posicion))] : []),
    ],
  } as const;
}

/** Lo que hay dentro de una expresión y no llega a tener categoría. */
function porQueNoSola(estudio: EstudioDeExpresion, nodo: Expresion): string {
  const escrito = codigo(textoDe(estudio, nodo));
  if (nodo.clase === 'binaria' && nodo.operador === ',')
    return `En ${escrito}, la coma separa argumentos y no es un operador: no hay una expresión que clasificar.`;
  return nodo.clase === 'llaves'
    ? `${escrito} es una lista entre llaves, y una lista no tiene tipo ni categoría.`
    : `${escrito} no se clasifica sola: qué función es lo decide la llamada.`;
}

function dentroDe({ padres }: EstudioDeExpresion, dentro: IdNodo, fuera: IdNodo): boolean {
  for (let actual = padres.get(dentro); actual !== undefined; actual = padres.get(actual))
    if (actual === fuera) return true;
  return false;
}

function probarReferencia(estado: Clasificando, posicion: number) {
  const estudio = estudioDe(estado);
  const ligaduras = ligadurasDe(estudio);
  const juicio = estudio.raiz === null ? undefined : estudio.juicios.get(estudio.raiz.id);
  if (!terminada(estado, estudio))
    return noProcede('Primero hay que saber qué es la expresión entera. Después se prueban las referencias.');
  const ligadura = ligaduras[posicion];
  if (ligadura === undefined || juicio === undefined)
    return noProcede('A esto no se le liga ninguna referencia: no lleva a ningún objeto.');
  if (estado.probadas.includes(posicion))
    return noProcede(`Ya has probado con ${tipoEscrito(ligadura.tipo)}.`);
  const probadas = [...estado.probadas, posicion];
  const todas = probadas.length === ligaduras.length;
  return {
    procede: true,
    estado: { ...estado, probadas },
    texto: `${contarLigadura(ligadura, juicio)}${todas ? ` ${contarEleccion(ligaduras)}` : ''}`,
    tocadas: [idDeReferencia(posicion), ...(todas ? ['llamada'] : [])],
  } as const;
}

function siguiente(estado: Clasificando): IdPieza | null {
  const estudio = estudioDe(estado);
  const nodo = ordenDe(estudio).find((id) => !estado.juzgados.includes(id));
  if (nodo !== undefined) return nodo;
  const posicion = ligadurasDe(estudio).findIndex((_, cual) => !estado.probadas.includes(cual));
  return posicion === -1 ? null : idDeReferencia(posicion);
}

function terminar(estado: Clasificando) {
  const estudio = estudioDe(estado);
  if (siguiente(estado) === null) return noProcede(yaEsta(estudio));
  const ligaduras = ligadurasDe(estudio);
  const orden = ordenDe(estudio);
  const juicio = estudio.raiz === null ? undefined : estudio.juicios.get(estudio.raiz.id);
  const juzgados = [...estado.juzgados, ...orden.filter((id) => !estado.juzgados.includes(id))];
  const faltan = ligaduras.flatMap((_, cual) => (estado.probadas.includes(cual) ? [] : [cual]));
  const final: Clasificando = { ...estado, juzgados, probadas: [...estado.probadas, ...faltan] };
  const texto =
    estudio.raiz === null || juicio === undefined || estudio.fallo !== null
      ? contarFallo(estudio)
      : `${contarJuicio(estudio, estudio.raiz, juicio)}${ligaduras.length === 0 ? '' : ` ${contarEleccion(ligaduras)}`}`;
  return { procede: true, estado: final, texto, tocadas: todasLasPiezas(final) } as const;
}

function yaEsta({ raiz, fallo }: EstudioDeExpresion): string {
  if (raiz === null) return fallo?.mensaje ?? 'Eso no es una expresión.';
  return fallo === null
    ? 'Ya está todo clasificado y probado. Cambia la expresión para empezar otra vez.'
    : 'La expresión no compila, y no se puede seguir. Cámbiala para empezar otra vez.';
}

export const clasificando: Maquina<Clasificando> = {
  aplicar: (estado, accion) => {
    if (accion.tipo === 'terminar') return terminar(estado);
    const pieza = accion.tipo === 'elegir' ? accion.pieza : siguiente(estado);
    if (pieza === null) return noProcede(yaEsta(estudioDe(estado)));
    const posicion = numeroDeReferencia(pieza);
    return Number.isNaN(posicion) ? clasificarNodo(estado, pieza) : probarReferencia(estado, posicion);
  },
  siguiente: (estado) => {
    const pieza = siguiente(estado);
    return pieza === null ? null : { tipo: 'elegir', pieza };
  },
  describir: (accion, estado) => {
    if (accion.tipo === 'terminar') return 'Clasificar todo lo que falta';
    const pieza = accion.tipo === 'elegir' ? accion.pieza : siguiente(estado);
    const estudio = estudioDe(estado);
    const nodo = estudio.nodos.find(({ id }) => id === pieza);
    if (nodo !== undefined) return `Clasificar ${codigo(textoDe(estudio, nodo))}`;
    const ligadura = pieza === null ? undefined : ligadurasDe(estudio)[numeroDeReferencia(pieza)];
    return ligadura === undefined ? 'Seguir clasificando' : `Ligar ${tipoEscrito(ligadura.tipo)}`;
  },
  piezas: (estado) => {
    const estudio = estudioDe(estado);
    const referencias = terminada(estado, estudio) ? ligadurasDe(estudio) : [];
    return [
      ENTERA,
      ...CASILLAS.map(idDeCasilla),
      ...(referencias.length === 0 ? [] : ['decltype']),
      ...referencias.map((_, posicion) => idDeReferencia(posicion)),
      ...(referencias.length > 0 && estado.probadas.length === referencias.length ? ['llamada'] : []),
    ];
  },
  examinar,
};

const todasLasPiezas = (estado: Clasificando): readonly IdPieza[] => [
  ...clasificando.piezas(estado),
  ...estudioDe(estado).nodos.map(({ id }) => id),
];

// ─── Las piezas ─────────────────────────────────────────────────────────────────────────────────

function examinar(estado: Clasificando, id: IdPieza): PiezaViva | null {
  const estudio = estudioDe(estado);
  if (id === ENTERA) return laExpresion(estado, estudio);
  const casilla = CASILLAS.find((categoria) => idDeCasilla(categoria) === id);
  if (casilla !== undefined) return unaCasilla(estado, estudio, casilla);
  const nodo = estudio.nodos.find((uno) => uno.id === id);
  if (nodo !== undefined) return unNodo(estado, estudio, nodo);
  if (!clasificando.piezas(estado).includes(id)) return null;
  const juicio = estudio.raiz === null ? undefined : estudio.juicios.get(estudio.raiz.id);
  if (juicio === undefined || estudio.raiz === null) return null;
  if (id === 'decltype') return elDecltype(estudio, estudio.raiz, juicio);
  const ligaduras = ligadurasDe(estudio);
  if (id === 'llamada') return laLlamada(ligaduras);
  return unaReferencia(estado, ligaduras, juicio, numeroDeReferencia(id));
}

function laExpresion(estado: Clasificando, estudio: EstudioDeExpresion): PiezaViva {
  const { raiz, fallo } = estudio;
  const total = ordenDe(estudio).length;
  return {
    id: ENTERA,
    padre: null,
    nombre: 'La expresión',
    valor: raiz === null ? 'No se puede leer' : `${estado.juzgados.length} de ${total} trozos clasificados`,
    explicacion:
      raiz === null
        ? contarFallo(estudio)
        : `${codigo(estado.expresion)} se clasifica de dentro hacia fuera, porque lo que es cada trozo depende de lo que sean los que contiene.${fallo !== null && terminada(estado, estudio) ? ` ${contarFallo(estudio)}` : ''}`,
    partes: raiz === null ? [] : [raiz.id],
    relaciones: [],
  };
}

function unNodo(estado: Clasificando, estudio: EstudioDeExpresion, nodo: Expresion): PiezaViva {
  const juzgado = estado.juzgados.includes(nodo.id);
  const juicio = juzgado ? estudio.juicios.get(nodo.id) : undefined;
  const seClasifica = ordenDe(estudio).includes(nodo.id);
  const valor =
    juicio === undefined
      ? juzgado
        ? estudio.fallo?.clase === 'limite'
          ? 'La mesa no lo sabe'
          : 'No compila'
        : seClasifica
          ? 'Sin clasificar'
          : 'No se clasifica sola'
      : `${juicio.categoria} de tipo ${tipoEscrito(juicio.tipo)}`;
  const explicacion =
    juicio === undefined
      ? juzgado
        ? contarFallo(estudio)
        : seClasifica
          ? 'Todavía no se han contestado sus dos preguntas.'
          : estudio.fallo === null
            ? porQueNoSola(estudio, nodo)
            : 'Algo de lo que contiene no compila, así que no se llega a clasificar.'
      : `${juicio.porque} Lo dice ${citar(juicio.regla)}. Con \`decltype((…))\` sale ${tipoEscrito(decltypeDe(juicio).conParentesis)}.`;
  return {
    id: nodo.id,
    padre: estudio.padres.get(nodo.id) ?? ENTERA,
    nombre: codigo(textoDe(estudio, nodo)),
    valor,
    explicacion,
    ...(juicio === undefined ? {} : { categoria: 'norma' as const }),
    partes: estudio.nodos.filter(({ id }) => estudio.padres.get(id) === nodo.id).map(({ id }) => id),
    relaciones: [],
  };
}

function unaCasilla(estado: Clasificando, { juicios }: EstudioDeExpresion, categoria: Categoria): PiezaViva {
  const suyos = estado.juzgados.filter((id) => juicios.get(id)?.categoria === categoria);
  const [identidad, vaciar] = RESPUESTAS[categoria];
  const QUE_ES: Readonly<Record<Categoria, string>> = {
    lvalue: 'Lleva a un objeto que alguien puede volver a usar, y por eso nadie lo vacía sin permiso.',
    xvalue: 'Lleva a un objeto que ya existe, con permiso para quedarse con lo que tiene dentro.',
    prvalue:
      'Es un valor, o la manera de hacerlo. Hasta que hace falta un sitio donde ponerlo no hay objeto.',
  };
  return {
    id: idDeCasilla(categoria),
    padre: null,
    nombre: `La casilla de los ${categoria}`,
    valor: suyos.length === 0 ? 'Vacía' : suyos.length === 1 ? '1 expresión' : `${suyos.length} expresiones`,
    explicacion: `¿Tiene identidad? ${siONo(identidad)}. ¿Permite que lo vacíen? ${siONo(vaciar)}. ${QUE_ES[categoria]}`,
    categoria: 'norma',
    partes: [],
    relaciones: suyos.map((hacia) => ({
      tipo: 'describe',
      matiz: 'clasifica',
      hacia,
      explicacion: 'Sus dos respuestas son las de esta casilla.',
    })),
  };
}

function elDecltype(estudio: EstudioDeExpresion, raiz: Expresion, juicio: Juicio): PiezaViva {
  const { sinParentesis, conParentesis } = decltypeDe(juicio);
  const escrito = textoDe(estudio, raiz);
  const distintos = escribirTipo(sinParentesis) !== escribirTipo(conParentesis);
  const como: Readonly<Record<Categoria, string>> = {
    lvalue: 'añade `&` porque es un lvalue',
    xvalue: 'añade `&&` porque es un xvalue',
    prvalue: 'no añade nada porque es un prvalue',
  };
  return {
    id: 'decltype',
    padre: null,
    nombre: codigo(`decltype((${escrito}))`),
    valor: tipoEscrito(conParentesis),
    explicacion: `Con dos paréntesis, \`decltype\` dice el tipo de la expresión y ${como[juicio.categoria]}.${distintos ? ` Con uno solo da ${tipoEscrito(sinParentesis)}, que es como se declaró el nombre.` : ''} Lo dice \`[dcl.type.decltype]\` ¶1.`,
    categoria: 'norma',
    partes: [],
    relaciones: [
      { tipo: 'describe', hacia: raiz.id, explicacion: 'Su categoría se lee en el final de este tipo.' },
    ],
  };
}

function unaReferencia(
  { probadas }: Clasificando,
  ligaduras: readonly Ligadura[],
  juicio: Juicio,
  posicion: number,
): PiezaViva | null {
  const ligadura = ligaduras[posicion];
  if (ligadura === undefined) return null;
  const probada = probadas.includes(posicion);
  return {
    id: idDeReferencia(posicion),
    padre: null,
    nombre: `La referencia ${tipoEscrito(ligadura.tipo)}`,
    valor: probada ? (ligadura.conversion === null ? 'No se liga' : 'Se liga') : 'Sin probar',
    explicacion: probada
      ? `${contarLigadura(ligadura, juicio)} Lo dice \`[dcl.init.ref]\` ¶5.`
      : 'Todavía no se ha intentado ligarla a la expresión.',
    categoria: 'norma',
    partes: [],
    relaciones: [],
  };
}

function laLlamada(ligaduras: readonly Ligadura[]): PiezaViva {
  const elegida = elegidaEntreTres(ligaduras);
  const cual = elegida === null ? -1 : ligaduras.indexOf(elegida);
  return {
    id: 'llamada',
    padre: null,
    nombre: 'La llamada a una función con tres versiones',
    valor: elegida === null ? 'Ninguna la recibe' : codigo(`f(${escribirTipo(elegida.tipo)})`),
    explicacion: `${contarEleccion(ligaduras)} De las que se ligan, un rvalue prefiere \`&&\`, y entre dos \`&\` gana la que no añade \`const\`. Lo dice \`[over.ics.rank]\` ¶3.`,
    categoria: 'norma',
    partes: [],
    relaciones:
      cual === -1
        ? []
        : [
            {
              tipo: 'necesita',
              hacia: idDeReferencia(cual),
              explicacion: 'El parámetro de la versión elegida es esta referencia.',
            },
          ],
  };
}
