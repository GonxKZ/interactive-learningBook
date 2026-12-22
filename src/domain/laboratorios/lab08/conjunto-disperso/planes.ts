/**
 * Lo que hace cada operación, paso a paso, con las casillas que lee y escribe.
 *
 * Una operación se planea entera al empezar, leyendo la memoria tal como está: es el programa que
 * correría el procesador. Cada paso es una idea que se puede contar en una frase y lleva sus lecturas
 * y escrituras, en el orden en que las haría el código de C++ del contraste.
 */
import { escribirCasilla } from '../comun/celdas.ts';
import type { Escritas } from '../comun/celdas.ts';
import type { TipoDeAcceso } from '../comun/memoria.ts';
import {
  BASE,
  BYTES_POR_LINEA,
  VACIA,
  casillaIdeal,
  disposicionDe,
  elementos,
  esMiembro,
  leer,
} from './modelo.ts';
import type { EstadoDelConjunto, Handle, Memoria, Operacion, Region, RegionConCasillas } from './modelo.ts';

export interface Toque {
  readonly region: Region;
  readonly indice: number;
  readonly tipo: TipoDeAcceso;
  /** Si se llega a la casilla siguiendo un apunte guardado en otra casilla de la estructura. */
  readonly salto: boolean;
  /** Lo que se lee o se escribe. */
  readonly valor: number;
}

/** Lo que hace un paso, con los datos que hacen falta para contarlo. */
export type Hecho =
  /** Lee `disperso[x]` y `n`. Si el índice no queda por debajo de `n`, x no está. */
  | { readonly tipo: 'mira-indice'; readonly valor: number; readonly indice: number; readonly n: number }
  /** Sigue el índice hasta `denso` para ver si allí está x. */
  | {
      readonly tipo: 'sigue-indice';
      readonly valor: number;
      readonly indice: number;
      readonly encontrado: number;
    }
  /** Escribe x al final de `denso` y apunta `disperso[x]` a esa casilla. */
  | { readonly tipo: 'apunta'; readonly valor: number; readonly posicion: number }
  | { readonly tipo: 'sube-n'; readonly n: number }
  /** Lee el último de `denso`, que va a tapar el hueco. */
  | { readonly tipo: 'trae-ultimo'; readonly ultimo: number; readonly posicion: number }
  | {
      readonly tipo: 'tapa-hueco';
      readonly valor: number;
      readonly ultimo: number;
      readonly hueco: number;
      readonly n: number;
    }
  /** Al recorrer quitando pares, lee el de la casilla y decide si se va. */
  | { readonly tipo: 'mira-par'; readonly indice: number; readonly valor: number; readonly par: boolean }
  /** `borrados` dice si antes se han borrado las casillas, como hay que hacer en la tabla hash. */
  | { readonly tipo: 'pone-n-a-cero'; readonly antes: number; readonly borrados: boolean }
  /** `para` dice qué se saca de ahí: dónde parar, que ya está todo visto o por qué casilla empezar. */
  | { readonly tipo: 'lee-n'; readonly n: number; readonly para: 'parar' | 'acabar' | 'empezar' }
  /** Lee las casillas de `desde` a `hasta`, ambas incluidas, que comparten línea. */
  | {
      readonly tipo: 'lee-zona';
      readonly region: RegionConCasillas;
      readonly desde: number;
      readonly hasta: number;
      readonly elementos: readonly number[];
    }
  | {
      readonly tipo: 'borra-zona';
      readonly region: RegionConCasillas;
      readonly desde: number;
      readonly hasta: number;
    }
  | {
      readonly tipo: 'mira-bit';
      readonly valor: number;
      readonly palabra: number;
      readonly bit: number;
      readonly encendido: boolean;
    }
  | {
      readonly tipo: 'cambia-bit';
      readonly valor: number;
      readonly palabra: number;
      readonly bit: number;
      readonly encendido: boolean;
    }
  /** La tabla hash mira si le queda sitio: siempre deja una casilla vacía. */
  | { readonly tipo: 'mira-sitio'; readonly n: number; readonly casillas: number }
  | {
      readonly tipo: 'mira-casilla';
      readonly valor: number;
      readonly casilla: number;
      readonly contenido: number;
      readonly ideal: number;
    }
  | { readonly tipo: 'guarda'; readonly valor: number; readonly casilla: number; readonly n: number }
  /** Al quitar de la tabla hash, mira si el de la casilla siguiente tiene que subir al hueco. */
  | {
      readonly tipo: 'revisa';
      readonly casilla: number;
      readonly contenido: number;
      readonly ideal: number;
      readonly hueco: number;
      readonly sube: boolean;
    }
  | { readonly tipo: 'cierra-hueco'; readonly casilla: number; readonly hueco: number; readonly n: number }
  /**
   * Lee la generación de una ranura; `esperada` es la del handle, o `null` al crear. `destruido` dice si ese
   * handle fue de un objeto que ya no existe: también se puede probar con uno que no se ha repartido nunca.
   */
  | {
      readonly tipo: 'lee-generacion';
      readonly ranura: number;
      readonly generacion: number;
      readonly esperada: number | null;
      readonly destruido: boolean;
    }
  | { readonly tipo: 'entra-ranura'; readonly ranura: number; readonly posicion: number }
  | {
      readonly tipo: 'sube-generacion';
      readonly ranura: number;
      readonly antes: number;
      readonly despues: number;
    };

