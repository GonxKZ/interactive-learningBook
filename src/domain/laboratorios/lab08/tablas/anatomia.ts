/** Las piezas de las tablas: sus casillas, sus bytes de control, los nodos sueltos y cada clave, que viaja. */
import type { Cifra } from '#dominio/anatomia/anatomia.ts';
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { numeroEscrito } from '#dominio/texto/numeros.ts';
import { rango } from '../comun/numeros.ts';
import { accesosEn, cifrasDeAcceso } from '../comun/piezas.ts';
import type { Tramo } from '../comun/piezas.ts';
import type { Anatomia } from '../comun/taller.ts';
import { cuantas, decimal, hex } from '../comun/texto.ts';
import type { Paso, Resultado } from './hechos.ts';
import {
  CAPACIDAD_MAXIMA,
  CASILLA,
  CONTROL_LAPIDA,
  CONTROL_VACIA,
  GRUPO,
  LAPIDA,
  NINGUNO,
  NODO,
  bastaConRehacerla,
  bytesDeTabla,
  claveEn,
  direccionDeCasilla,
  distancia,
  etiquetaDe,
  huellaDe,
  maximoDe,
  mirar,
  nodosDe,
  principioDe,
  sitioDe,
} from './modelo.ts';
import type { EstadoDeTabla, NodoALaVista, Operacion, Tabla } from './modelo.ts';
import { dondeSeEncuentra } from './planes.ts';
import { etiquetaEn, piezaDeClave, piezaDeNodo } from './relato.ts';
import type { Estado } from './tipos.ts';

/** Con más casillas que estas, solo se enseñan las que tienen algo y las que toca la operación. */
const CASILLAS_A_LA_VISTA = 64;

interface NodoColgado extends NodoALaVista {
  /** El cubo del que cuelga, de la tabla nueva o de la vieja. */
  readonly cubo: IdPieza;
}

/** Dónde está cada cosa. Se calcula una vez por estado de la memoria. */
interface Plano {
  /** De cada clave repetida, la casilla en la que la encuentran las búsquedas, o `null` si ya no llegan a ninguna. */
  readonly repetidas: ReadonlyMap<number, number | null>;
  /** La casilla o el nodo donde está cada clave. Si está repetida, donde la encuentran las búsquedas. */
  readonly claves: ReadonlyMap<number, IdPieza>;
  readonly nodos: ReadonlyMap<number, NodoColgado>;
}

const PLANOS = new WeakMap<EstadoDeTabla, Plano>();

function levantarPlano(datos: EstadoDeTabla): Plano {
  const { forma, memoria, cabecera } = datos;
  const { tabla, vieja } = cabecera;
  const repetidas = new Map<number, number | null>();
  const claves = new Map<number, IdPieza>();
  const nodos = new Map<number, NodoColgado>();
  // Primero la nueva: durante la mudanza, lo que ya ha pasado está en las dos.
  for (const [zona, suya] of [
    [forma.estrategia === 'listas' ? 'cubos' : 'casillas', tabla],
    ['vieja', vieja],
  ] as const) {
    if (suya === null) continue;
    for (const sitio of rango(0, suya.capacidad)) {
      const id = `${zona}/${sitio}`;
      if (forma.estrategia === 'listas') {
        for (const nodo of nodosDe(memoria, suya, sitio)) {
          if (nodos.has(nodo.direccion)) continue;
          nodos.set(nodo.direccion, { ...nodo, cubo: id });
          claves.set(nodo.clave, piezaDeNodo(nodo.direccion));
        }
        continue;
      }
      const clave = claveEn(memoria, suya, sitio);
      if (clave === null) continue;
      if (!claves.has(clave)) claves.set(clave, id);
      else if (zona === 'casillas') repetidas.set(clave, dondeSeEncuentra(datos, clave));
    }
  }
  for (const [clave, casilla] of repetidas) if (casilla !== null) claves.set(clave, `casillas/${casilla}`);
  return { claves, nodos, repetidas };
}

function planoDe(datos: EstadoDeTabla): Plano {
  const guardado = PLANOS.get(datos);
  if (guardado !== undefined) return guardado;
  const plano = levantarPlano(datos);
  PLANOS.set(datos, plano);
  return plano;
}

