/** Los nombres que se pueden usar en una expresión, sacados de las declaraciones de antes. */
import type { Analisis } from './analizador.ts';
import type { DeclaradorCompleto, EspecificadorNombrado, IdNodo } from './arbol.ts';
import { conLoQuePoneElCompilador } from './clases.ts';
import type { Clase, ClaseEscrita, Conocido, Impedimento, Nombres } from './clases.ts';
import type { ClaseDeDeclarado, Declarado, Significado } from './significado.ts';
import { escribirTipo, identidadDe, mismoTipo, SIN_CV } from './tipos.ts';
import type { Nombrado, Tipo } from './tipos.ts';

export interface Entorno {
  /** Las variables y funciones, con todas sus versiones. */
  readonly libres: Nombres;
  /** Cada clase, por lo que la distingue: su nombre o, si no tiene, el sitio en el que se define. */
  readonly clases: ReadonlyMap<string, Clase>;
  /** Los nombres que se le han dado a un tipo con `using` o con `typedef`. */
  readonly alias: ReadonlyMap<string, Tipo>;
}

type Definida = EspecificadorNombrado & { readonly miembros: NonNullable<EspecificadorNombrado['miembros']> };

/** La clase en la que está escrito un nodo, o `null` si está fuera de todas. */
function claseDe(nodo: IdNodo, { nodos, padres }: Analisis): Definida | null {
  for (let actual = padres[nodo] ?? null; actual !== null; actual = padres[actual] ?? null) {
    const suyo = nodos[actual];
    if (suyo?.regla === 'especificador' && suyo.clase === 'nombre' && suyo.miembros !== null)
      return { ...suyo, miembros: suyo.miembros };
  }
  return null;
}

/**
 * Lo que hay en una unión sin nombre, `union { int i; float f; };`, se usa como si fuera de la clase que la
 * contiene ([class.union.anon] ¶1). Aquí se sube hasta ella.
 */
export function claseQueLoUsa(nodo: IdNodo, analisis: Analisis): Definida | null {
  const suya = claseDe(nodo, analisis);
  return suya !== null && seReparte(suya, analisis) ? claseQueLoUsa(suya.id, analisis) : suya;
}

function seReparte({ id, nombre }: Definida, analisis: Analisis): boolean {
  const { nodos, padres } = analisis;
  const sentencia = nodos[padres[id] ?? ''];
  return (
    nombre === '' &&
    sentencia?.regla === 'sentencia' &&
    sentencia.clase === 'declaracion' &&
    sentencia.declaradores.length === 0 &&
    claseDe(id, analisis) !== null
  );
}

function loQueRecibe(
  { lectura }: Declarado,
  { nodos }: Analisis,
): Pick<Conocido, 'obligatorios' | 'conObjeto'> {
  const [capa] = lectura.capas;
  const deTipo = lectura.tipo?.clase === 'funcion' ? lectura.tipo.parametros.length : 0;
  if (capa?.clase !== 'funcion') return { obligatorios: deTipo, conObjeto: false };
  const conValor = capa.parametros.filter(({ nodo }) => {
    const suyo = nodos[nodo];
    return suyo?.regla === 'parametro' && suyo.porDefecto !== null;
  });
  return { obligatorios: deTipo - conValor.length, conObjeto: capa.parametros[0]?.esObjeto ?? false };
}

function borradaAMano({ nombre, que }: Declarado, tipo: Tipo): Impedimento {
  const recibe =
    tipo.clase === 'funcion'
      ? tipo.parametros.map((parametro) => escribirTipo(parametro.tipo)).join(', ')
      : '';
  const cual = `\`${nombre}(${recibe})\``;
  return {
    mensaje:
      que === 'constructor'
        ? `El constructor que toca, ${cual}, está borrado: se declaró con \`= delete\` para que nadie lo use.`
        : `La función que toca, ${cual}, está borrada: se declaró con \`= delete\`. El compilador la elige porque es la que encaja, y solo después mira si se puede usar.`,
    regla: '[dcl.fct.def.delete] ¶2',
  };
}

const completoDe = ({ nodo }: Declarado, { nodos }: Analisis): DeclaradorCompleto | null => {
  const suyo = nodos[nodo];
  return suyo?.regla === 'declarador-completo' ? suyo : null;
};