export interface Paso {
  readonly hecho: Hecho;
  readonly toques: readonly Toque[];
  /**
   * Comparaciones con algo que se ha leído: un índice con `n`, una casilla con la clave, un bit, si queda
   * sitio, si es par. Las que solo cuentan las vueltas de un bucle no entran.
   */
  readonly comparaciones: number;
  /** El handle que deja de valer con este paso, si lo hay. */
  readonly destruye?: Handle;
}

export type Resultado =
  | {
      readonly tipo:
        | 'metido'
        | 'ya-estaba'
        | 'quitado'
        | 'no-estaba'
        | 'esta'
        | 'no-esta'
        | 'vaciado'
        | 'llena'
        | 'vale'
        | 'no-vale';
    }
  | { readonly tipo: 'recorrido'; readonly elementos: readonly number[] }
  /** Los pares que ha quitado y los que se le han escapado. */
  | {
      readonly tipo: 'sin-pares';
      readonly quitados: readonly number[];
      readonly escapados: readonly number[];
    }
  | { readonly tipo: 'creado' | 'destruido'; readonly handle: Handle };

export type OperacionDeConjunto = Extract<
  Operacion,
  { readonly tipo: 'meter' | 'quitar' | 'contiene' | 'vaciar' | 'recorrer' | 'quitar-pares' }
>;
/** Las que saben hacer también el mapa de bits y la tabla hash. */
export type OperacionComun = Exclude<OperacionDeConjunto, { readonly tipo: 'quitar-pares' }>;
export type OperacionDeHandle = Extract<Operacion, { readonly tipo: 'crear' | 'destruir' | 'usar' }>;

export interface Plan {
  readonly operacion: Operacion;
  readonly pasos: readonly Paso[];
  readonly resultado: Resultado;
}

const lee = (region: Region, indice: number, valor: number, salto = false): Toque => ({
  region,
  indice,
  tipo: 'lectura',
  salto,
  valor,
});

const escribe = (region: Region, indice: number, valor: number, salto = false): Toque => ({
  region,
  indice,
  tipo: 'escritura',
  salto,
  valor,
});

const paso = (hecho: Hecho, toques: readonly Toque[], comparaciones = 0): Paso => ({
  hecho,
  toques,
  comparaciones,
});

/** Las casillas de `desde` a `hasta - 1` partidas en tramos que caen en la misma línea. */
function porLineas(
  estado: EstadoDelConjunto,
  region: RegionConCasillas,
  desde: number,
  hasta: number,
): readonly (readonly [number, number])[] {
  const { desplazamiento, bytes } = disposicionDe(estado.configuracion)[region];
  const linea = (indice: number) => Math.floor((BASE + desplazamiento + indice * bytes) / BYTES_POR_LINEA);
  const tramos: [number, number][] = [];
  for (let indice = desde; indice < hasta; indice += 1) {
    const ultimo = tramos.at(-1);
    if (ultimo !== undefined && linea(ultimo[1]) === linea(indice)) ultimo[1] = indice;
    else tramos.push([indice, indice]);
  }
  return tramos;
}

const rango = (desde: number, hasta: number): readonly number[] =>
  Array.from({ length: hasta - desde + 1 }, (_, indice) => desde + indice);

// ---------------------------------------------------------------------------------------------------
// El conjunto disperso