const tramoDeCasilla = (tabla: Tabla, casilla: number): Tramo => ({
  desde: direccionDeCasilla(tabla, casilla),
  bytes: CASILLA,
});
const tramoDeControl = (control: number, casilla: number): Tramo => ({ desde: control + casilla, bytes: 1 });

/** Los sitios de una tabla que se enseñan. */
function visibles({ datos, medida }: Estado, tabla: Tabla): readonly number[] {
  const todos = rango(0, tabla.capacidad);
  if (tabla.capacidad <= CASILLAS_A_LA_VISTA) return todos;
  const { memoria, forma } = datos;
  return todos.filter((sitio) => {
    const contenido = mirar(memoria, direccionDeCasilla(tabla, sitio));
    const conAlgo =
      forma.estrategia === 'listas'
        ? contenido !== NINGUNO
        : claveEn(memoria, tabla, sitio) !== null || esLapida(datos, tabla, sitio);
    return conAlgo || accesosEn(medida.traza, tramoDeCasilla(tabla, sitio)).length > 0;
  });
}

const esLapida = ({ memoria }: EstadoDeTabla, tabla: Tabla, sitio: number): boolean =>
  tabla.control === null
    ? mirar(memoria, direccionDeCasilla(tabla, sitio)) === LAPIDA
    : mirar(memoria, tabla.control + sitio) === CONTROL_LAPIDA;

const PALABRA_DE_SITIO = { listas: 'cubo', lineal: 'casilla', 'robin-hood': 'casilla', control: 'grupo' };

/** «Le toca la casilla 5», con lo lejos que ha quedado de ella. */
function situar(
  { forma, cabecera: { tabla } }: EstadoDeTabla,
  clave: number,
  casilla: number | null,
): string {
  const sitio = `Por su huella le toca ${forma.estrategia === 'lineal' || forma.estrategia === 'robin-hood' ? 'la' : 'el'} ${PALABRA_DE_SITIO[forma.estrategia]} ${sitioDe(forma, tabla, clave)}`;
  if (casilla === null || forma.estrategia === 'listas') return `${sitio}.`;
  if (forma.estrategia === 'control') {
    const suyo = Math.floor(casilla / GRUPO) === sitioDe(forma, tabla, clave);
    return suyo ? `${sitio}, y ahí está.` : `${sitio}, que estaba lleno, y fue a otro.`;
  }
  const lejos = distancia(forma, tabla, clave, casilla);
  return lejos === 0
    ? `${sitio}, y ahí está.`
    : `${sitio}, y ha quedado ${cuantas(lejos, 'casilla', 'casillas')} más allá.`;
}

function examinarSitio(estado: Estado, zona: 'casillas' | 'cubos' | 'vieja', sitio: number): PiezaViva {
  const { datos } = estado;
  const { forma, memoria, cabecera } = datos;
  const { claves, nodos, repetidas } = planoDe(datos);
  const tabla = zona === 'vieja' ? (cabecera.vieja ?? cabecera.tabla) : cabecera.tabla;
  const id = `${zona}/${sitio}`;
  const comun = { id, padre: zona, cifras: cifrasDeAcceso(estado, tramoDeCasilla(tabla, sitio)) };
  const deLaVieja = zona === 'vieja' ? ' de la tabla vieja' : '';
  if (forma.estrategia === 'listas') {
    const colgados = [...nodos.values()].filter(({ cubo }) => cubo === id);
    const primero = colgados[0];
    return {
      ...comun,
      nombre: `Cubo ${sitio}${deLaVieja}`,
      ingles: 'bucket',
      valor: cuantas(colgados.length, 'nodo', 'nodos'),
      explicacion:
        primero === undefined
          ? 'No señala a ningún nodo. Una búsqueda que cae aquí ha acabado.'
          : `Guarda la dirección ${hex(primero.direccion)}, donde está el primer nodo de su lista.`,
      partes: colgados.map(({ direccion }) => piezaDeNodo(direccion)),
      relaciones: [],
    };
  }
  const clave = claveEn(memoria, tabla, sitio);
  const nombre = `Casilla ${sitio}${deLaVieja}`;
  if (clave === null)
    return {
      ...comun,
      nombre,
      ingles: 'slot',
      ...(esLapida(datos, tabla, sitio)
        ? {
            valor: 'Lápida',
            termino: 'lapida',
            explicacion:
              'Aquí hubo una clave. La marca dice que se puede volver a ocupar, pero que quien busca tiene que seguir.',
          }
        : { valor: 'Vacía', explicacion: 'Aquí no hay ninguna clave.' }),
      partes: [],
      relaciones: [],
    };
  const suya = claves.get(clave) === id;
  const repetida = repetidas.get(clave);
  return {
    ...comun,
    nombre,
    ingles: 'slot',
    valor: numeroEscrito(clave),
    explicacion:
      zona === 'vieja'
        ? suya
          ? 'Su clave aún no ha pasado a la tabla nueva.'
          : 'Su clave ya está copiada en la tabla nueva.'
        : repetida === undefined || repetida === sitio
          ? situar(datos, clave, sitio)
          : `La ${numeroEscrito(clave)} está repetida, y las búsquedas ${repetida === null ? 'no llegan a ninguna de las copias' : `encuentran la de la casilla ${repetida}`}.`,
    partes: suya ? [piezaDeClave(clave)] : [],
    relaciones: [],
  };
}

