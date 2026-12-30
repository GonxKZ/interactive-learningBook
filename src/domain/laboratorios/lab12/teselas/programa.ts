/**
 * Los programas de la mesa `teselas`, escritos como una lista de bucles y lo que toca cada vuelta.
 *
 * El producto de matrices son siempre las mismas cuentas, `C[i][j] += A[i][k] * B[k][j]`, en un orden o en otro.
 * Trocear es añadir bucles por fuera que saltan de tesela en tesela. La atención hace dos productos con una
 * softmax en medio, y se puede escribir de dos maneras: guardando la matriz de en medio o sin guardarla nunca. Las
 * dos se pueden trocear.
 */

/** Las tres letras de `C[i][j] += A[i][k] * B[k][j]`. */
export type Eje = 'i' | 'j' | 'k';

export type Orden = 'ijk' | 'ikj' | 'jik' | 'jki' | 'kij' | 'kji';

export interface Producto {
  readonly que: 'producto';
  /** Filas y columnas de las tres matrices. */
  readonly lado: number;
  /** En qué orden van los bucles de fuera, los que saltan de tesela en tesela. */
  readonly orden: Orden;
  /** Lado de la tesela. Uno es no trocear. */
  readonly tesela: number;
  /** Lado de la tesela grande, si se trocea dos veces; si no, cero. */
  readonly grande: number;
}

export interface Atencion {
  readonly que: 'atencion';
  /** Cuántas posiciones hay: las filas de Q, de K y de V. */
  readonly posiciones: number;
  /** Números de cada fila. */
  readonly ancho: number;
  /** `guardada` escribe la matriz de posiciones por posiciones; `sin-guardar` usa cada parecido y lo olvida. */
  readonly manera: 'guardada' | 'sin-guardar';
  /** Consultas y claves de cada tesela. Uno es no trocear. */
  readonly tesela: number;
}

export type Programa = Producto | Atencion;

export const ORDENES: readonly Orden[] = ['ijk', 'ikj', 'jik', 'jki', 'kij', 'kji'];

/** Un bucle: qué letra mueve, de cuánto en cuánto, y hasta dónde llega desde donde empieza. */
export interface Bucle {
  readonly eje: Eje;
  readonly paso: number;
  readonly vueltas: number;
  /** `tesela-grande`, `tesela` o `numero`: qué recorre. */
  readonly recorre: 'tesela-grande' | 'tesela' | 'numero';
}

const EJES: readonly Eje[] = ['i', 'j', 'k'];

/** Las letras de un orden, de la de fuera a la de dentro. */
export const enOrden = (orden: Orden): readonly Eje[] =>
  EJES.toSorted((uno, otro) => orden.indexOf(uno) - orden.indexOf(otro));

/**
 * Los bucles, de fuera adentro. Dentro de una tesela, el bucle de fuera es el último de los que saltan: así la
 * tesela que se queda quieta es la que no depende de él, y de las otras dos basta con tener una fila.
 */
export function buclesDe(programa: Programa): readonly Bucle[] {
  if (programa.que === 'atencion') return buclesDeLaAtencion(programa);
  const { lado, tesela, grande } = programa;
  const fuera = enOrden(programa.orden);
  const [primero = 'i', segundo = 'j', ultimo = 'k'] = fuera;
  const bucles: Bucle[] = [];
  let resto = lado;
  if (grande > 0) {
    bucles.push(...fuera.map((eje) => unBucle(eje, grande, resto, 'tesela-grande')));
    resto = grande;
  }
  if (tesela > 1 && tesela < resto) {
    bucles.push(...fuera.map((eje) => unBucle(eje, tesela, resto, 'tesela')));
    resto = tesela;
  }
  const dentro = tesela === 1 ? fuera : [ultimo, primero, segundo];
  return [...bucles, ...dentro.map((eje) => unBucle(eje, 1, resto, 'numero'))];
}

const unBucle = (eje: Eje, paso: number, resto: number, recorre: Bucle['recorre']): Bucle => ({
  eje,
  paso,
  vueltas: resto / paso,
  recorre,
});

