/** Lo que escribe «javap»: qué métodos tiene cada clase y qué instrucciones tiene cada método. */

export interface InstruccionDeJava {
  /** En qué byte del método empieza. */
  readonly lugar: number;
  readonly nombre: string;
  /** Sin el número que tiene en la tabla de constantes, que cambia al pedir la información de depuración. */
  readonly operando: string;
  /** Lo que aclara «javap» detrás de las dos barras: a qué método llama, qué constante carga. */
  readonly nota: string;
}

/** Un trozo de instrucciones y el código del que salen, contando los dos desde el principio hasta el final. */
export interface Rango {
  readonly desde: number;
  readonly hasta: number;
  /** Línea y columna desde 1, contando letras; la última no entra. */
  readonly codigo: readonly [linea: number, columna: number, lineaFinal: number, columnaFinal: number];
  readonly clases: readonly string[];
}

export interface VariableLocal {
  readonly hueco: number;
  readonly nombre: string;
  readonly desde: number;
  readonly hasta: number;
}

export interface MetodoDeJava {
  /** La línea en la que «javap» lo declara. */
  readonly declara: string;
  readonly instrucciones: readonly InstruccionDeJava[];
  readonly rangos: readonly Rango[];
  readonly variables: readonly VariableLocal[];
  /** No la ha escrito nadie: el compilador la añade para que otra cosa funcione. */
  readonly anadido: boolean;
  /** Desde qué instrucción rige cada línea del código. */
  readonly lineas: readonly { readonly linea: number; readonly desde: number }[];
}

/** «javap» escribe las opciones de un «switch» debajo, y no llevan nombre de instrucción. */
const INSTRUCCION = /^\s+(\d+): ([a-z]\w*)(?:\s+(.*?))?(?:\s+\/\/ (.*))?$/u;
const RANGO =
  /\/\/\s*(\d+),\s*(\d+),\s*(\d+):(\d+),\s*(\d+):(\d+)((?:,\s*[a-z-]+)*)\s*$/u;
const VARIABLE = /^\s+(\d+)\s+(\d+)\s+(\d+)\s+(\S+)\s+\S+$/u;
const LINEA = /^\s+line (\d+): (\d+)$/u;
/** Una declaración va a dos espacios del margen: «  static int suma(int[], int);». */
export const DECLARA = /^ {2}\S.*;$|^ {2}static \{\};$/u;

export const esMetodo = (declara: string): boolean => /\)(?: throws [^()]+)?;$|\{\};$/u.test(declara);

export function leerInstruccion(linea: string): InstruccionDeJava | null {
  const [, lugar, nombre = '', operando = '', nota = ''] = INSTRUCCION.exec(linea) ?? [];
  if (lugar === undefined) return null;
  return { lugar: Number(lugar), nombre, operando: operando.replaceAll(/#\d+/gu, '#').trim(), nota };
}

/** Los métodos de lo que escribe «javap -v -p», en su orden. Los abstractos no tienen instrucciones. */
export function leerDetalle(texto: string): readonly MetodoDeJava[] {
  const metodos: {
    declara: string;
    anadido: boolean;
    instrucciones: InstruccionDeJava[];
    rangos: Rango[];
    variables: VariableLocal[];
    lineas: { linea: number; desde: number }[];
  }[] = [];
  let metodo: (typeof metodos)[number] | undefined;
  let tabla = '';
  let dentro = false;
  for (const linea of texto.split('\n')) {
    // Lo de arriba es la tabla de constantes, donde puede haber cualquier texto.
    if (linea === '{') dentro = true;
    if (linea === '}') dentro = false;
    if (!dentro) continue;
    if (DECLARA.test(linea)) {
      tabla = '';
      // Lo que se diga debajo de un campo es del campo.
      metodo = esMetodo(linea)
        ? { declara: linea.trim(), anadido: false, instrucciones: [], rangos: [], variables: [], lineas: [] }
        : undefined;
      if (metodo !== undefined) metodos.push(metodo);
      continue;
    }
    if (metodo === undefined) continue;
    if (/^ {4}flags: .*\bACC_SYNTHETIC\b/u.test(linea)) metodo.anadido = true;
    const titulo = /^ {4,6}([A-Za-z]\w*(?: table)?):/u.exec(linea)?.[1];
    if (titulo !== undefined) {
      tabla = titulo;
      continue;
    }
    if (tabla === 'Code') {
      const instruccion = leerInstruccion(linea);
      if (instruccion !== null) metodo.instrucciones.push(instruccion);
    } else if (tabla === 'LineNumberTable') {
      const [, numero, desde] = LINEA.exec(linea) ?? [];
      if (numero !== undefined) metodo.lineas.push({ linea: Number(numero), desde: Number(desde) });
    } else if (tabla === 'LocalVariableTable') {
      const [, desde, largo, hueco, nombre = ''] = VARIABLE.exec(linea) ?? [];
      if (desde !== undefined) {
        metodo.variables.push({
          hueco: Number(hueco),
          nombre,
          desde: Number(desde),
          hasta: Number(desde) + Number(largo),
        });
      }
    } else if (tabla === 'CharacterRangeTable') {
      const [, desde, hasta, ...sitio] = RANGO.exec(linea) ?? [];
      const [una, columna, otra, final] = sitio.map(Number);
      if (una === undefined || columna === undefined || otra === undefined || final === undefined) continue;
      metodo.rangos.push({
        desde: Number(desde),
        hasta: Number(hasta),
        codigo: [una, columna, otra, final],
        clases: (sitio[4] ?? '').split(',').flatMap((clase) => (clase.trim() === '' ? [] : [clase.trim()])),
      });
    }
  }
  return metodos;
}
