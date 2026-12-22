/**
 * Lo que una plantilla exige a sus argumentos: conceptos, `requires` y lo que hay dentro. Una condición es un
 * árbol, y cada rama se contesta por separado. Así se puede señalar cuál es la que no se cumple.
 *
 * N4950 [temp.constr] y [expr.prim.req].
 */
import type { Analisis } from './analizador.ts';
import type { Expresion, Requisito } from './arbol.ts';
import { decltypeDe } from './categorias.ts';
import { desglosar, deTipo, escribirValor } from './huecos.ts';
import type { Valor, Valores } from './huecos.ts';
import { preguntar } from './rasgos.ts';
import { huecoDe } from './taller.ts';
import type { Pedido, Taller } from './taller.ts';

export type EstadoDeCondicion = 'cumple' | 'falla' | 'sin-mirar' | 'no-se-sabe';

export interface Condicion {
  /** Cómo se junta con las demás: `y` y `o` son `&&` y `||`; `concepto` se abre en su definición. */
  readonly clase: 'y' | 'o' | 'concepto' | 'requiere' | 'requisito' | 'suelta';
  /** Tal como se escribió: «std::integral<T>». */
  readonly texto: string;
  readonly estado: EstadoDeCondicion;
  readonly porque: string;
  readonly regla: string | null;
  readonly dentro: readonly Condicion[];
}

interface Donde {
  readonly taller: Taller;
  readonly valores: Valores;
  readonly analisis: Analisis;
  /** Los nombres que ha declarado el `requires (T a, T b)` de fuera. */
  readonly pedidos: readonly Pedido[];
  /** Cuántos conceptos se han abierto ya, para no abrir uno dentro de sí mismo. */
  readonly hondura: number;
}

const HONDURA = 12;

const suelto = (texto: string): string => texto.replace(/\s+/gu, ' ').trim();
const enTexto = ({ analisis }: Donde, { desde, hasta }: { desde: number; hasta: number }): string =>
  suelto(analisis.texto.slice(desde, hasta));

const NO_SE_SABE = 'Esta mesa no sabe comprobarlo.';

const segun = (cumple: boolean | null): EstadoDeCondicion =>
  cumple === null ? 'no-se-sabe' : cumple ? 'cumple' : 'falla';

/** Contesta una condición con los huecos ya rellenos. */
export function comprobar(expresion: Expresion, donde: Omit<Donde, 'pedidos' | 'hondura'>): Condicion {
  return contestar(expresion, { ...donde, pedidos: [], hondura: 0 });
}

function contestar(expresion: Expresion, donde: Donde): Condicion {
  const texto = enTexto(donde, expresion);
  switch (expresion.clase) {
    case 'parentesis':
      return { ...contestar(expresion.dentro, donde), texto };
    case 'binaria':
      if (expresion.operador === '&&' || expresion.operador === '||')
        return juntar(expresion.operador, texto, expresion.izquierda, expresion.derecha, donde);
      return porCuenta(texto, donde);
    case 'nombre':
      return conNombre(expresion.nombre, donde);
    case 'unaria': {
      if (expresion.operador !== '!') return porCuenta(texto, donde);
      const dentro = contestar(expresion.operando, donde);
      const estado = {
        cumple: 'falla',
        falla: 'cumple',
        'sin-mirar': 'sin-mirar',
        'no-se-sabe': 'no-se-sabe',
      } as const;
      return {
        clase: 'suelta',
        texto,
        estado: estado[dentro.estado],
        porque: `Es lo contrario de \`${dentro.texto}\`. ${dentro.porque}`,
        regla: '[expr.unary.op] ¶9',
        dentro: [dentro],
      };
    }
    case 'requiere':
      return requerir(expresion, texto, donde);
    case 'literal':
      return {
        clase: 'suelta',
        texto,
        estado: segun(texto === 'true' ? true : texto === 'false' ? false : null),
        porque: `Está escrito: \`${texto}\`.`,
        regla: null,
        dentro: [],
      };
    case 'acceso':
    case 'condicional':
    case 'construccion':
    case 'de-tipo':
    case 'designada':
    case 'indice':
    case 'llamada':
    case 'llaves':
    case 'molde':
    case 'opaca':
    case 'sufija':
      return porCuenta(texto, donde);
  }
}

/** `&&` y `||`. La segunda parte solo se mira si con la primera no basta ([temp.constr.op] ¶2 y ¶3). */
function juntar(
  operador: '&&' | '||',
  texto: string,
  izquierda: Expresion,
  derecha: Expresion,
  donde: Donde,
): Condicion {
  const esY = operador === '&&';
  const primera = contestar(izquierda, donde);
  const basta = primera.estado === (esY ? 'falla' : 'cumple');
  const segunda: Condicion = basta
    ? sinMirar(derecha, donde, esY ? 'La primera ya ha fallado.' : 'Con la primera basta.')
    : contestar(derecha, donde);
  const estado = basta
    ? primera.estado
    : primera.estado === 'no-se-sabe' && segunda.estado !== (esY ? 'falla' : 'cumple')
      ? 'no-se-sabe'
      : segunda.estado;
  const porque = esY ? 'Tienen que cumplirse las dos.' : 'Basta con que se cumpla una de las dos.';
  return {
    clase: esY ? 'y' : 'o',
    texto,
    estado,
    porque,
    regla: esY ? '[temp.constr.op] ¶2' : '[temp.constr.op] ¶3',
    dentro: [primera, segunda],
  };
}