interface Pertenencia {
  readonly pasos: readonly Paso[];
  readonly indice: number;
  readonly esta: boolean;
}

/** Lo que hace Cox para saber si x está: `disperso[x] < n && denso[disperso[x]] == x`. */
function pertenencia(estado: EstadoDelConjunto, valor: number): Pertenencia {
  const indice = leer(estado, 'disperso', valor);
  const { n } = estado.memoria;
  const mira = paso(
    { tipo: 'mira-indice', valor, indice, n },
    [lee('disperso', valor, indice), lee('n', 0, n)],
    1,
  );
  if (indice >= n) return { pasos: [mira], indice, esta: false };
  const encontrado = leer(estado, 'denso', indice);
  const sigue = paso(
    { tipo: 'sigue-indice', valor, indice, encontrado },
    [lee('denso', indice, encontrado, true)],
    1,
  );
  return { pasos: [mira, sigue], indice, esta: encontrado === valor };
}

/** El último de `denso` tapa el hueco del que se va, y `n` baja. */
function sacar(estado: EstadoDelConjunto, valor: number, hueco: number): readonly Paso[] {
  const posicion = estado.memoria.n - 1;
  const ultimo = leer(estado, 'denso', posicion);
  return [
    paso({ tipo: 'trae-ultimo', ultimo, posicion }, [lee('denso', posicion, ultimo)]),
    paso({ tipo: 'tapa-hueco', valor, ultimo, hueco, n: posicion }, [
      escribe('denso', hueco, ultimo),
      escribe('disperso', ultimo, hueco, true),
      escribe('n', 0, posicion),
    ]),
  ];
}

function recorrerDenso(estado: EstadoDelConjunto): Plan['pasos'] {
  const { n } = estado.memoria;
  return [
    paso({ tipo: 'lee-n', n, para: 'parar' }, [lee('n', 0, n)]),
    ...porLineas(estado, 'denso', 0, n).map(([desde, hasta]) => {
      const elementos = rango(desde, hasta).map((indice) => leer(estado, 'denso', indice));
      return paso(
        { tipo: 'lee-zona', region: 'denso', desde, hasta, elementos },
        rango(desde, hasta).map((indice, orden) => lee('denso', indice, elementos[orden] ?? 0)),
      );
    }),
  ];
}

const esPar = (valor: number): boolean => valor % 2 === 0;

/** Recorre `denso` y quita los pares por el camino, sin volver a mirar la casilla que se acaba de tapar. */
function quitarPares(inicial: EstadoDelConjunto, sentido: 'adelante' | 'atras'): Omit<Plan, 'operacion'> {
  const pasos: Paso[] = [];
  const quitados: number[] = [];
  let estado = inicial;
  const mirar = (indice: number, leeN: boolean): void => {
    const valor = leer(estado, 'denso', indice);
    const par = esPar(valor);
    pasos.push(
      paso(
        { tipo: 'mira-par', indice, valor, par },
        [...(leeN ? [lee('n', 0, estado.memoria.n)] : []), lee('denso', indice, valor)],
        1,
      ),
    );
    if (!par) return;
    const sacados = sacar(estado, valor, indice);
    pasos.push(...sacados);
    quitados.push(valor);
    estado = sacados.reduce(aplicarPaso, estado);
  };
  const { n } = inicial.memoria;
  if (sentido === 'adelante') {
    for (let indice = 0; indice < estado.memoria.n; indice += 1) mirar(indice, true);
    // La última vuelta del bucle solo lee `n` para ver que ya no queda nada.
    pasos.push(paso({ tipo: 'lee-n', n: estado.memoria.n, para: 'acabar' }, [lee('n', 0, estado.memoria.n)]));
  } else {
    pasos.push(paso({ tipo: 'lee-n', n, para: 'empezar' }, [lee('n', 0, n)]));
    for (let indice = n - 1; indice >= 0; indice -= 1) mirar(indice, false);
  }
  return {
    pasos,
    resultado: { tipo: 'sin-pares', quitados, escapados: elementos(estado).filter(esPar) },
  };
}

