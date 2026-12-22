/** Cómo se cuenta cada paso del analizador y qué es cada nodo del árbol. */
import type { Paso } from '../comun/analizador.ts';
import type { Declarador, Especificador, EspecificadorNombrado, Nodo } from '../comun/arbol.ts';
import { textoDe } from '../comun/frase.ts';
import { nombreDeLaBiblioteca } from '../comun/biblioteca.ts';
import type { Estudio } from './estudio.ts';
import { codigo } from './modelo.ts';

const trozo = (texto: string, { desde, hasta }: { readonly desde: number; readonly hasta: number }): string =>
  codigo(texto.slice(desde, hasta));

export function contarPaso(estudio: Estudio, numero: number): string {
  const { analisis } = estudio;
  const paso = analisis.pasos[numero];
  if (paso === undefined) return 'No queda nada por leer.';
  const nodo = paso.nodo === null ? undefined : analisis.nodos[paso.nodo];
  const leido = codigo(textoDelPaso(estudio, paso));
  switch (paso.clase) {
    case 'especificador':
      return nodo?.regla === 'especificador' ? contarEspecificador(nodo, estudio) : `Lee ${leido}.`;
    case 'abre-grupo':
      return 'Lee `(` cuando esperaba el nombre: este paréntesis agrupa. Lo de dentro se aplicará antes que lo de fuera.';
    case 'prefijo':
      return `Lee ${leido} y lo deja pendiente. Aún no sabe qué hay a la derecha del nombre, y eso va antes.`;
    case 'nombre':
      if (esNombreNuevo(estudio, paso)) return `Lee el nombre nuevo, ${leido}.`;
      return estaEnParametro(estudio, paso)
        ? `Encuentra el nombre del parámetro, ${leido}. Es para quien escribe la función: no entra en el tipo.`
        : `Encuentra el nombre que se declara, ${leido}. Desde aquí se lee hacia fuera.`;
    case 'hueco':
      return estaEnParametro(estudio, paso)
        ? 'El parámetro no lleva nombre. Se lee igual, empezando por el hueco donde iría.'
        : 'Aquí no se declara ninguna variable. El tipo se lee igual, empezando por el hueco donde iría el nombre.';
    case 'abre-parametros':
      return `Hay un \`(\` detrás de lo que ya tenía, así que es una función.${loQueSeSabe(estudio, numero)} Ahora vienen sus parámetros.`;
    case 'separador':
      return 'Lee la coma: viene otro parámetro.';
    case 'otro-nombre':
      return 'Lee la coma: viene otro nombre, con sus propios `*` y sus propios corchetes. Del anterior solo hereda el tipo base.';
    case 'cierra-parametros':
      return `Lee ${leido}: la lista de parámetros está completa.${loQueSeSabe(estudio, numero)}`;
    case 'retorno-final':
      return 'Lee `->`: lo que devuelve la función está escrito aquí, detrás de sus parámetros.';
    case 'array':
      return `Lee ${leido} pegado a lo que ya tenía y lo aplica en el acto.${loQueSeSabe(estudio, numero)}`;
    case 'aplica-prefijo':
      return `A la derecha ya no hay nada que vaya antes, así que aplica ${prefijoDe(nodo, estudio)} que estaba pendiente.${loQueSeSabe(estudio, numero)}`;
    case 'cierra-grupo':
      return 'Lee `)`: lo de dentro del paréntesis ya está leído, y ahora toca lo de fuera.';
    case 'fin-de-declarador':
      return contarFinDeDeclarador(estudio, numero, nodo);
    case 'inicializador':
      return `Lee ${leido}, el valor inicial.`;
    case 'bits':
      return `Lee ${leido}: es un campo de bits, y ese número es cuántos ocupa. No entra en el tipo.`;
    case 'definicion':
      return nodo?.regla === 'definicion' && nodo.forma === 'cuerpo'
        ? 'Se salta el cuerpo de la función: para saber su tipo no hace falta.'
        : `Lee ${leido}: dice qué pasa con la definición de la función, y no cambia su tipo.`;
    case 'requisito':
      return `Lee ${leido}: la condición que tienen que cumplir los tipos.`;
    case 'fin-de-sentencia':
      return 'Lee `;` y da la sentencia por terminada.';
    case 'expresion':
      return contarExpresion(nodo, estudio);
    case 'alias':
      return `Lee ${leido}: lo que viene es un nombre nuevo.`;
    case 'tipo-de-alias':
      return `Lee ${leido}. Lo que hay detrás es lo que ese nombre va a significar.`;
    case 'plantilla':
      return 'Lee `template <`: lo que se declare dependerá de los parámetros que vienen ahora.';
    case 'parametro-de-plantilla':
      return `Lee ${leido}, un parámetro de la plantilla. Desde aquí ese nombre se conoce.`;
    case 'cierra-plantilla':
      return 'Lee `>` y cierra los parámetros de la plantilla.';
    case 'abre-clase':
      return `Lee ${leido}: dentro de las llaves vienen los miembros de la clase.`;
    case 'cierra-clase':
      return 'Lee `}`: la clase está completa, y desde aquí se pueden declarar objetos suyos.';
    case 'etiqueta':
      return `Lee ${leido}. No declara ningún nombre.`;
    case 'error':
      return `Aquí se para. ${analisis.fallos.get(numero)?.mensaje ?? ''}`;
  }
}

