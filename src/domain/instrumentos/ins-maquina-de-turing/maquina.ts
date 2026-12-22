/**
 * Una máquina de Turing que el lector ejecuta paso a paso y cuya tabla puede cambiar. Las filas llevan
 * los mismos cinco datos que las de Turing y que la `struct orden` del programa en C del capítulo, y la
 * repetición se descubre con el mismo truco: guardar una foto de vez en cuando y compararla.
 */
export interface Orden {
  readonly estado: string;
  /** Lo que tiene que haber en la casilla. Un espacio es una casilla en blanco. */
  readonly lee: string;
  readonly escribe: string;
  readonly mueve: 1 | -1;
  /** El estado al que pasa, o `SE_PARA`. */
  readonly sigue: string;
}

export const SE_PARA = '.';
export const BLANCO = ' ';

export interface Maquina {
  readonly tabla: readonly Orden[];
  /** Lo que hay escrito al empezar, desde la casilla 0. */
  readonly entrada: string;
  readonly inicio: string;
  /** La casilla en la que empieza la cabeza. Si no se dice, la 0. */
  readonly cabeza?: number;
}

/** El trozo de cinta por el que ha pasado la cabeza. Todo lo demás está en blanco. */
export interface Cinta {
  readonly desde: number;
  readonly celdas: string;
}

export type Fin =
  | { readonly tipo: 'se-para'; readonly porque: 'orden' | 'sin-fila' }
  /** En el paso `hasta` está todo igual que en el paso `desde`. */
  | { readonly tipo: 'se-repite'; readonly desde: number; readonly hasta: number };

interface Foto {
  readonly paso: number;
  readonly estado: string;
  readonly cabeza: number;
  readonly cinta: Cinta;
}

export interface Ejecucion {
  readonly maquina: Maquina;
  readonly cinta: Cinta;
  readonly cabeza: number;
  readonly estado: string;
  readonly paso: number;
  /** Qué fila de la tabla se siguió en el último paso. */
  readonly ultima: number | null;
  readonly fin: Fin | null;
  readonly foto: Foto;
}

/** Lo que hay en una casilla. */
export const mirar = ({ desde, celdas }: Cinta, casilla: number): string =>
  celdas.charAt(casilla - desde) || BLANCO;

/** Lo que se ve entre dos casillas, la segunda sin incluir. Si no se dicen, todo lo recorrido. */
export const escribirCinta = (
  cinta: Cinta,
  desde: number = cinta.desde,
  hasta: number = cinta.desde + cinta.celdas.length,
): string => Array.from({ length: hasta - desde }, (_, i) => mirar(cinta, desde + i)).join('');

/** La cinta con sitio para esa casilla. */
function abarcar(cinta: Cinta, casilla: number): Cinta {
  if (casilla < cinta.desde) {
    return { desde: casilla, celdas: BLANCO.repeat(cinta.desde - casilla) + cinta.celdas };
  }
  const falta = casilla - cinta.desde - cinta.celdas.length + 1;
  return falta > 0 ? { ...cinta, celdas: cinta.celdas + BLANCO.repeat(falta) } : cinta;
}

export function escribir(cinta: Cinta, casilla: number, simbolo: string): Cinta {
  const { desde, celdas } = abarcar(cinta, casilla);
  const lugar = casilla - desde;
  return { desde, celdas: celdas.slice(0, lugar) + simbolo + celdas.slice(lugar + 1) };
}

/** Si hay lo mismo escrito, aunque una de las dos cintas se haya recorrido más. */
function iguales(una: Cinta, otra: Cinta): boolean {
  const desde = Math.min(una.desde, otra.desde);
  const hasta = Math.max(una.desde + una.celdas.length, otra.desde + otra.celdas.length);
  return escribirCinta(una, desde, hasta) === escribirCinta(otra, desde, hasta);
}

export function empezar(maquina: Maquina): Ejecucion {
  const cabeza = maquina.cabeza ?? 0;
  const cinta = abarcar({ desde: 0, celdas: maquina.entrada }, cabeza);
  const { inicio: estado } = maquina;
  return {
    maquina,
    cinta,
    cabeza,
    estado,
    paso: 0,
    ultima: null,
    fin: null,
    foto: { paso: 0, estado, cabeza, cinta },
  };
}

/** En los pasos 1, 3, 7, 15… se guarda una foto nueva, para no tener que recordarlas todas. */
function revisar(ejecucion: Ejecucion): Ejecucion {
  const { cinta, cabeza, estado, paso, foto } = ejecucion;
  if (estado === foto.estado && cabeza === foto.cabeza && iguales(cinta, foto.cinta)) {
    return { ...ejecucion, fin: { tipo: 'se-repite', desde: foto.paso, hasta: paso } };
  }
  return paso === 2 * foto.paso + 1 ? { ...ejecucion, foto: { paso, estado, cabeza, cinta } } : ejecucion;
}

export function darPaso(ejecucion: Ejecucion): Ejecucion {
  if (ejecucion.fin !== null) return ejecucion;
  const { maquina, cinta, cabeza, estado, paso } = ejecucion;
  const leido = mirar(cinta, cabeza);
  const ultima = maquina.tabla.findIndex((fila) => fila.estado === estado && fila.lee === leido);
  const orden = maquina.tabla[ultima];
  if (orden === undefined) return { ...ejecucion, fin: { tipo: 'se-para', porque: 'sin-fila' } };
  const siguiente: Ejecucion = {
    ...ejecucion,
    cinta: abarcar(escribir(cinta, cabeza, orden.escribe), cabeza + orden.mueve),
    cabeza: cabeza + orden.mueve,
    estado: orden.sigue,
    paso: paso + 1,
    ultima,
  };
  return orden.sigue === SE_PARA
    ? { ...siguiente, fin: { tipo: 'se-para', porque: 'orden' } }
    : revisar(siguiente);
}

/** Da pasos hasta que acaba o hasta que se gastan los que hay. */
export function ejecutar(maquina: Maquina, limite: number): Ejecucion {
  let ejecucion = empezar(maquina);
  while (ejecucion.fin === null && ejecucion.paso < limite) ejecucion = darPaso(ejecucion);
  return ejecucion;
}

const nombrar = (simbolo: string): string => (simbolo === BLANCO ? 'una casilla en blanco' : `un ${simbolo}`);

/** Lo que impide seguir una tabla sin dudar, explicado para quien la ha escrito. */
export function defectosDeTabla(tabla: readonly Orden[]): readonly string[] {
  if (tabla.length === 0) return ['La tabla no tiene ninguna fila.'];
  const estados = new Set(tabla.map(({ estado }) => estado));
  return tabla.flatMap(({ estado, lee, sigue }, i) => {
    const defectos: string[] = [];
    const antes = tabla.findIndex((otra) => otra.estado === estado && otra.lee === lee);
    if (antes < i) {
      defectos.push(
        `Las filas ${antes + 1} y ${i + 1} dicen cosas distintas para el mismo caso, el estado «${estado}» leyendo ${nombrar(lee)}.`,
      );
    }
    if (sigue !== SE_PARA && !estados.has(sigue)) {
      defectos.push(`La fila ${i + 1} pasa al estado «${sigue}», que no tiene ninguna fila.`);
    }
    return defectos;
  });
}