function planearDisperso(estado: EstadoDelConjunto, operacion: OperacionDeConjunto): Plan {
  const { n } = estado.memoria;
  switch (operacion.tipo) {
    case 'quitar-pares':
      return { operacion, ...quitarPares(estado, operacion.sentido) };
    case 'meter': {
      const { valor } = operacion;
      const { pasos, esta } = pertenencia(estado, valor);
      if (esta) return { operacion, pasos, resultado: { tipo: 'ya-estaba' } };
      return {
        operacion,
        pasos: [
          ...pasos,
          paso({ tipo: 'apunta', valor, posicion: n }, [
            escribe('denso', n, valor),
            escribe('disperso', valor, n),
          ]),
          paso({ tipo: 'sube-n', n: n + 1 }, [escribe('n', 0, n + 1)]),
        ],
        resultado: { tipo: 'metido' },
      };
    }
    case 'contiene': {
      const { pasos, esta } = pertenencia(estado, operacion.valor);
      return { operacion, pasos, resultado: { tipo: esta ? 'esta' : 'no-esta' } };
    }
    case 'quitar': {
      const { pasos, indice, esta } = pertenencia(estado, operacion.valor);
      if (!esta) return { operacion, pasos, resultado: { tipo: 'no-estaba' } };
      return {
        operacion,
        pasos: [...pasos, ...sacar(estado, operacion.valor, indice)],
        resultado: { tipo: 'quitado' },
      };
    }
    case 'vaciar':
      return {
        operacion,
        pasos: [paso({ tipo: 'pone-n-a-cero', antes: n, borrados: false }, [escribe('n', 0, 0)])],
        resultado: { tipo: 'vaciado' },
      };
    case 'recorrer':
      return {
        operacion,
        pasos: recorrerDenso(estado),
        resultado: {
          tipo: 'recorrido',
          elementos: rango(0, n - 1).map((indice) => leer(estado, 'denso', indice)),
        },
      };
  }
}

// ---------------------------------------------------------------------------------------------------
// Los handles

/** Comprueba un handle: su generación, si la ranura tiene bits para ella, y que la ranura esté viva. */
function comprobar(estado: EstadoDelConjunto, handle: Handle): Pertenencia {
  const { ranura } = handle;
  const conGeneracion = estado.configuracion.generacion > 0;
  const generacion = leer(estado, 'generaciones', ranura);
  const destruido = estado.destruidos.some(
    (uno) => uno.ranura === ranura && uno.generacion === handle.generacion,
  );
  const mira = paso(
    { tipo: 'lee-generacion', ranura, generacion, esperada: handle.generacion, destruido },
    [lee('generaciones', ranura, generacion)],
    1,
  );
  if (conGeneracion && generacion !== handle.generacion) return { pasos: [mira], indice: 0, esta: false };
  const viva = pertenencia(estado, ranura);
  return { ...viva, pasos: conGeneracion ? [mira, ...viva.pasos] : viva.pasos };
}

/** Si un handle abre algo ahora. */
export const handleAbre = (estado: EstadoDelConjunto, handle: Handle): boolean =>
  comprobar(estado, handle).esta;

function planearHandle(estado: EstadoDelConjunto, operacion: OperacionDeHandle): Plan {
  const { generacion: bits } = estado.configuracion;
  const { n } = estado.memoria;
  switch (operacion.tipo) {
    case 'crear': {
      const { ranura } = operacion;
      const generacion = leer(estado, 'generaciones', ranura);
      const entra = paso({ tipo: 'entra-ranura', ranura, posicion: n }, [
        lee('n', 0, n),
        escribe('denso', n, ranura),
        escribe('disperso', ranura, n),
      ]);
      const sube = paso({ tipo: 'sube-n', n: n + 1 }, [escribe('n', 0, n + 1)]);
      const mira = paso({ tipo: 'lee-generacion', ranura, generacion, esperada: null, destruido: false }, [
        lee('generaciones', ranura, generacion),
      ]);
      return {
        operacion,
        pasos: bits > 0 ? [mira, entra, sube] : [entra, sube],
        resultado: { tipo: 'creado', handle: { ranura, generacion } },
      };
    }
    case 'usar': {
      const { esta, pasos } = comprobar(estado, operacion.handle);
      return { operacion, pasos, resultado: { tipo: esta ? 'vale' : 'no-vale' } };
    }
    case 'destruir': {
      const { handle } = operacion;
      const { esta, pasos, indice } = comprobar(estado, handle);
      if (!esta) return { operacion, pasos, resultado: { tipo: 'no-vale' } };
      const antes = leer(estado, 'generaciones', handle.ranura);
      const despues = (antes + 1) % 2 ** bits;
      const sacados = sacar(estado, handle.ranura, indice);
      const finales =
        bits > 0
          ? [
              ...sacados,
              paso({ tipo: 'sube-generacion', ranura: handle.ranura, antes, despues }, [
                escribe('generaciones', handle.ranura, despues),
              ]),
            ]
          : sacados;
      const ultimo = finales.at(-1);
      return {
        operacion,
        pasos: [
          ...pasos,
          ...finales.slice(0, -1),
          ...(ultimo === undefined ? [] : [{ ...ultimo, destruye: handle }]),
        ],
        resultado: { tipo: 'destruido', handle },
      };
    }
  }
}