/** Lo que ya se puede decir del nombre después de este paso, si el paso ha añadido algo. */
function loQueSeSabe({ nombres }: Estudio, numero: number): string {
  const suyo = nombres.find(({ frase }) => frase.some(({ paso, orden }) => paso === numero && orden > 0));
  if (suyo === undefined || suyo.pasoDelTipo <= numero) return '';
  return ` Ya se sabe que ${textoDe(suyo.frase.filter(({ paso }) => paso <= numero)).trimEnd()}…`;
}

function estaEnParametro({ analisis }: Estudio, { nodo }: Paso): boolean {
  for (let actual = nodo; actual !== null; actual = analisis.padres[actual] ?? null) {
    if (analisis.nodos[actual]?.regla === 'parametro') return true;
  }
  return false;
}

/** ¿Es el nombre de un `using` o de un `concept`? Desde él no se lee hacia fuera: lo que significa va detrás. */
function esNombreNuevo({ analisis }: Estudio, { nodo }: Paso): boolean {
  const padre = analisis.padres[nodo ?? ''] ?? '';
  const pasoDelPadre = analisis.pasos[analisis.momentos[padre]?.abre ?? -1];
  return pasoDelPadre?.clase === 'alias';
}

export function textoDelPaso({ analisis }: Estudio, { simbolos }: Paso): string {
  const primero = analisis.simbolos[simbolos[0] ?? -1];
  const ultimo = analisis.simbolos[simbolos.at(-1) ?? -1];
  return primero === undefined || ultimo === undefined
    ? ''
    : analisis.texto.slice(primero.desde, ultimo.hasta);
}

function prefijoDe(nodo: Nodo | undefined, { analisis }: Estudio): string {
  if (nodo === undefined) return 'el prefijo';
  const propios = nodo.simbolos.map((indice) => analisis.simbolos[indice]);
  const desde = propios[0]?.desde ?? nodo.desde;
  return `el ${codigo(analisis.texto.slice(desde, propios.at(-1)?.hasta ?? desde))}`;
}

function contarFinDeDeclarador(
  { nombres, analisis, parametros }: Estudio,
  numero: number,
  nodo: Nodo | undefined,
): string {
  const suyo = nombres.find(({ pasoDelTipo }) => pasoDelTipo === numero);
  if (suyo !== undefined) {
    const { base } = suyo.declarado.lectura;
    const final =
      base.nodos.length === 0
        ? 'No queda nada más'
        : `Solo queda el tipo base, ${codigo(base.escrito || 'ninguno')}`;
    return `${final}. ${textoDe(suyo.frase)}.`;
  }
  if (nodo?.regla === 'parametro') {
    // Su valor por omisión, si lo tiene, viene después.
    const escrito = trozo(analisis.texto, {
      desde: nodo.desde,
      hasta: Math.max(nodo.declarador.hasta, ...nodo.especificadores.map(({ hasta }) => hasta)),
    });
    return `El parámetro ${escrito} es ${parametros.get(nodo.id) ?? 'de un tipo que no se entiende'}.`;
  }
  return nodo === undefined ? 'Con esto ya está leído.' : `Ya está leído ${trozo(analisis.texto, nodo)}.`;
}