function examinarControl(estado: Estado, control: number, casilla: number): PiezaViva {
  const { memoria } = estado.datos;
  const byte = mirar(memoria, control + casilla) ?? CONTROL_VACIA;
  const cuenta =
    byte === CONTROL_VACIA
      ? 'La casilla está vacía. Una búsqueda que ve este byte no pasa a otro grupo.'
      : byte === CONTROL_LAPIDA
        ? 'La casilla tiene una lápida: se puede ocupar, pero no corta las búsquedas.'
        : 'La casilla está ocupada, y estos son los bits bajos de la huella de su clave.';
  return {
    id: `control/${casilla}`,
    padre: `grupos/${Math.floor(casilla / GRUPO)}`,
    nombre: `Control de la casilla ${casilla}`,
    ingles: 'control byte',
    termino: 'byte-de-control',
    valor: etiquetaEn(byte),
    explicacion: cuenta,
    cifras: cifrasDeAcceso(estado, tramoDeControl(control, casilla)),
    partes: [],
    relaciones: visibles(estado, estado.datos.cabecera.tabla).includes(casilla)
      ? [
          {
            tipo: 'describe',
            hacia: `casillas/${casilla}`,
            explicacion: 'Habla de ella sin tener que leerla.',
          },
        ]
      : [],
  };
}

function examinarGrupo(estado: Estado, control: number, grupo: number): PiezaViva {
  const { datos } = estado;
  const casillas = rango(grupo * GRUPO, (grupo + 1) * GRUPO);
  const cuantos = (byte: number): number =>
    casillas.filter((casilla) => mirar(datos.memoria, control + casilla) === byte).length;
  const [vacias, lapidas] = [cuantos(CONTROL_VACIA), cuantos(CONTROL_LAPIDA)];
  return {
    id: `grupos/${grupo}`,
    padre: 'control',
    nombre: `Grupo ${grupo}`,
    ingles: 'group',
    valor: `${cuantas(GRUPO - vacias - lapidas, 'ocupada', 'ocupadas')} de ${GRUPO}`,
    explicacion:
      vacias === 0
        ? 'No le queda ninguna casilla vacía: quien no encuentre aquí su clave tiene que mirar en otro grupo.'
        : `Le ${vacias === 1 ? 'queda' : 'quedan'} ${cuantas(vacias, 'casilla vacía', 'casillas vacías')}: quien no encuentre aquí su clave ha terminado.`,
    cifras: cifrasDeAcceso(estado, { desde: control + grupo * GRUPO, bytes: GRUPO }),
    partes: casillas.map((casilla) => `control/${casilla}`),
    relaciones: [],
  };
}