// ---------------------------------------------------------------------------------------------------
// El mapa de bits

function planearBits(estado: EstadoDelConjunto, operacion: OperacionComun): Plan {
  const palabras = estado.configuracion.universo / 32;
  switch (operacion.tipo) {
    case 'meter':
    case 'quitar':
    case 'contiene': {
      const { valor } = operacion;
      const palabra = valor >>> 5;
      const bit = valor & 31;
      const contenido = leer(estado, 'palabras', palabra);
      const encendido = ((contenido >>> bit) & 1) === 1;
      const mira = paso(
        { tipo: 'mira-bit', valor, palabra, bit, encendido },
        [lee('palabras', palabra, contenido)],
        1,
      );
      if (operacion.tipo === 'contiene')
        return { operacion, pasos: [mira], resultado: { tipo: encendido ? 'esta' : 'no-esta' } };
      const mete = operacion.tipo === 'meter';
      if (encendido === mete)
        return { operacion, pasos: [mira], resultado: { tipo: mete ? 'ya-estaba' : 'no-estaba' } };
      const nueva = mete ? (contenido | (1 << bit)) >>> 0 : (contenido & ~(1 << bit)) >>> 0;
      return {
        operacion,
        pasos: [
          mira,
          paso({ tipo: 'cambia-bit', valor, palabra, bit, encendido: mete }, [
            escribe('palabras', palabra, nueva),
          ]),
        ],
        resultado: { tipo: mete ? 'metido' : 'quitado' },
      };
    }
    case 'vaciar':
      return {
        operacion,
        pasos: porLineas(estado, 'palabras', 0, palabras).map(([desde, hasta]) =>
          paso(
            { tipo: 'borra-zona', region: 'palabras', desde, hasta },
            rango(desde, hasta).map((palabra) => escribe('palabras', palabra, 0)),
          ),
        ),
        resultado: { tipo: 'vaciado' },
      };
    case 'recorrer': {
      const pasos = porLineas(estado, 'palabras', 0, palabras).map(([desde, hasta]) => {
        const contenidos = rango(desde, hasta).map((palabra) => leer(estado, 'palabras', palabra));
        const elementos = contenidos.flatMap((contenido, orden) =>
          rango(0, 31).flatMap((bit) =>
            ((contenido >>> bit) & 1) === 1 ? [(desde + orden) * 32 + bit] : [],
          ),
        );
        return paso(
          { tipo: 'lee-zona', region: 'palabras', desde, hasta, elementos },
          contenidos.map((contenido, orden) => lee('palabras', desde + orden, contenido)),
        );
      });
      return {
        operacion,
        pasos,
        resultado: {
          tipo: 'recorrido',
          elementos: pasos.flatMap(({ hecho }) => (hecho.tipo === 'lee-zona' ? hecho.elementos : [])),
        },
      };
    }
  }
}

// ---------------------------------------------------------------------------------------------------
// La tabla hash con sondeo lineal

/** Si `casilla` está en el tramo circular que va de `desde`, sin incluirla, a `hasta`, incluida. */
function entre(desde: number, casilla: number, hasta: number): boolean {
  return desde < hasta ? desde < casilla && casilla <= hasta : desde < casilla || casilla <= hasta;
}

interface Busqueda {
  readonly pasos: readonly Paso[];
  readonly casilla: number;
  readonly esta: boolean;
}