function contarExpresion(nodo: Nodo | undefined, estudio: Estudio): string {
  if (nodo?.regla !== 'sentencia' || nodo.clase !== 'expresion') return 'Lee una expresión.';
  const { expresion } = nodo;
  const escrita = trozo(estudio.analisis.texto, expresion);
  if (
    expresion.clase === 'binaria' &&
    expresion.izquierda.clase === 'nombre' &&
    ['*', '&', '&&'].includes(expresion.operador)
  ) {
    const { nombre } = expresion.izquierda;
    const hace = {
      '*': 'multiplica',
      '&': 'junta los bits de los dos',
      '&&': 'pregunta si los dos son ciertos',
    };
    const operador = expresion.operador === '*' ? '*' : expresion.operador === '&' ? '&' : '&&';
    return `Lee ${escrita}. Aquí ${codigo(nombre)} es una variable, no un tipo, así que \`${operador}\` ${hace[operador]} y no se declara nada.`;
  }
  return `Lee ${escrita}: es una expresión y no declara nada.`;
}

const HABLAN_DEL_NOMBRE: Readonly<Record<string, string>> = {
  static: 'dice cuánto vive o desde dónde se ve lo que se declara',
  extern: 'dice que la definición puede estar en otro archivo',
  thread_local: 'da a cada hilo el suyo',
  mutable: 'deja cambiar ese miembro aunque el objeto sea `const`',
  typedef: 'hace que el nombre sea otra manera de escribir el tipo, y no una variable',
  inline: 'permite que la definición esté repetida en varios archivos',
  virtual: 'deja que una clase derivada ponga su propia versión',
  explicit: 'impide que el constructor se use sin escribirlo',
  consteval: 'obliga a calcularla al compilar',
  constinit: 'exige que su valor inicial se calcule al compilar',
  friend: 'da permiso para ver lo privado de la clase',
  auto: 'dice que la variable vive mientras dura su bloque, y eso ya pasaba sin ponerlo',
  register: 'pide que la variable esté a mano, y prohíbe tomar su dirección',
  _Noreturn: 'promete que la función no vuelve a quien la llamó',
};

function contarEspecificador(nodo: Especificador, estudio: Estudio): string {
  const { texto } = estudio.analisis;
  const escrito = trozo(texto, nodo);
  switch (nodo.clase) {
    case 'tipo':
      return `Lee ${escrito}. Es parte del tipo base, que se queda esperando: se aplica el último.`;
    case 'calificador':
      return `Lee ${escrito} entre los especificadores: califica al tipo base, da igual que esté delante o detrás de él.`;
    case 'almacenamiento':
    case 'suelto': {
      const deOtroLenguaje = nodo.palabra.startsWith('extern "')
        ? 'hace que el enlazador busque el nombre como lo escribe C, sin los tipos de los parámetros'
        : 'habla del nombre';
      if (nodo.palabra === 'constexpr')
        return `Lee ${escrito}: su valor se puede calcular al compilar. Si es una variable, además la hace \`const\`.`;
      return `Lee ${escrito}: ${HABLAN_DEL_NOMBRE[nodo.palabra] ?? deOtroLenguaje}. No entra en el tipo.`;
    }
    case 'nombre':
      if (nodo.clave !== null) return contarClase(nodo, escrito, estudio);
      if (nodo.dependiente)
        return `Lee ${escrito}: \`typename\` avisa de que ese nombre, que depende de la plantilla, es un tipo.`;
      return contarNombreDeTipo(nodo, escrito, estudio);
    case 'marcador':
      return `Lee ${escrito}: el tipo base lo pondrá el compilador.`;
    case 'decltype':
      if (nodo.tipo === null) return `Lee ${escrito}: el tipo base es el que tenga esa expresión.`;
      return nodo.palabra === '_Atomic'
        ? `Lee ${escrito}: el tipo base es la versión atómica del que hay entre los paréntesis.`
        : `Lee ${escrito}: el tipo base es el que hay entre los paréntesis.`;
    case 'atributo':
      return `Lee ${escrito}, un atributo. No cambia el tipo.`;
  }
}