const sinMirar = (expresion: Expresion, donde: Donde, porque: string): Condicion => ({
  clase: 'suelta',
  texto: enTexto(donde, expresion),
  estado: 'sin-mirar',
  porque: `${porque} Esta no llega a mirarse.`,
  regla: null,
  dentro: [],
});

/** Una condición que es una cuenta con constantes, como `sizeof(T) == 8`. */
function porCuenta(texto: string, donde: Donde): Condicion {
  const cierta = donde.taller.esCierto(donde.valores, texto);
  return {
    clase: 'suelta',
    texto,
    estado: segun(cierta),
    porque:
      cierta === null ? NO_SE_SABE : `Con ${conQue(donde.valores)}, ${cierta ? 'es cierto' : 'es falso'}.`,
    regla: '[temp.constr.atomic] ¶3',
    dentro: [],
  };
}

/** «`T = int`», para decir con qué se ha mirado. */
export function conQue(valores: Valores): string {
  const partes = [...valores].map(([nombre, valor]) => `\`${nombre} = ${escribirValor(valor)}\``);
  return partes.length === 0 ? 'lo que hay' : partes.join(' y ');
}

/** `Suma<T>`, `std::integral<T>` o `std::is_pointer_v<T>`. */
function conNombre(nombre: string, donde: Donde): Condicion {
  const partes = desglosar(nombre);
  const cual = partes?.plantilla ?? nombre;
  const argumentos = (partes?.argumentos ?? []).map((texto) => donde.taller.valorDe(texto, donde.valores));
  const leidos = argumentos.flatMap((uno) => (uno === null ? [] : [uno]));
  if (partes === null) return porCuenta(nombre, donde);
  if (leidos.length < argumentos.length)
    return {
      clase: 'concepto',
      texto: nombre,
      estado: 'falla',
      porque: `Con ${conQue(donde.valores)}, alguno de esos tipos no existe.`,
      regla: '[temp.constr.atomic] ¶3',
      dentro: [],
    };
  return exigir(cual, leidos, nombre, donde);
}

/** Un concepto con sus argumentos ya leídos. */
export function exigir(
  concepto: string,
  argumentos: readonly Valor[],
  texto: string,
  donde: Omit<Donde, 'pedidos' | 'hondura'> & Partial<Donde>,
): Condicion {
  const respondido = preguntar(concepto, argumentos);
  if (respondido !== null)
    return {
      clase: 'suelta',
      texto,
      estado: segun(respondido.cumple),
      porque: respondido.porque,
      regla: concepto.endsWith('_v') ? '[meta.unary]' : '[concepts.lang]',
      dentro: [],
    };
  const hondura = donde.hondura ?? 0;
  const definicion = definicionDe(concepto, donde.taller.analisis);
  const base = { clase: 'concepto', texto, regla: '[temp.constr.normal] ¶1' } as const;
  if (definicion === null || hondura >= HONDURA)
    return { ...base, estado: 'no-se-sabe', porque: NO_SE_SABE, dentro: [] };
  const { texto: programa } = donde.taller.analisis;
  const valores = donde.taller.repartir(
    definicion.parametros.map((uno) => huecoDe(uno, programa, false)),
    argumentos.map(escribirValor),
  );
  if (valores === null) return { ...base, estado: 'no-se-sabe', porque: NO_SE_SABE, dentro: [] };
  const dentro = contestar(definicion.restriccion, {
    taller: donde.taller,
    analisis: donde.taller.analisis,
    valores,
    pedidos: [],
    hondura: hondura + 1,
  });
  return {
    ...base,
    estado: dentro.estado,
    porque: `\`${concepto}\` pide \`${dentro.texto}\`, aquí con ${conQue(valores)}.`,
    dentro: [dentro],
  };
}

function definicionDe(concepto: string, { sentencias }: Analisis) {
  for (const sentencia of sentencias) {
    if (sentencia.clase !== 'plantilla' || sentencia.declaracion.clase !== 'concepto') continue;
    const { nombre, restriccion } = sentencia.declaracion;
    if (nombre.nombre === concepto) return { parametros: sentencia.parametros, restriccion };
  }
  return null;
}

// ─── Lo que hay dentro de un `requires { … }` ───────────────────────────────────────────────────