/** Mira casillas desde la ideal hasta dar con el valor o con una vacía. */
function buscar(estado: EstadoDelConjunto, valor: number): Busqueda {
  const { casillas } = estado.configuracion;
  const ideal = casillaIdeal(valor, casillas);
  const pasos: Paso[] = [];
  for (let vuelta = 0; vuelta < casillas; vuelta += 1) {
    const casilla = (ideal + vuelta) % casillas;
    const contenido = leer(estado, 'casillas', casilla);
    pasos.push(
      paso(
        { tipo: 'mira-casilla', valor, casilla, contenido, ideal },
        [lee('casillas', casilla, contenido)],
        1,
      ),
    );
    if (contenido === valor || contenido === VACIA) return { pasos, casilla, esta: contenido === valor };
  }
  return { pasos, casilla: ideal, esta: false };
}

/** Quita el de `hueco` y sube al hueco los que dejarían de encontrarse (Mehlhorn y Sanders, §4.3). */
function cerrarHueco(estado: EstadoDelConjunto, inicial: number): readonly Paso[] {
  const { casillas } = estado.configuracion;
  const { n } = estado.memoria;
  const pasos: Paso[] = [];
  let hueco = inicial;
  for (let vuelta = 1; vuelta < casillas; vuelta += 1) {
    const casilla = (inicial + vuelta) % casillas;
    const contenido = leer(estado, 'casillas', casilla);
    if (contenido === VACIA) break;
    const ideal = casillaIdeal(contenido, casillas);
    const sube = !entre(hueco, ideal, casilla);
    pasos.push(
      paso(
        { tipo: 'revisa', casilla, contenido, ideal, hueco, sube },
        sube
          ? [lee('casillas', casilla, contenido), escribe('casillas', hueco, contenido)]
          : [lee('casillas', casilla, contenido)],
        1,
      ),
    );
    if (sube) hueco = casilla;
  }
  const ultima = (inicial + pasos.length + 1) % casillas;
  pasos.push(
    paso(
      { tipo: 'cierra-hueco', casilla: ultima, hueco, n: n - 1 },
      [
        lee('casillas', ultima, VACIA),
        escribe('casillas', hueco, VACIA),
        lee('n', 0, n),
        escribe('n', 0, n - 1),
      ],
      1,
    ),
  );
  return pasos;
}

function planearHash(estado: EstadoDelConjunto, operacion: OperacionComun): Plan {
  const { casillas } = estado.configuracion;
  const { n } = estado.memoria;
  switch (operacion.tipo) {
    case 'meter': {
      const { valor } = operacion;
      const { pasos, casilla, esta } = buscar(estado, valor);
      if (esta) return { operacion, pasos, resultado: { tipo: 'ya-estaba' } };
      // Siempre queda una vacía, así que la búsqueda acaba aunque no quepa ninguno más.
      const mira = paso({ tipo: 'mira-sitio', n, casillas }, [lee('n', 0, n)], 1);
      if (n >= casillas - 1) return { operacion, pasos: [...pasos, mira], resultado: { tipo: 'llena' } };
      return {
        operacion,
        pasos: [
          ...pasos,
          mira,
          paso({ tipo: 'guarda', valor, casilla, n: n + 1 }, [
            escribe('casillas', casilla, valor),
            escribe('n', 0, n + 1),
          ]),
        ],
        resultado: { tipo: 'metido' },
      };
    }
    case 'contiene': {
      const { pasos, esta } = buscar(estado, operacion.valor);
      return { operacion, pasos, resultado: { tipo: esta ? 'esta' : 'no-esta' } };
    }
    case 'quitar': {
      const { pasos, casilla, esta } = buscar(estado, operacion.valor);
      if (!esta) return { operacion, pasos, resultado: { tipo: 'no-estaba' } };
      return {
        operacion,
        pasos: [...pasos, ...cerrarHueco(estado, casilla)],
        resultado: { tipo: 'quitado' },
      };
    }
    case 'vaciar':
      return {
        operacion,
        pasos: [
          ...porLineas(estado, 'casillas', 0, casillas).map(([desde, hasta]) =>
            paso(
              { tipo: 'borra-zona', region: 'casillas', desde, hasta },
              rango(desde, hasta).map((casilla) => escribe('casillas', casilla, VACIA)),
            ),
          ),
          paso({ tipo: 'pone-n-a-cero', antes: n, borrados: true }, [escribe('n', 0, 0)]),
        ],
        resultado: { tipo: 'vaciado' },
      };
    case 'recorrer': {
      const pasos = porLineas(estado, 'casillas', 0, casillas).map(([desde, hasta]) => {
        const contenidos = rango(desde, hasta).map((casilla) => leer(estado, 'casillas', casilla));
        return paso(
          {
            tipo: 'lee-zona',
            region: 'casillas',
            desde,
            hasta,
            elementos: contenidos.filter((contenido) => contenido !== VACIA),
          },
          contenidos.map((contenido, orden) => lee('casillas', desde + orden, contenido)),
        );
      });
      return {
        operacion,
        pasos,
        resultado: {
          tipo: 'recorrido',
          elementos: pasos.flatMap(({ hecho }) => (hecho.tipo === 'lee-zona' ? hecho.elementos : [])),
        },
      };
    }
  }
}