function examinarNodo(estado: Estado, direccion: number): PiezaViva | null {
  const nodo = planoDe(estado.datos).nodos.get(direccion);
  if (nodo === undefined) return null;
  const { clave, siguiente, cubo } = nodo;
  return {
    id: piezaDeNodo(direccion),
    padre: cubo,
    nombre: `Nodo de ${hex(direccion)}`,
    ingles: 'node',
    termino: 'encadenamiento',
    valor: `La ${numeroEscrito(clave)}${siguiente === NINGUNO ? ', la última' : ''}`,
    explicacion:
      siguiente === NINGUNO
        ? 'Son dieciséis bytes: la clave y un puntero a cero, que dice que la lista acaba aquí.'
        : `Son dieciséis bytes: la clave y la dirección del nodo siguiente, ${hex(siguiente)}.`,
    cifras: cifrasDeAcceso(estado, { desde: direccion, bytes: NODO }),
    partes: [piezaDeClave(clave)],
    relaciones:
      siguiente === NINGUNO
        ? []
        : [
            {
              tipo: 'apunta',
              hacia: piezaDeNodo(siguiente),
              explicacion: 'Es la única manera de saber dónde está el siguiente.',
            },
          ],
  };
}

function examinarClave({ datos }: Estado, clave: number): PiezaViva | null {
  const padre = planoDe(datos).claves.get(clave);
  if (padre === undefined) return null;
  const casilla = padre.startsWith('casillas/') ? Number(padre.slice('casillas/'.length)) : null;
  return {
    id: piezaDeClave(clave),
    padre,
    nombre: `La clave ${numeroEscrito(clave)}`,
    ingles: 'key',
    valor: 'Dentro',
    explicacion: situar(datos, clave, casilla),
    partes: [],
    relaciones: [],
  };
}

/** La operación de la que se habla: la que está en marcha o, si no hay ninguna, la última. */
const operacionDeAhora = ({ enCurso, terminadas }: Estado): Operacion | null =>
  enCurso?.operacion ?? terminadas.at(-1)?.operacion ?? null;

function examinarHuella(estado: Estado): PiezaViva | null {
  const operacion = operacionDeAhora(estado);
  if (operacion === null) return null;
  const { clave } = operacion;
  const { forma, cabecera } = estado.datos;
  const { tabla } = cabecera;
  const huella = huellaDe(forma, clave);
  const sitio = sitioDe(forma, tabla, clave);
  const orden = estado.terminadas.length + (estado.enCurso === null ? 0 : 1);
  const bits = Math.log2(tabla.capacidad);
  const explicacion = {
    listas: `Sus ${bits} bits más bajos eligen el cubo ${sitio}.`,
    lineal: `Sus ${bits} bits más bajos eligen la casilla ${sitio}, donde empieza la búsqueda.`,
    'robin-hood': `Sus ${bits} bits más bajos eligen la casilla ${sitio}, donde empieza la búsqueda.`,
    control: `Los siete bits de abajo dan la etiqueta, ${etiquetaEn(etiquetaDe(forma, clave))}. Los de encima eligen el grupo ${sitio}.`,
  }[forma.estrategia];
  const hacia = {
    listas: `cubos/${sitio}`,
    lineal: `casillas/${sitio}`,
    'robin-hood': `casillas/${sitio}`,
    control: `grupos/${sitio}`,
  }[forma.estrategia];
  const seVe = forma.estrategia === 'control' || visibles(estado, tabla).includes(sitio);
  return {
    id: 'huella',
    padre: null,
    nombre: `La huella de la clave ${numeroEscrito(clave)}`,
    ingles: 'hash',
    valor: `0x${huella.toString(16).padStart(8, '0')}`,
    explicacion: `La función hash mezcla la clave con una semilla y siempre da lo mismo. ${explicacion}`,
    cifras: [{ nombre: 'La pide', valor: `la operación ${numeroEscrito(orden)}`, categoria: 'ilustracion' }],
    partes: [],
    relaciones: seVe ? [{ tipo: 'apunta', hacia, explicacion: 'Es donde hay que empezar a mirar.' }] : [],
  };
}

/** Lo que hará la próxima clave que no quepa. */
function loQuePasaAlLlenarse({ forma, cabecera: { tabla, n } }: EstadoDeTabla): string {
  const quien =
    forma.estrategia === 'listas'
      ? 'La próxima clave nueva'
      : 'La próxima clave que necesite una casilla vacía';
  const alTope = tabla.capacidad === CAPACIDAD_MAXIMA;
  if (alTope && n >= maximoDe(forma, tabla.capacidad))
    return `Está llena, y esta mesa no pasa de ${CAPACIDAD_MAXIMA} ${forma.estrategia === 'listas' ? 'cubos' : 'casillas'}.`;
  return alTope || bastaConRehacerla(forma, tabla, n)
    ? `${quien} obligará a hacer otra tabla igual, sin las lápidas.`
    : `${quien} la hará crecer.`;
}

