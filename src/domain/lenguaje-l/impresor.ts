/**
 * Escribe un árbol como texto de L. Al volver a leer lo que escribe sale el mismo árbol, así que pone los
 * paréntesis que hacen falta y ninguno más.
 */
import { escribirReal, escribirTexto } from './arbol.ts';
import type {
  Bloque,
  Declaracion,
  Expresion,
  FuncionConCuerpo,
  Inicializador,
  NombreConTipo,
  Programa,
  Sentencia,
  SentenciaSi,
  TipoSintactico,
} from './ast.ts';
import { FUERZAS_DE_L, minimoADerecha } from './pratt.ts';

/** Dónde se escribe una expresión: la fuerza mínima que admite el sitio y si una `{` abriría un bloque. */
interface Sitio {
  readonly minimo: number;
  readonly conLlaves: boolean;
}

const LIBRE: Sitio = { minimo: 0, conLlaves: true };
/** La condición de un `si` y los límites de un `para`. */
const ANTES_DE_BLOQUE: Sitio = { minimo: 0, conLlaves: false };
/** Más que cualquier operador: lo que va delante de `(`, de `.` o de `con`. */
const PEGADO = Infinity;

const sangrar = (texto: string): string => texto.replace(/^(?=.)/gmu, '  ');

export function escribirTipo(tipo: TipoSintactico): string {
  if (tipo.clase === 'tipo-con-nombre') return tipo.nombre;
  return `fn(${tipo.parametros.map(escribirTipo).join(', ')})${escribirRetorno(tipo.retorno)}`;
}

const escribirRetorno = (retorno: TipoSintactico | null): string =>
  retorno === null ? '' : ` -> ${escribirTipo(retorno)}`;

const conSuTipo = ({ nombre, tipo }: NombreConTipo): string => `${nombre}: ${escribirTipo(tipo)}`;

const firmaYCuerpo = ({ parametros, retorno, cuerpo }: FuncionConCuerpo): string =>
  `(${parametros.map(conSuTipo).join(', ')})${escribirRetorno(retorno)} ${escribirBloque(cuerpo)}`;

function escribirCampos(campos: readonly Inicializador[]): string {
  if (campos.length === 0) return '{}';
  return `{ ${campos.map(({ nombre, valor }) => `${nombre}: ${escribir(valor, LIBRE)}`).join(', ')} }`;
}

/** Lo que hay entre paréntesis empieza de cero: dentro, una `{` ya no abre ningún bloque. */
const entreParentesis = (expresion: Expresion): string => `(${escribir(expresion, LIBRE)})`;

function escribir(expresion: Expresion, sitio: Sitio): string {
  const { minimo, conLlaves } = sitio;
  switch (expresion.clase) {
    case 'entero':
      return expresion.valor.toString();
    case 'real':
      return escribirReal(expresion.valor);
    case 'texto':
      return escribirTexto(expresion.valor);
    case 'bool':
      return expresion.valor ? 'cierto' : 'falso';
    case 'identificador':
      return expresion.nombre;
    case 'unaria': {
      const { operador, operando } = expresion;
      const fuerza = FUERZAS_DE_L.prefijos[operador];
      if (fuerza < minimo) return entreParentesis(expresion);
      const separacion = operador === 'no' ? ' ' : '';
      return `${operador}${separacion}${escribir(operando, { minimo: fuerza, conLlaves })}`;
    }
    case 'binaria': {
      const { operador, izquierdo, derecho } = expresion;
      const infijo = FUERZAS_DE_L.infijos[operador];
      if (infijo.fuerza < minimo) return entreParentesis(expresion);
      const aIzquierda = infijo.asociatividad === 'ninguna' ? infijo.fuerza + 1 : infijo.fuerza;
      const antes = escribir(izquierdo, { minimo: aIzquierda, conLlaves });
      const despues = escribir(derecho, { minimo: minimoADerecha(infijo), conLlaves });
      return `${antes} ${operador} ${despues}`;
    }
    case 'llamada': {
      const argumentos = expresion.argumentos.map((argumento) => escribir(argumento, LIBRE));
      return `${escribir(expresion.funcion, { minimo: PEGADO, conLlaves })}(${argumentos.join(', ')})`;
    }
    case 'campo':
      return `${escribir(expresion.objeto, { minimo: PEGADO, conLlaves })}.${expresion.campo}`;
    case 'literal-estructura':
      return conLlaves
        ? `${expresion.nombre} ${escribirCampos(expresion.campos)}`
        : entreParentesis(expresion);
    case 'con': {
      if (!conLlaves) return entreParentesis(expresion);
      const base = escribir(expresion.base, { minimo: PEGADO, conLlaves });
      return `${base} con ${escribirCampos(expresion.campos)}`;
    }
    case 'funcion-anonima':
      return `fn${firmaYCuerpo(expresion)}`;
  }
}

export const escribirExpresion = (expresion: Expresion): string => escribir(expresion, LIBRE);

function escribirBloque({ sentencias }: Bloque): string {
  if (sentencias.length === 0) return '{}';
  return `{\n${sentencias.map((sentencia) => sangrar(escribirSentencia(sentencia))).join('\n')}\n}`;
}

function escribirSi({ condicion, entonces, sino }: SentenciaSi): string {
  const principio = `si ${escribir(condicion, ANTES_DE_BLOQUE)} ${escribirBloque(entonces)}`;
  if (sino === null) return principio;
  return `${principio} sino ${sino.clase === 'si' ? escribirSi(sino) : escribirBloque(sino)}`;
}

export function escribirSentencia(sentencia: Sentencia): string {
  switch (sentencia.clase) {
    case 'ligadura': {
      const tipo = sentencia.tipo === null ? '' : `: ${escribirTipo(sentencia.tipo)}`;
      const palabra = sentencia.mutable ? 'var' : 'sea';
      return `${palabra} ${sentencia.nombre}${tipo} = ${escribirExpresion(sentencia.valor)};`;
    }
    case 'asignacion':
      return `${sentencia.nombre} = ${escribirExpresion(sentencia.valor)};`;
    case 'si':
      return escribirSi(sentencia);
    case 'para': {
      const desde = escribir(sentencia.desde, ANTES_DE_BLOQUE);
      const hasta = escribir(sentencia.hasta, ANTES_DE_BLOQUE);
      return `para ${sentencia.variable} en ${desde}..${hasta} ${escribirBloque(sentencia.cuerpo)}`;
    }
    case 'devuelve':
      return sentencia.valor === null ? 'devuelve;' : `devuelve ${escribirExpresion(sentencia.valor)};`;
    case 'expresion':
      return `${escribirExpresion(sentencia.expresion)};`;
  }
}

function escribirDeclaracion(declaracion: Declaracion): string {
  switch (declaracion.clase) {
    case 'estructura': {
      const campos = declaracion.campos.map(conSuTipo).join(', ');
      return `estructura ${declaracion.nombre} ${campos === '' ? '{}' : `{ ${campos} }`}`;
    }
    case 'funcion':
      return `fn ${declaracion.nombre}${firmaYCuerpo(declaracion)}`;
    case 'regla':
      return `regla ${declaracion.nombre}${firmaYCuerpo(declaracion)}`;
    case 'ligadura':
      return escribirSentencia(declaracion);
  }
}

export const escribirPrograma = ({ declaraciones }: Programa): string =>
  declaraciones.map((declaracion) => `${escribirDeclaracion(declaracion)}\n`).join('\n');