/** `struct S`, `union U { … }`, `enum E`: se define, se anuncia o se usa. */
function contarClase(nodo: EspecificadorNombrado, escrito: string, { analisis }: Estudio): string {
  const { nombre, clave, miembros, enumeradores, id } = nodo;
  if (miembros !== null) {
    if (nombre === '')
      return 'La clase está definida. No tiene nombre, así que solo sirve para lo que se declare aquí.';
    return analisis.lenguaje === 'c'
      ? `La clase está definida: \`${clave ?? ''} ${nombre}\` ya es un tipo completo.`
      : `Con la clase ${codigo(nombre)} definida, ese nombre ya es un tipo completo.`;
  }
  if (enumeradores !== null) return `Lee ${escrito}: define un tipo y los nombres de sus valores.`;
  const sentencia = analisis.nodos[analisis.padres[id] ?? ''];
  const seAnuncia =
    sentencia?.regla === 'sentencia' &&
    sentencia.clase === 'declaracion' &&
    sentencia.declaradores.length === 0;
  const que = clave === 'enum' ? 'un `enum`' : 'una clase';
  return seAnuncia
    ? `Lee ${escrito}: anuncia que hay ${que} con ese nombre, y deja su definición para otro sitio.`
    : `Lee ${escrito}: el nombre de ${que}, que hace de tipo base.`;
}

function contarNombreDeTipo(
  nodo: EspecificadorNombrado,
  escrito: string,
  { analisis, errores }: Estudio,
): string {
  const { nodos, lenguaje, sentencias } = analisis;
  const sinDeclarar = errores.some(
    ({ regla, desde, hasta }) => regla === null && desde === nodo.desde && hasta === nodo.hasta,
  );
  if (sinDeclarar) {
    return `Lee ${escrito}, que nadie ha declarado. Detrás viene otro nombre, así que lo toma por un tipo y avisa.`;
  }
  const sinLosArgumentos = nodo.nombre.replace(/<.*/su, '');
  if (nombreDeLaBiblioteca(sinLosArgumentos, lenguaje) !== null) {
    return `Lee ${escrito}, un tipo de la biblioteca estándar, que hace de tipo base.`;
  }
  const conUsing = sentencias.some((uno) => uno.clase === 'etiqueta' && uno.palabra.startsWith('using'));
  if (conUsing && nombreDeLaBiblioteca(`std::${sinLosArgumentos}`, lenguaje) !== null) {
    return `Lee ${escrito}, un tipo de la biblioteca estándar que se ve sin \`std::\` por el \`using\` de arriba.`;
  }
  const dePlantilla = Object.values(nodos).some(
    (uno) => uno.regla === 'parametro-de-plantilla' && uno.nombre === nodo.nombre,
  );
  if (dePlantilla) return `Lee ${escrito}, el parámetro de la plantilla, que hace de tipo base.`;
  return nodos[analisis.padres[nodo.id] ?? '']?.regla === 'sentencia'
    ? `Lee ${escrito}. Más arriba se declaró como un tipo, así que lo que empieza aquí es una declaración.`
    : `Lee ${escrito}, que más arriba se declaró como un tipo: hace de tipo base.`;
}

interface Contado {
  readonly nombre: string;
  readonly explicacion: string;
}

const contado = (nombre: string, explicacion: string): Contado => ({ nombre, explicacion });