function examinarTabla({ datos }: Estado): PiezaViva {
  const { forma, cabecera } = datos;
  const { tabla, vieja, n, libres } = cabecera;
  const lapidas =
    forma.estrategia === 'listas'
      ? 0
      : rango(0, tabla.capacidad).filter((sitio) => esLapida(datos, tabla, sitio)).length;
  const cifras: Cifra[] = [
    { nombre: 'Llena al', valor: `${decimal((n * 100) / tabla.capacidad)} %`, categoria: 'ilustracion' },
  ];
  if (forma.borrado === 'lapidas')
    cifras.push({ nombre: 'Lápidas', valor: numeroEscrito(lapidas), categoria: 'ilustracion' });
  const sitios = forma.estrategia === 'listas' ? 'cubos' : 'casillas';
  return {
    id: 'tabla',
    padre: null,
    nombre: 'La tabla',
    ingles: 'hash table',
    termino: 'factor-de-carga',
    valor: `${cuantas(n, 'clave', 'claves')} en ${tabla.capacidad} ${sitios}`,
    explicacion:
      vieja !== null
        ? `Está creciendo: las claves pasan de una tabla de ${vieja.capacidad} ${sitios} a esta.`
        : libres > 0
          ? `Puede ocupar ${cuantas(libres, `${sitios === 'cubos' ? 'nodo' : 'casilla vacía'} más`, `${sitios === 'cubos' ? 'nodos' : 'casillas vacías'} más`)} antes de crecer.`
          : loQuePasaAlLlenarse(datos),
    cifras,
    partes: [],
    relaciones: [],
  };
}

function examinarZona(estado: Estado, zona: 'casillas' | 'cubos' | 'vieja', tabla: Tabla): PiezaViva {
  const { forma } = estado.datos;
  const enCubos = forma.estrategia === 'listas';
  const nombres = {
    casillas: { nombre: 'Las casillas', termino: 'sondeo-lineal' },
    cubos: { nombre: 'Los cubos', termino: 'encadenamiento' },
    vieja: { nombre: 'La tabla vieja', termino: 'factor-de-carga' },
  }[zona];
  const explicaciones = {
    casillas:
      tabla.control === null
        ? 'Las claves están aquí mismo, sin punteros. Si a una le toca una casilla ocupada, se prueba con la siguiente.'
        : 'Las claves están aquí mismo, sin punteros. Solo se leen las que coinciden en el byte de control.',
    cubos:
      'Un array de direcciones. Cada una lleva al primer nodo de una lista, que está en otra parte del montón.',
    vieja: 'Se queda hasta que todas las claves hayan pasado a la nueva.',
  };
  return {
    id: zona,
    padre: null,
    ...nombres,
    valor: `${tabla.capacidad} ${enCubos ? 'cubos' : 'casillas'} de ${CASILLA} bytes desde ${hex(tabla.casillas)}`,
    explicacion: explicaciones[zona],
    partes: visibles(estado, tabla).map((sitio) => `${zona}/${sitio}`),
    relaciones: [],
  };
}

function examinarControles({ datos }: Estado, { capacidad, control }: Tabla): PiezaViva {
  return {
    id: 'control',
    padre: null,
    nombre: 'Los bytes de control',
    ingles: 'control bytes',
    termino: 'swisstable',
    valor: `${capacidad} bytes desde ${hex(control ?? 0)}`,
    explicacion: `Uno por casilla, todos juntos. Dicen si la casilla está vacía y, si no, guardan ${cuantas(datos.forma.bitsDeEtiqueta, 'bit', 'bits')} de la huella de su clave.`,
    partes: rango(0, capacidad / GRUPO).map((grupo) => `grupos/${grupo}`),
    relaciones: [],
  };
}

const NUMERO = /^(?:0|[1-9]\d*)$/u;