function conocer(declarado: Declarado, tipo: Tipo, analisis: Analisis): Conocido {
  const { nombre, que, sueltas, enPlantilla, bits } = declarado;
  return {
    nombre,
    que,
    tipo,
    estatico: sueltas.includes('static'),
    mutable: sueltas.includes('mutable'),
    explicito: sueltas.some((palabra) => palabra.startsWith('explicit')),
    enPlantilla,
    ...loQueRecibe(declarado, analisis),
    publico: true,
    // Si los bits no se pueden calcular, por lo menos se sabe que lo es.
    bits: typeof bits === 'string' ? NaN : bits,
    borrada:
      completoDe(declarado, analisis)?.definicion?.forma === 'delete' ? borradaAMano(declarado, tipo) : null,
    dudosa: false,
  };
}

/** Por qué no se puede usar una función aunque sea la que toca: la han borrado, o no es pública. */
export function impedimentoDe(declarado: Declarado, analisis: Analisis): Impedimento | null {
  const { lectura, nodo, nombre } = declarado;
  if (completoDe(declarado, analisis)?.definicion?.forma === 'delete' && lectura.tipo !== null)
    return borradaAMano(declarado, lectura.tipo);
  return esPublico(nodo, analisis)
    ? null
    : noEsPublico(nombre, declarado.que === 'constructor' ? 'un constructor público' : 'público');
}

const noEsPublico = (nombre: string, que: string): Impedimento => ({
  mensaje: `\`${nombre}\` no es ${que}: solo se puede usar desde dentro de su clase.`,
  regla: '[class.access.general] ¶1',
});

/** Si se puede nombrar desde fuera de la clase en la que se escribe. Lo que no es de ninguna, siempre. */
function esPublico(nodo: IdNodo, analisis: Analisis): boolean {
  const clase = claseQueLoUsa(nodo, analisis);
  return clase === null || publicasDe(clase).has(sentenciaDirecta(nodo, clase.id, analisis));
}

/**
 * Por qué no se puede nombrar desde fuera un tipo que una clase guarda dentro: `Pa::tipo`, con `tipo` privado. Vale
 * para un alias, una clase y un `enum`. `null` si se puede. `duda` si depende de quién pregunte: la clase tiene amigos
 * o plantillas propias, o es ella la que no es pública dentro de otra.
 */
export function accesoAlTipo(nodo: IdNodo, nombre: string, analisis: Analisis): Impedimento | 'duda' | null {
  const clase = claseQueLoUsa(nodo, analisis);
  if (clase === null) return null;
  for (let fuera: Definida | null = clase; fuera !== null; fuera = claseQueLoUsa(fuera.id, analisis))
    if (!esPublico(fuera.id, analisis)) return 'duda';
  if (esPublico(nodo, analisis)) return null;
  const preguntaAlguienDeDentro = clase.miembros.some(
    (uno) =>
      uno.clase === 'plantilla' ||
      (uno.clase === 'declaracion' &&
        uno.especificadores.some((suyo) => suyo.clase === 'suelto' && suyo.palabra === 'friend')),
  );
  return preguntaAlguienDeDentro ? 'duda' : noEsPublico(nombre, 'público');
}

export function entornoDe(analisis: Analisis, { declarados }: Pick<Significado, 'declarados'>): Entorno {
  const libres = new Map<string, readonly Conocido[]>();
  const alias = new Map<string, Tipo>();
  const porClase = new Map<IdNodo, Declarado[]>();
  for (const declarado of declarados) {
    const { nombre, que, lectura, ruta } = declarado;
    const { tipo } = lectura;
    if (que === 'alias') {
      if (tipo !== null) alias.set(`${ruta}${nombre}`, tipo);
    } else if (que === 'variable' || que === 'funcion') {
      if (tipo !== null) anadir(libres, conocer(declarado, tipo, analisis));
    } else {
      // Lo que se define fuera de su clase, como `int S::t;`, ya se declaró dentro.
      const suya = claseQueLoUsa(declarado.nodo, analisis);
      if (suya !== null) porClase.set(suya.id, [...(porClase.get(suya.id) ?? []), declarado]);
    }
  }
  const escritas = new Map<string, ClaseEscrita>();
  for (const { especificador, declarados: suyos } of clasesDe(porClase, analisis)) {
    const escrita = escribirClase(especificador, suyos, analisis);
    escritas.set(identidadDe(escrita.tipo), escrita);
  }
  return { libres, clases: conLoQuePoneElCompilador(escritas), alias };
}