/** En la atención, `i` es la consulta y `j`, la clave. Cada vuelta hace las cuentas de una pareja. */
function buclesDeLaAtencion({ posiciones, manera, tesela }: Atencion): readonly Bucle[] {
  const seTrocea = tesela > 1 && tesela < posiciones;
  const dentro = seTrocea ? tesela : posiciones;
  return [
    // La `k` cuenta las tres pasadas: multiplicar Q por K, la softmax y multiplicar por V.
    ...(manera === 'guardada' ? [unBucle('k', 1, 3, 'numero')] : []),
    ...(seTrocea
      ? [unBucle('i', tesela, posiciones, 'tesela'), unBucle('j', tesela, posiciones, 'tesela')]
      : []),
    unBucle('i', 1, dentro, 'numero'),
    unBucle('j', 1, dentro, 'numero'),
  ];
}

/** Cuántas vueltas da el bucle de dentro en total. */
export const vueltasDe = (programa: Programa): number =>
  buclesDe(programa).reduce((total, { vueltas }) => total * vueltas, 1);

/** Por dónde va cada bucle, de fuera adentro, después de unas vueltas. */
export function porDondeVa(bucles: readonly Bucle[], hechas: number): readonly number[] {
  const sitios: number[] = [];
  let resto = hechas;
  for (const { vueltas } of [...bucles].reverse()) {
    sitios.unshift(resto % vueltas);
    resto = Math.floor(resto / vueltas);
  }
  return sitios;
}

export type Letras = Readonly<Record<Eje, number>>;

/**
 * Da unas vueltas seguidas al bucle de dentro, y en cada una dice lo que valen `i`, `j` y `k`. El objeto con las
 * letras es siempre el mismo: quien las quiera guardar tiene que copiarlas.
 */
export function recorrer(
  bucles: readonly Bucle[],
  desde: number,
  hasta: number,
  cada: (letras: Letras) => void,
): void {
  const sitios = [...porDondeVa(bucles, desde)];
  const letras = { i: 0, j: 0, k: 0 };
  for (const [n, { eje, paso }] of bucles.entries()) letras[eje] += (sitios[n] ?? 0) * paso;
  const deDentroAfuera = bucles.map((bucle, n) => ({ ...bucle, n })).reverse();
  for (let vuelta = desde; vuelta < hasta; vuelta += 1) {
    cada(letras);
    // Como un cuentakilómetros: avanza el de dentro y, cuando da la vuelta, el que tiene al lado.
    for (const { n, eje, paso, vueltas } of deDentroAfuera) {
      const siguiente = (sitios[n] ?? 0) + 1;
      if (siguiente < vueltas) {
        sitios[n] = siguiente;
        letras[eje] += paso;
        break;
      }
      sitios[n] = 0;
      letras[eje] -= (vueltas - 1) * paso;
    }
  }
}

/** Lo que valen `i`, `j` y `k` en una vuelta. */
export function letrasDe(bucles: readonly Bucle[], vuelta: number): Letras {
  const suyas = { i: 0, j: 0, k: 0 };
  porDondeVa(bucles, vuelta).forEach((sitio, n) => {
    const bucle = bucles[n];
    if (bucle !== undefined) suyas[bucle.eje] += sitio * bucle.paso;
  });
  return suyas;
}

/** Cuántas vueltas del bucle de dentro hay en una del bucle `n`. */
export const vueltasPorUna = (bucles: readonly Bucle[], n: number): number =>
  bucles.slice(n + 1).reduce((total, { vueltas }) => total * vueltas, 1);

/**
 * Los números que tienen que caber para que una tesela se quede quieta mientras pasan las otras dos: los suyos, una
 * columna de otra matriz y el que la va sustituyendo, y dos filas de la tercera, la que se acaba de usar y la siguiente.
 */
export const paraQuedarseQuieta = (tesela: number): number => tesela ** 2 + 3 * tesela + 1;

/**
 * Las cuentas de coma flotante que hace el programa entero, contando una suma y un producto como dos. En la atención
 * faltan las exponenciales de la softmax.
 */
export const flopDe = (programa: Programa): number =>
  programa.que === 'producto' ? 2 * programa.lado ** 3 : 4 * programa.posiciones ** 2 * programa.ancho;