function examinar(estado: Estado, id: IdPieza): PiezaViva | null {
  const { datos } = estado;
  const { tabla, vieja } = datos.cabecera;
  const zonaDeSitios = datos.forma.estrategia === 'listas' ? 'cubos' : 'casillas';
  if (id === 'tabla') return examinarTabla(estado);
  if (id === 'huella') return examinarHuella(estado);
  if (id === zonaDeSitios) return examinarZona(estado, zonaDeSitios, tabla);
  if (id === 'vieja') return vieja === null ? null : examinarZona(estado, 'vieja', vieja);
  if (id === 'control') return tabla.control === null ? null : examinarControles(estado, tabla);
  const clave = /^clave-(0|[1-9]\d*)$/u.exec(id)?.[1];
  if (clave !== undefined) return examinarClave(estado, Number(clave));
  const nodo = /^nodos\/([1-9a-f][0-9a-f]*)$/u.exec(id)?.[1];
  if (nodo !== undefined) return examinarNodo(estado, Number.parseInt(nodo, 16));
  const [zona = '', numero = '', ...sobra] = id.split('/');
  if (sobra.length > 0 || !NUMERO.test(numero)) return null;
  const sitio = Number(numero);
  if (zona === zonaDeSitios)
    return visibles(estado, tabla).includes(sitio) ? examinarSitio(estado, zona, sitio) : null;
  if (zona === 'vieja')
    return vieja !== null && visibles(estado, vieja).includes(sitio)
      ? examinarSitio(estado, zona, sitio)
      : null;
  if (tabla.control === null || sitio >= tabla.capacidad) return null;
  if (zona === 'control') return examinarControl(estado, tabla.control, sitio);
  if (zona === 'grupos' && sitio < tabla.capacidad / GRUPO)
    return examinarGrupo(estado, tabla.control, sitio);
  return null;
}

/** Las piezas con bytes en la memoria y el tramo que ocupa cada una. */
function repartoDe(estado: Estado): readonly (readonly [IdPieza, Tramo])[] {
  const { datos } = estado;
  const { tabla, vieja } = datos.cabecera;
  const { control } = tabla;
  const zona = datos.forma.estrategia === 'listas' ? 'cubos' : 'casillas';
  return [
    ...(control === null
      ? []
      : rango(0, tabla.capacidad).map(
          (sitio) => [`control/${sitio}`, tramoDeControl(control, sitio)] as const,
        )),
    ...visibles(estado, tabla).map((sitio) => [`${zona}/${sitio}`, tramoDeCasilla(tabla, sitio)] as const),
    ...(vieja === null
      ? []
      : visibles(estado, vieja).map((sitio) => [`vieja/${sitio}`, tramoDeCasilla(vieja, sitio)] as const)),
    ...[...planoDe(datos).nodos.keys()].map(
      (direccion) => [piezaDeNodo(direccion), { desde: direccion, bytes: NODO }] as const,
    ),
  ];
}

const REPARTOS = new WeakMap<Estado, readonly (readonly [IdPieza, Tramo])[]>();

export const anatomia: Anatomia<EstadoDeTabla, Operacion, Paso, Resultado> = {
  ocupa: (datos) => {
    const { forma, cabecera } = datos;
    const tablas = [cabecera.tabla, ...(cabecera.vieja === null ? [] : [cabecera.vieja])];
    return [
      ...tablas.map((tabla) => ({ desde: principioDe(tabla), bytes: bytesDeTabla(forma, tabla.capacidad) })),
      ...[...planoDe(datos).nodos.keys()].map((desde) => ({ desde, bytes: NODO })),
    ];
  },
  quienVive: (estado, { desde, bytes }) => {
    let reparto = REPARTOS.get(estado);
    if (reparto === undefined) {
      reparto = repartoDe(estado);
      REPARTOS.set(estado, reparto);
    }
    return reparto.flatMap(([id, suyo]) =>
      suyo.desde < desde + bytes && desde < suyo.desde + suyo.bytes ? [id] : [],
    );
  },
  piezas: (estado) => {
    const { tabla, vieja } = estado.datos.cabecera;
    return [
      ...(operacionDeAhora(estado) === null ? [] : ['huella']),
      'tabla',
      ...(tabla.control === null ? [] : ['control']),
      estado.datos.forma.estrategia === 'listas' ? 'cubos' : 'casillas',
      ...(vieja === null ? [] : ['vieja']),
    ];
  },
  examinar,
};