/** Declarar otra vez la misma función no añade otra versión. */
function anadir(nombres: Map<string, readonly Conocido[]>, nuevo: Conocido): void {
  const anteriores = nombres.get(nuevo.nombre) ?? [];
  if (!anteriores.some((otro) => mismoTipo(otro.tipo, nuevo.tipo)))
    nombres.set(nuevo.nombre, [...anteriores, nuevo]);
}

/** Todas las clases definidas en el texto, también las que no tienen nada dentro. */
function clasesDe(
  porClase: ReadonlyMap<IdNodo, readonly Declarado[]>,
  { nodos }: Analisis,
): readonly { readonly especificador: Definida; readonly declarados: readonly Declarado[] }[] {
  return Object.values(nodos).flatMap((nodo) =>
    nodo.regla === 'especificador' && nodo.clase === 'nombre' && nodo.miembros !== null
      ? [{ especificador: { ...nodo, miembros: nodo.miembros }, declarados: porClase.get(nodo.id) ?? [] }]
      : [],
  );
}

/** El tipo de una clase, con el nombre de las que la contienen delante: `EX::IN`. */
function tipoDeClase(especificador: Definida, analisis: Analisis): Nombrado {
  const llamar = ({ nombre }: Definida) => (nombre === '' ? '(sin nombre)' : nombre);
  let nombre = llamar(especificador);
  for (let fuera = claseDe(especificador.id, analisis); fuera !== null; fuera = claseDe(fuera.id, analisis))
    nombre = `${llamar(fuera)}::${nombre}`;
  const { id, clave } = especificador;
  const suyo: Nombrado = { clase: 'nombrado', nombre, clave, completo: true, cv: SIN_CV };
  return especificador.nombre === '' ? { ...suyo, definidaEn: id } : suyo;
}

function escribirClase(
  especificador: Definida,
  declarados: readonly Declarado[],
  analisis: Analisis,
): ClaseEscrita {
  const publicas = publicasDe(especificador);
  const deOficio = new Set<Conocido>();
  const suyos = declarados.flatMap((declarado) => {
    const { tipo } = declarado.lectura;
    if (tipo === null) return [];
    const publico = publicas.has(sentenciaDirecta(declarado.nodo, especificador.id, analisis));
    const conocido = { ...conocer(declarado, tipo, analisis), publico };
    const completo = completoDe(declarado, analisis);
    if (completo?.definicion?.forma === 'default') deOficio.add(conocido);
    return [{ conocido, conValor: (completo?.inicializador ?? null) !== null }];
  });
  const de = (...cuales: readonly ClaseDeDeclarado[]) =>
    suyos.flatMap(({ conocido }) => (cuales.includes(conocido.que) ? [conocido] : []));
  const constructores = de('constructor');
  const miembros = new Map<string, readonly Conocido[]>();
  for (const conocido of de('miembro', 'metodo', 'destructor')) anadir(miembros, conocido);
  const datos = suyos.filter(({ conocido: { que, estatico } }) => que === 'miembro' && !estatico);
  const conVirtual = declarados.some(({ sueltas }) => sueltas.includes('virtual'));
  return {
    tipo: tipoDeClase(especificador, analisis),
    miembros,
    constructores,
    deOficio,
    datos,
    bases: especificador.bases,
    esUnion: especificador.clave === 'union',
    conSinNombre: declarados.some(({ nodo }) => claseDe(nodo, analisis)?.id !== especificador.id),
    // Desde C++20, basta declarar un constructor para dejar de serlo ([dcl.init.aggr] ¶1).
    esAgregado: constructores.length === 0 && !conVirtual && datos.every(({ conocido }) => conocido.publico),
    abstracta: declarados.some((uno) => completoDe(uno, analisis)?.definicion?.forma === 'pura'),
  };
}

/** Las sentencias de una clase que se pueden nombrar desde fuera ([class.access.general] ¶3). */
function publicasDe({ clave, miembros }: Definida): ReadonlySet<IdNodo> {
  let abierto = clave !== 'class';
  const publicas = new Set<IdNodo>();
  for (const miembro of miembros) {
    if (miembro.clase === 'etiqueta') abierto = miembro.palabra.startsWith('public');
    else if (abierto) publicas.add(miembro.id);
  }
  return publicas;
}

/** La sentencia de la clase en la que está un nodo, aunque él esté dentro de una unión sin nombre. */
function sentenciaDirecta(nodo: IdNodo, clase: IdNodo, { padres }: Pick<Analisis, 'padres'>): IdNodo {
  const padre = padres[nodo] ?? null;
  return padre === null || padre === clase ? nodo : sentenciaDirecta(padre, clase, { padres });
}
