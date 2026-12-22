/** Las piezas de la mesa: el objeto con sus tres datos, los bloques con sus casillas o los nodos, y los registros. */
import type { Cifra } from '#dominio/anatomia/anatomia.ts';
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { PiezaViva, RelacionViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { numeroEscrito } from '#dominio/texto/numeros.ts';
import { rango } from '../comun/numeros.ts';
import { accesosEn, cifrasDeAcceso, ultimosTocados } from '../comun/piezas.ts';
import type { Tramo } from '../comun/piezas.ts';
import type { Anatomia } from '../comun/taller.ts';
import { cuantas, hex } from '../comun/texto.ts';
import type { Paso, Resultado } from './hechos.ts';
import {
  BYTES_DEL_NODO,
  DATO,
  DEL_NODO,
  DEL_VECTOR,
  DE_LA_LISTA,
  NADA,
  OBJETO,
  cuantosHay,
  direccionesDe,
  mirar,
  nodosDe,
  vectorPorDentro,
} from './modelo.ts';
import type { Bloque, EstadoDeSecuencia, Operacion } from './modelo.ts';
import {
  CASILLAS_A_LA_VISTA,
  elDe,
  piezaDeBloque,
  piezaDeCasilla,
  piezaDeNodo,
  piezaDeVecino,
} from './relato.ts';
import type { Estado } from './tipos.ts';

const esLista = ({ datos }: Estado): boolean => datos.forma.estrategia === 'lista';
const BYTES_DEL_OBJETO = 3 * DATO;
const direccionEscrita = (direccion: number): Cifra => ({
  nombre: 'Dirección',
  valor: hex(direccion),
  categoria: 'ilustracion',
});

// ---------------------------------------------------------------------------------------------------
// El objeto: tres datos de ocho bytes

interface Campo {
  readonly direccion: number;
  readonly nombre: string;
  readonly ingles: string;
  readonly explicacion: string;
}

const DEL_OBJETO: Readonly<Record<'vector' | 'lista', Readonly<Record<string, Campo>>>> = {
  vector: {
    inicio: {
      direccion: DEL_VECTOR.inicio,
      nombre: 'Dónde empieza el bloque',
      ingles: 'begin',
      explicacion: 'De aquí sale la dirección de cualquier número: esta más ocho veces su posición.',
    },
    fin: {
      direccion: DEL_VECTOR.fin,
      nombre: 'Dónde acaban los números',
      ingles: 'end',
      explicacion: 'Es la primera casilla libre. Restándole el principio salen los que hay.',
    },
    tope: {
      direccion: DEL_VECTOR.tope,
      nombre: 'Dónde acaba el bloque',
      ingles: 'end of storage',
      explicacion: 'Cuando los números llegan hasta aquí no cabe ninguno más.',
    },
  },
  lista: {
    primero: {
      direccion: DE_LA_LISTA.primero,
      nombre: 'El primer nodo',
      ingles: 'next',
      explicacion: 'Por aquí empieza cualquier recorrido. Con la lista vacía señala a la propia lista.',
    },
    ultimo: {
      direccion: DE_LA_LISTA.ultimo,
      nombre: 'El último nodo',
      ingles: 'previous',
      explicacion: 'Gracias a él, añadir por el final no obliga a recorrer nada.',
    },
    cuantos: {
      direccion: DE_LA_LISTA.cuantos,
      nombre: 'Cuántos hay',
      ingles: 'size',
      explicacion: 'Sin esta cuenta, saber cuántos hay costaría un recorrido.',
    },
  },
};

function examinarObjeto(estado: Estado): PiezaViva {
  const { datos } = estado;
  const { estrategia } = datos.forma;
  const partes = Object.keys(DEL_OBJETO[estrategia]).map((campo): IdPieza => `objeto/${campo}`);
  const comun = { id: 'objeto', padre: null, partes, relaciones: [] } as const;
  if (estrategia === 'lista')
    return {
      ...comun,
      nombre: 'La lista',
      ingles: 'std::list',
      valor: cuantas(cuantosHay(datos), 'número', 'números'),
      explicacion:
        'Son 24 bytes: dónde está el primer nodo, dónde está el último y cuántos hay. Cada número vive en un nodo suyo.',
    };
  const { n, capacidad } = vectorPorDentro(datos);
  return {
    ...comun,
    nombre: 'El vector',
    ingles: 'std::vector',
    valor:
      capacidad === 0
        ? 'Vacío y sin bloque'
        : `${numeroEscrito(n)} de ${cuantas(capacidad, 'casilla', 'casillas')}`,
    explicacion:
      'Son 24 bytes: dónde empieza el bloque, dónde acaban los números y dónde acaba el bloque. Los números están fuera, en el bloque.',
  };
}

function loQueSenala(estado: Estado, direccion: number): readonly RelacionViva[] {
  const explicacion = 'Guarda su dirección.';
  if (esLista(estado)) {
    const hacia = piezaDeVecino(direccion);
    return nodosVisibles(estado).includes(direccion) ? [{ tipo: 'apunta', hacia, explicacion }] : [];
  }
  return estado.datos.cabecera.bloques.some((uno) => uno.direccion === direccion)
    ? [{ tipo: 'apunta', hacia: piezaDeBloque(direccion), explicacion }]
    : [];
}

function examinarCampo(estado: Estado, cual: string): PiezaViva | null {
  const { datos } = estado;
  const campo = DEL_OBJETO[datos.forma.estrategia][cual];
  if (campo === undefined) return null;
  const { direccion, nombre, ingles, explicacion } = campo;
  const guarda = mirar(datos.memoria, direccion);
  return {
    id: `objeto/${cual}`,
    padre: 'objeto',
    nombre,
    ingles,
    valor:
      cual === 'cuantos'
        ? numeroEscrito(guarda)
        : guarda === NADA
          ? 'A ninguna parte'
          : guarda === OBJETO
            ? 'A la propia lista'
            : hex(guarda),
    explicacion,
    cifras: cifrasDeAcceso(estado, { desde: direccion, bytes: DATO }),
    partes: [],
    relaciones: cual === 'cuantos' ? [] : loQueSenala(estado, guarda),
  };
}

// ---------------------------------------------------------------------------------------------------
// Los bloques del vector

/** El que tiene ahora el vector. Durante una mudanza hay otro recién pedido. */
const elEnUso = ({ datos }: Estado): number => mirar(datos.memoria, DEL_VECTOR.inicio);

const casillaEn = ({ direccion, capacidad }: Bloque, lugar: number): number | null => {
  const casilla = Math.floor((lugar - direccion) / DATO);
  return casilla >= 0 && casilla < capacidad ? casilla : null;
};

const CASILLAS = new WeakMap<Estado, ReadonlyMap<number, readonly number[]>>();

/** De cada bloque que se enseña por dentro, las casillas que se ven. */
function casillasVisibles(estado: Estado): ReadonlyMap<number, readonly number[]> {
  const guardadas = CASILLAS.get(estado);
  if (guardadas !== undefined) return guardadas;
  const { datos, medida } = estado;
  const visibles = new Map(
    datos.cabecera.bloques
      .filter(({ suerte }) => suerte !== 'devuelto')
      .map((bloque): readonly [number, readonly number[]] => {
        const todas = rango(0, bloque.capacidad);
        if (todas.length <= CASILLAS_A_LA_VISTA) return [bloque.direccion, todas];
        const tocadas = ultimosTocadosDe(medida.traza, bloque);
        return [bloque.direccion, todas.filter((casilla) => tocadas.has(casilla))];
      }),
  );
  CASILLAS.set(estado, visibles);
  return visibles;
}

/** Una copia toca de una vez las casillas de una línea entera: se miran las ocho. */
function ultimosTocadosDe(traza: Estado['medida']['traza'], bloque: Bloque): ReadonlySet<number> {
  const una = traza.flatMap(({ direccion, bytes, ...resto }) =>
    rango(0, Math.ceil(bytes / DATO)).map((orden) => ({
      ...resto,
      direccion: direccion + orden * DATO,
      bytes: DATO,
    })),
  );
  return ultimosTocados(una, CASILLAS_A_LA_VISTA, (direccion) => casillaEn(bloque, direccion));
}

const SUERTES: Readonly<Record<Bloque['suerte'], (casillas: string, n: number) => string>> = {
  'recien-pedido': (casillas) => `${casillas}, recién pedido`,
  'en-uso': (casillas, n) => `${casillas}, ${numeroEscrito(n)} con número`,
  devuelto: (casillas) => `${casillas}, devuelto`,
};

function examinarBloques(estado: Estado): PiezaViva {
  const { bloques } = estado.datos.cabecera;
  const devueltos = bloques.filter(({ suerte }) => suerte === 'devuelto').length;
  const suyos = bloques.length - devueltos;
  return {
    id: 'bloques',
    padre: null,
    nombre: 'Los bloques',
    ingles: 'heap blocks',
    termino: 'memoria-dinamica',
    valor:
      bloques.length === 0
        ? 'Ninguno'
        : `${numeroEscrito(suyos)} en uso${devueltos === 0 ? '' : ` y ${cuantas(devueltos, 'devuelto', 'devueltos')}`}`,
    explicacion:
      devueltos === 0
        ? 'El vector pide a `malloc` un bloque para todos sus números.'
        : 'Los devueltos ya no son del vector. Están aquí para ver dónde quedan los huecos, y desaparecen cuando un bloque nuevo cae encima.',
    partes: bloques.map(({ direccion }) => piezaDeBloque(direccion)),
    relaciones: [],
  };
}

function examinarBloque(estado: Estado, bloque: Bloque): PiezaViva {
  const { direccion, capacidad, suerte } = bloque;
  const n = suerte === 'en-uso' ? cuantosHay(estado.datos) : 0;
  const visibles = casillasVisibles(estado).get(direccion) ?? [];
  const explicaciones: Readonly<Record<Bloque['suerte'], string>> = {
    'recien-pedido': 'Los números se están copiando aquí. El vector todavía apunta al otro bloque.',
    'en-uso': 'Las casillas están seguidas. La de la posición k empieza a 8k bytes del principio.',
    devuelto: '`malloc` puede dárselo a cualquiera. Un puntero que señale aquí ya no vale.',
  };
  return {
    id: piezaDeBloque(direccion),
    padre: 'bloques',
    nombre: `Bloque de ${hex(direccion)}`,
    valor: SUERTES[suerte](cuantas(capacidad, 'casilla', 'casillas'), n),
    explicacion: explicaciones[suerte],
    cifras: [
      { nombre: 'Bytes', valor: numeroEscrito(capacidad * DATO), categoria: 'ilustracion' },
      ...cifrasDeAcceso(estado, { desde: direccion, bytes: capacidad * DATO }),
    ],
    partes: visibles.map((casilla) => piezaDeCasilla(direccion, casilla)),
    relaciones: [],
  };
}

function examinarCasilla(estado: Estado, bloque: Bloque, casilla: number): PiezaViva {
  const { datos, medida } = estado;
  const direccion = bloque.direccion + casilla * DATO;
  const tramo: Tramo = { desde: direccion, bytes: DATO };
  const enUso = bloque.suerte === 'en-uso';
  // En un bloque a medio llenar solo cuenta lo que ha escrito esta operación: lo demás es de quien lo tuvo antes.
  const escrita = accesosEn(medida.traza, tramo).some(({ tipo }) => tipo === 'escritura');
  const ocupada = enUso ? casilla < cuantosHay(datos) : escrita;
  return {
    id: piezaDeCasilla(bloque.direccion, casilla),
    padre: piezaDeBloque(bloque.direccion),
    nombre: `Casilla ${numeroEscrito(casilla)} de ${hex(bloque.direccion)}`,
    valor: ocupada ? numeroEscrito(mirar(datos.memoria, direccion)) : 'Libre',
    explicacion: ocupada
      ? enUso
        ? `Es ${elDe(casilla)}.`
        : 'Ya tiene su número. Falta que el vector sepa que está aquí.'
      : enUso
        ? 'Está pedida y no guarda ninguno de los números. Puede haber algo escrito, y no significa nada.'
        : 'Nadie ha escrito todavía en ella desde que se pidió el bloque.',
    cifras: [direccionEscrita(direccion), ...cifrasDeAcceso(estado, tramo)],
    partes: [],
    relaciones: [],
  };
}

// ---------------------------------------------------------------------------------------------------
// Los nodos de la lista

const NODOS = new WeakMap<Estado, readonly number[]>();

/** Los que se enseñan, en el orden en que se recorren, y al final el que está sin enganchar. */
function nodosVisibles(estado: Estado): readonly number[] {
  const guardados = NODOS.get(estado);
  if (guardados !== undefined) return guardados;
  const { datos, medida } = estado;
  const { suelto } = datos.cabecera;
  const todos = nodosDe(datos);
  const son = new Set(todos);
  const nodoDe = (direccion: number): number | null =>
    [direccion, direccion - DEL_NODO.anterior, direccion - DEL_NODO.valor].find((uno) => son.has(uno)) ??
    null;
  const tocados = ultimosTocados(medida.traza, CASILLAS_A_LA_VISTA, nodoDe);
  const visibles = [
    ...(todos.length <= CASILLAS_A_LA_VISTA ? todos : todos.filter((nodo) => tocados.has(nodo))),
    ...(suelto === null ? [] : [suelto]),
  ];
  NODOS.set(estado, visibles);
  return visibles;
}

function examinarNodos(estado: Estado): PiezaViva {
  const n = cuantosHay(estado.datos);
  return {
    id: 'nodos',
    padre: null,
    nombre: 'Los nodos',
    ingles: 'nodes',
    termino: 'memoria-dinamica',
    valor: cuantas(n, 'nodo', 'nodos'),
    explicacion:
      'Cada uno se pide por separado. Ocupa 24 bytes, y con lo que necesita `malloc`, 32: cuatro veces lo que mide el número.',
    partes: nodosVisibles(estado).map(piezaDeNodo),
    relaciones: [],
  };
}

function examinarNodo(estado: Estado, nodo: number): PiezaViva {
  const { datos } = estado;
  const { memoria, cabecera } = datos;
  const suelto = cabecera.suelto === nodo;
  const posicion = nodosDe(datos).indexOf(nodo);
  const [siguiente, anterior] = suelto
    ? [NADA, NADA]
    : [mirar(memoria, nodo + DEL_NODO.siguiente), mirar(memoria, nodo + DEL_NODO.anterior)];
  const visibles = nodosVisibles(estado);
  const sePuedeVer = (otro: number): boolean => otro === OBJETO || visibles.includes(otro);
  const relaciones: readonly RelacionViva[] = [
    ...(sePuedeVer(siguiente)
      ? [
          {
            tipo: 'apunta',
            hacia: piezaDeVecino(siguiente),
            explicacion: 'Va detrás. Hasta leer este nodo no se sabe dónde está.',
          } as const,
        ]
      : []),
    ...(sePuedeVer(anterior) && anterior !== siguiente
      ? [
          {
            tipo: 'apunta',
            hacia: piezaDeVecino(anterior),
            explicacion:
              'Va delante. Sirve para recorrerla al revés y para quitar este nodo sin buscar el de antes.',
          } as const,
        ]
      : []),
  ];
  return {
    id: piezaDeNodo(nodo),
    padre: 'nodos',
    nombre: `Nodo de ${hex(nodo)}`,
    ingles: 'node',
    valor: numeroEscrito(mirar(memoria, nodo + DEL_NODO.valor)),
    explicacion: suelto
      ? 'Ya guarda su número. No está en la lista, porque nadie lo señala.'
      : `Es ${elDe(posicion)}. Guarda dónde está el siguiente, dónde está el anterior y su número, 8 bytes cada cosa.`,
    cifras: cifrasDeAcceso(estado, { desde: nodo, bytes: BYTES_DEL_NODO }),
    partes: [],
    relaciones,
  };
}

// ---------------------------------------------------------------------------------------------------
// Los registros

function examinarPuntero(estado: Estado): PiezaViva {
  const { datos } = estado;
  const { puntero } = datos.cabecera;
  const comun = {
    id: 'puntero',
    padre: null,
    nombre: 'La dirección guardada',
    ingles: 'pointer',
    partes: [],
  } as const;
  if (puntero === null)
    return {
      ...comun,
      valor: 'Ninguna',
      explicacion: 'El programa puede guardarse dónde está un número para volver a él sin buscarlo.',
      relaciones: [],
    };
  const { direccion, valor, suerte } = puntero;
  const posicion = direccionesDe(datos).indexOf(direccion);
  const explicaciones: Readonly<Record<typeof suerte, string>> = {
    vale: `Es donde está el ${numeroEscrito(valor)}, ${elDe(posicion)}.`,
    corrido: `Se apuntó cuando allí estaba el ${numeroEscrito(valor)}. Los números se han corrido, y en esa casilla ${posicion === -1 ? 'ya no hay ninguno' : 'hay otro'}.`,
    perdido: `Se apuntó cuando allí estaba el ${numeroEscrito(valor)}. Esa memoria se ha devuelto. La dirección es la misma y no hay nada en ella que lo diga.`,
  };
  const cual = esLista(estado) ? direccion - DEL_NODO.valor : posicion;
  const seVe = esLista(estado)
    ? nodosVisibles(estado).includes(cual)
    : (casillasVisibles(estado).get(elEnUso(estado)) ?? []).includes(cual);
  return {
    ...comun,
    ...(suerte === 'perdido' ? { termino: 'puntero-colgante' } : {}),
    valor: `${hex(direccion)}${suerte === 'vale' ? '' : suerte === 'corrido' ? ', donde ya hay otra cosa' : ', de memoria devuelta'}`,
    explicacion: explicaciones[suerte],
    relaciones:
      suerte === 'perdido' || !seVe
        ? []
        : [
            {
              tipo: 'apunta',
              hacia: esLista(estado) ? piezaDeNodo(cual) : piezaDeCasilla(elEnUso(estado), cual),
              explicacion: 'Guarda su dirección. Si se mueve, nadie le avisa.',
            },
          ],
  };
}

function examinarSuma({ datos }: Estado): PiezaViva {
  const { lleva } = datos.cabecera;
  return {
    id: 'suma',
    padre: null,
    nombre: 'Lo que lleva sumado',
    valor: lleva === null ? 'Nada' : numeroEscrito(lleva),
    explicacion:
      lleva === null
        ? 'Solo se usa al recorrer.'
        : 'El programa lo tiene en un registro del procesador: sumarle algo no toca la memoria.',
    partes: [],
    relaciones: [],
  };
}

function examinarCursor(estado: Estado): PiezaViva {
  const { va } = estado.datos.cabecera;
  return {
    id: 'cursor',
    padre: null,
    nombre: 'Por dónde va',
    valor: va === null ? 'En ningún nodo' : va === OBJETO ? 'De vuelta en la lista' : hex(va),
    explicacion:
      'La dirección del nodo que toca ahora. Se acaba de leer en el anterior, y hasta tenerla no se puede pedir nada de él.',
    partes: [],
    relaciones:
      va !== null && nodosVisibles(estado).includes(va)
        ? [{ tipo: 'apunta', hacia: piezaDeNodo(va), explicacion: 'Es el nodo al que ha llegado.' }]
        : [],
  };
}

// ---------------------------------------------------------------------------------------------------

const PATRON_DE_BLOQUE = /^bloques\/([0-9a-f]+)(?:\/(0|[1-9]\d*))?$/u;
const PATRON_DE_NODO = /^nodos\/([0-9a-f]+)$/u;
const PATRON_DE_CAMPO = /^objeto\/([a-z]+)$/u;

function examinarEnLaLista(estado: Estado, id: IdPieza): PiezaViva | null {
  if (id === 'nodos') return examinarNodos(estado);
  if (id === 'cursor') return examinarCursor(estado);
  const nodo = Number.parseInt(PATRON_DE_NODO.exec(id)?.[1] ?? '', 16);
  return nodosVisibles(estado).includes(nodo) && piezaDeNodo(nodo) === id ? examinarNodo(estado, nodo) : null;
}

function examinarEnElVector(estado: Estado, id: IdPieza): PiezaViva | null {
  if (id === 'bloques') return examinarBloques(estado);
  const [, direccion = '', casilla] = PATRON_DE_BLOQUE.exec(id) ?? [];
  const bloque = estado.datos.cabecera.bloques.find(
    (uno) => uno.direccion === Number.parseInt(direccion, 16) && id.startsWith(piezaDeBloque(uno.direccion)),
  );
  if (bloque === undefined) return null;
  if (casilla === undefined) return examinarBloque(estado, bloque);
  return casillasVisibles(estado).get(bloque.direccion)?.includes(Number(casilla)) === true
    ? examinarCasilla(estado, bloque, Number(casilla))
    : null;
}

function examinar(estado: Estado, id: IdPieza): PiezaViva | null {
  if (id === 'objeto') return examinarObjeto(estado);
  if (id === 'puntero') return examinarPuntero(estado);
  if (id === 'suma') return examinarSuma(estado);
  const campo = PATRON_DE_CAMPO.exec(id)?.[1];
  if (campo !== undefined) return examinarCampo(estado, campo);
  return esLista(estado) ? examinarEnLaLista(estado, id) : examinarEnElVector(estado, id);
}

export const anatomia: Anatomia<EstadoDeSecuencia, Operacion, Paso, Resultado> = {
  contadores: ['escrituras', 'saltos', 'lineas', 'fallos'],
  ocupa: (datos) => [
    { desde: OBJETO, bytes: BYTES_DEL_OBJETO },
    ...(datos.forma.estrategia === 'lista'
      ? nodosDe(datos).map((nodo) => ({ desde: nodo, bytes: BYTES_DEL_NODO }))
      : datos.cabecera.bloques
          .filter(({ suerte }) => suerte !== 'devuelto')
          .map(({ direccion, capacidad }) => ({ desde: direccion, bytes: capacidad * DATO }))),
  ],
  quienVive: (estado, { desde, bytes }) => {
    const toca = (suyo: number, cuantos: number): boolean => suyo < desde + bytes && desde < suyo + cuantos;
    return [
      ...(toca(OBJETO, BYTES_DEL_OBJETO) ? ['objeto' as const] : []),
      ...(esLista(estado)
        ? nodosVisibles(estado)
            .filter((nodo) => toca(nodo, BYTES_DEL_NODO))
            .map(piezaDeNodo)
        : [...casillasVisibles(estado)].flatMap(([bloque, casillas]) =>
            casillas
              .filter((casilla) => toca(bloque + casilla * DATO, DATO))
              .map((casilla) => piezaDeCasilla(bloque, casilla)),
          )),
    ];
  },
  piezas: (estado) => ['objeto', ...(esLista(estado) ? ['nodos', 'cursor'] : ['bloques']), 'puntero', 'suma'],
  examinar,
};