export const esDeHandle = (operacion: Operacion): operacion is OperacionDeHandle =>
  operacion.tipo === 'crear' || operacion.tipo === 'destruir' || operacion.tipo === 'usar';

/** Por qué no se puede hacer una operación en este conjunto, o `null` si se puede. */
export type Motivo =
  | 'fuera-del-universo'
  | 'solo-con-handles'
  | 'no-con-handles'
  | 'ranura-viva'
  | 'generacion-imposible'
  | 'solo-disperso';

const enUniverso = (estado: EstadoDelConjunto, valor: number): boolean =>
  Number.isSafeInteger(valor) && valor >= 0 && valor < estado.configuracion.universo;

export function motivoParaNoHacer(estado: EstadoDelConjunto, operacion: Operacion): Motivo | null {
  const { handles, generacion, estructura } = estado.configuracion;
  switch (operacion.tipo) {
    case 'quitar-pares':
      if (estructura !== 'disperso') return 'solo-disperso';
      return handles ? 'no-con-handles' : null;
    case 'meter':
    case 'quitar':
    case 'contiene':
      if (handles) return 'no-con-handles';
      return enUniverso(estado, operacion.valor) ? null : 'fuera-del-universo';
    case 'vaciar':
      return handles ? 'no-con-handles' : null;
    case 'recorrer':
      return null;
    case 'crear':
      if (!handles) return 'solo-con-handles';
      if (!enUniverso(estado, operacion.ranura)) return 'fuera-del-universo';
      return esMiembro(estado, operacion.ranura) ? 'ranura-viva' : null;
    case 'destruir':
    case 'usar': {
      if (!handles) return 'solo-con-handles';
      const { ranura, generacion: suya } = operacion.handle;
      if (!enUniverso(estado, ranura)) return 'fuera-del-universo';
      return Number.isSafeInteger(suya) && suya >= 0 && suya < 2 ** generacion
        ? null
        : 'generacion-imposible';
    }
  }
}

/** El plan de una operación que se puede hacer: lo que dice `motivoParaNoHacer`. */
export function planear(estado: EstadoDelConjunto, operacion: Operacion): Plan {
  if (esDeHandle(operacion)) return planearHandle(estado, operacion);
  if (operacion.tipo === 'quitar-pares') return planearDisperso(estado, operacion);
  switch (estado.configuracion.estructura) {
    case 'disperso':
      return planearDisperso(estado, operacion);
    case 'bits':
      return planearBits(estado, operacion);
    case 'hash':
      return planearHash(estado, operacion);
  }
}

// ---------------------------------------------------------------------------------------------------
// Aplicar

function conZona(memoria: Memoria, region: RegionConCasillas, escritas: Escritas): Memoria {
  switch (region) {
    case 'denso':
      return { ...memoria, denso: escritas };
    case 'disperso':
      return { ...memoria, disperso: escritas };
    case 'generaciones':
      return { ...memoria, generaciones: escritas };
    case 'palabras':
      return { ...memoria, palabras: escritas };
    case 'casillas':
      return { ...memoria, casillas: escritas };
  }
}

function escribirToque(memoria: Memoria, { region, indice, tipo, valor }: Toque): Memoria {
  if (tipo === 'lectura') return memoria;
  if (region === 'n') return { ...memoria, n: valor };
  return conZona(memoria, region, escribirCasilla(memoria[region], indice, valor));
}

export function aplicarPaso(estado: EstadoDelConjunto, { toques, destruye }: Paso): EstadoDelConjunto {
  return {
    ...estado,
    memoria: toques.reduce(escribirToque, estado.memoria),
    destruidos: destruye === undefined ? estado.destruidos : [...estado.destruidos, destruye],
  };
}

export function aplicarPlan(estado: EstadoDelConjunto, plan: Plan): EstadoDelConjunto {
  return plan.pasos.reduce(aplicarPaso, estado);
}