function requerir(
  { parametros, requisitos }: Extract<Expresion, { clase: 'requiere' }>,
  texto: string,
  donde: Donde,
): Condicion {
  const base = { clase: 'requiere', texto, regla: '[expr.prim.req.general] ¶5' } as const;
  const escritos = parametros.map((uno) => enTexto(donde, uno)).join(', ');
  const pedidos = donde.taller.pedidos(donde.valores, escritos);
  if (pedidos === null) return { ...base, estado: 'no-se-sabe', porque: NO_SE_SABE, dentro: [] };
  if ('fallo' in pedidos)
    return {
      ...base,
      estado: 'falla',
      porque: `Con ${conQue(donde.valores)} no se puede declarar \`${escritos}\`. ${pedidos.fallo}`,
      dentro: [],
    };
  const dentro: Condicion[] = [];
  let estado: EstadoDeCondicion = 'cumple';
  for (const requisito of requisitos) {
    if (estado === 'falla') {
      dentro.push({
        clase: 'requisito',
        texto: enTexto(donde, requisito),
        estado: 'sin-mirar',
        porque: 'Ya ha fallado una de las de antes. Esta no llega a mirarse.',
        regla: null,
        dentro: [],
      });
      continue;
    }
    const suyo = unRequisito(requisito, { ...donde, pedidos: [...donde.pedidos, ...pedidos] });
    dentro.push(suyo);
    if (suyo.estado !== 'cumple') estado = suyo.estado;
  }
  return {
    ...base,
    estado,
    porque: 'Vale `true` si todo lo que pide compila. Nada de esto se ejecuta.',
    dentro,
  };
}

function unRequisito(requisito: Requisito, donde: Donde): Condicion {
  const texto = enTexto(donde, requisito);
  const { taller, valores, pedidos } = donde;
  const base = { clase: 'requisito', texto, dentro: [] } as const;
  if (requisito.tipo !== null) {
    const escrito = enTexto(donde, requisito.tipo);
    const nombrado = taller.valorDe(escrito, valores);
    if (nombrado?.clase === 'tipo')
      return nombrado.tipo.clase === 'nombrado' && nombrado.tipo.nombre.startsWith('typename ')
        ? { ...base, estado: 'no-se-sabe', porque: NO_SE_SABE, regla: null }
        : {
            ...base,
            estado: 'cumple',
            porque: `Existe, y es \`${escribirValor(nombrado)}\`.`,
            regla: '[expr.prim.req.type] ¶1',
          };
    return {
      ...base,
      estado: 'falla',
      porque: `Con ${conQue(valores)}, ese tipo no existe.`,
      regla: '[expr.prim.req.type] ¶1',
    };
  }
  if (requisito.expresion === null) return { ...base, estado: 'no-se-sabe', porque: NO_SE_SABE, regla: null };
  if (requisito.forma === 'anidado') {
    const suya = contestar(requisito.expresion, donde);
    return {
      ...base,
      estado: suya.estado,
      porque: 'Dentro hay otra condición, y tiene que cumplirse.',
      regla: '[expr.prim.req.nested] ¶1',
      dentro: [suya],
    };
  }
  const escrita = enTexto(donde, requisito.expresion);
  const { juicio, fallo } = taller.tasar(valores, pedidos, escrita);
  if (juicio === null)
    return {
      ...base,
      estado: fallo?.clase === 'limite' ? 'no-se-sabe' : 'falla',
      porque:
        fallo?.clase === 'limite'
          ? fallo.mensaje
          : `Con ${conQue(valores)}, \`${escrita}\` no compila. ${fallo?.mensaje ?? ''}`.trim(),
      regla: fallo?.regla ?? '[expr.prim.req.simple] ¶1',
    };
  if (requisito.noLanza)
    return {
      ...base,
      estado: 'no-se-sabe',
      porque: 'Esta mesa no sabe si algo puede lanzar una excepción.',
      regla: null,
    };
  const { conParentesis } = decltypeDe(juicio);
  if (requisito.concepto === null)
    return {
      ...base,
      estado: 'cumple',
      porque: `Con ${conQue(valores)}, \`${escrita}\` compila.`,
      regla: '[expr.prim.req.simple] ¶1',
    };
  const partes = desglosar(requisito.concepto);
  const otros = (partes?.argumentos ?? []).map((uno) => taller.valorDe(uno, valores));
  const leidos = otros.flatMap((uno) => (uno === null ? [] : [uno]));
  if (leidos.length < otros.length)
    return {
      ...base,
      estado: 'falla',
      porque: `Con ${conQue(valores)}, alguno de esos tipos no existe.`,
      regla: '[expr.prim.req.compound] ¶1',
    };
  const nombre = partes?.plantilla ?? requisito.concepto;
  const loQueDa = deTipo(conParentesis);
  const suya = exigir(
    nombre,
    [loQueDa, ...leidos],
    `${nombre}<${[loQueDa, ...leidos].map(escribirValor).join(', ')}>`,
    donde,
  );
  return {
    ...base,
    estado: suya.estado,
    porque: `\`${escrita}\` compila y da \`${escribirValor(loQueDa)}\`. Eso tiene que cumplir \`${requisito.concepto}\`.`,
    regla: '[expr.prim.req.compound] ¶1',
    dentro: [suya],
  };
}

/** La condición más de dentro que ha fallado: la que hay que arreglar. */
export function laQueFalla(condicion: Condicion): Condicion | null {
  if (condicion.estado !== 'falla') return null;
  for (const suya of condicion.dentro) {
    const honda = laQueFalla(suya);
    if (honda !== null) return honda;
  }
  return condicion;
}