function contarDeclarador(nodo: Declarador): Contado {
  switch (nodo.forma) {
    case 'nombre':
      return contado('Nombre', 'Lo que se declara. Todo lo demás se lee a partir de él, hacia fuera.');
    case 'hueco':
      return contado('Hueco', 'El sitio del nombre en un tipo que no tiene nombre.');
    case 'parentesis':
      return contado(
        'Grupo',
        'Unos paréntesis que solo agrupan: hacen que lo de dentro llegue al nombre antes que lo de fuera.',
      );
    case 'puntero':
      return contado(
        'Puntero',
        'Un `*` con sus calificadores. Envuelve a lo que tiene a su derecha y se aplica después que ello.',
      );
    case 'referencia':
      return contado(
        'Referencia',
        'Un `&` o un `&&`. Envuelve a lo que tiene a su derecha y se aplica después que ello.',
      );
    case 'miembro':
      return contado(
        'Puntero a miembro',
        `Un puntero que dice qué miembro, y no dónde: hace falta un objeto de ${codigo(nodo.clase)} para usarlo.`,
      );
    case 'array':
      return contado(
        'Array',
        'Unos corchetes. Se pegan a lo que tienen a su izquierda antes que cualquier `*`.',
      );
    case 'funcion':
      return contado(
        'Función',
        'Unos paréntesis con parámetros. Se pegan a lo que tienen a su izquierda antes que cualquier `*`.',
      );
  }
}

function contarClaseDeEspecificador({ clase }: Especificador): Contado {
  switch (clase) {
    case 'tipo':
    case 'nombre':
    case 'marcador':
    case 'decltype':
      return contado(
        'Tipo base',
        'El tipo en el que acaba la lectura. Vale para todos los nombres de la declaración.',
      );
    case 'calificador':
      return contado('Calificador', 'Califica al tipo base, tanto si va delante como si va detrás de él.');
    case 'almacenamiento':
    case 'suelto':
      return contado('Especificador', 'Habla de los nombres que se declaran, y no de su tipo.');
    case 'atributo':
      return contado('Atributo', 'Un aviso para el compilador. No cambia el tipo.');
  }
}

/** El nombre de un nodo y qué hace ahí. */
export function contarNodo(nodo: Nodo, texto: string): Contado {
  switch (nodo.regla) {
    case 'expresion':
      return contado('Expresión', 'Un valor: el tamaño de un array, un valor inicial o una cuenta.');
    case 'especificador':
      return contarClaseDeEspecificador(nodo);
    case 'enumerador':
      return contado(
        'Enumerador',
        'Uno de los valores con nombre de un `enum`. Si no dice cuánto vale, vale uno más que el anterior, y el primero, 0.',
      );
    case 'declarador':
      return contarDeclarador(nodo);
    case 'parametro':
      return contado(
        'Parámetro',
        'Una declaración pequeña dentro de otra, con su tipo base, su declarador y a veces su nombre.',
      );
    case 'id-de-tipo':
      return contado('Tipo sin nombre', 'Una declaración a la que se le ha quitado el nombre.');
    case 'inicializador':
      return contado('Valor inicial', 'Lo que vale al nacer. No forma parte del tipo.');
    case 'definicion':
      return contado(
        'Definición',
        'El cuerpo de la función o lo que se dice de él. No forma parte del tipo.',
      );
    case 'declarador-completo':
      return contado(
        'Declarador completo',
        'Un nombre con todas sus capas y, si lo tiene, su valor inicial.',
      );
    case 'parametro-de-plantilla':
      return contado('Parámetro de plantilla', 'Un tipo o un valor que se decidirá al usar la plantilla.');
    case 'requisito':
      return contado('Requisito', 'Una de las cosas que pide un `requires`: tiene que compilar.');
    case 'sentencia':
      return contado(
        nodo.clase === 'expresion'
          ? 'Sentencia de expresión'
          : nodo.clase === 'plantilla'
            ? 'Plantilla'
            : nodo.clase === 'alias'
              ? 'Alias'
              : nodo.clase === 'guia'
                ? 'Guía de deducción'
                : 'Declaración',
        nodo.clase === 'expresion'
          ? 'Hace una cuenta y tira el resultado. No declara nada.'
          : `Una sentencia completa: ${trozo(texto, nodo)}.`,
      );
  }
}
