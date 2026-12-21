/**
 * Las piezas de la mesa, tal como están en cada instante: la política, la memoria con sus marcos, la
 * manecilla del reloj, el disco, cada proceso con su conjunto de trabajo, la petición en curso y las
 * cuentas.
 */
import type { Cifra } from '#dominio/anatomia/anatomia.ts';
import type { Cita, IdPieza } from '#dominio/compartido/identificadores.ts';
import type { PiezaViva, RelacionViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { conComa, conPuntos, duracion, enumerar } from '../comun/numeros.ts';
import { claveDePagina, esReloj } from './atender.ts';
import { futuro, quienPide } from './planificador.ts';
import type { Atendida, EstadoDeReemplazo, Marco, Pagina, Politica, Proceso } from './tipos.ts';
import { NS_DISCO, NS_MEMORIA } from './tipos.ts';
import {
  idDeCopia,
  idDeMarco,
  idDeModificada,
  idDePeticion,
  idDeProceso,
  idDeUso,
  laPagina,
  nombreDePolitica,
  susUltimas,
} from './textos.ts';

const OSTEP = '03-libro-2023-ostep-22-vm-beyondphys-policy';
const DENNING = '03-paper-1968-denning-ws-1968';

const CITAS_DE_POLITICA: Readonly<Record<Politica, Cita>> = {
  fifo: { recurso: OSTEP, lugar: '§22.3' },
  lru: { recurso: OSTEP, lugar: '§22.5 y §22.7' },
  optima: { recurso: OSTEP, lugar: '§22.2' },
  azar: { recurso: OSTEP, lugar: '§22.4' },
  reloj: { recurso: OSTEP, lugar: '§22.8' },
  'reloj-y-escritura': { recurso: OSTEP, lugar: '§22.9' },
  'conjunto-de-trabajo': { recurso: DENNING, lugar: 'pp. 326 y 329' },
};

const QUE_HACE: Readonly<Record<Politica, string>> = {
  fifo: 'Echa la página que entró antes, se use mucho o poco.',
  lru: 'Echa la página que lleva más tiempo sin usarse. Hacerlo exacto obliga a apuntar cuándo se usa cada página en cada acceso, y por eso los sistemas reales lo aproximan.',
  optima:
    'Echa la página que más tarda en volver a pedirse. Necesita conocer el futuro, así que ningún sistema puede usarla de verdad, pero sirve de vara de medir para las demás.',
  azar: 'Echa una página cualquiera, elegida al azar.',
  reloj:
    'Aproxima LRU con el bit de uso: una manecilla recorre los marcos en círculo y echa la primera página que encuentra con el bit apagado.',
  'reloj-y-escritura':
    'Es el reloj, pero prefiere echar páginas limpias: una página sucia hay que escribirla en el disco antes de que deje su marco.',
  'conjunto-de-trabajo':
    'Cada proceso guarda en memoria solo las páginas que ha usado en sus últimas peticiones; las demás salen aunque sobren marcos. Si aun así falta sitio, sale la página que lleva más tiempo sin usarse.',
};

/** Las cifras de la mesa salen de simular un modelo de ejemplo, no de medir una máquina. */
const cifra = (nombre: string, valor: string): Cifra => ({ nombre, valor, categoria: 'ilustracion' });

const unaOVarias = (cuantas: number, singular: string, plural: string): string =>
  `${conPuntos(cuantas)} ${cuantas === 1 ? singular : plural}`;

const variosProcesos = (estado: EstadoDeReemplazo): boolean => estado.procesos.length > 1;

const pieza = (
  id: IdPieza,
  padre: IdPieza | null,
  nombre: string,
  valor: string,
  explicacion: string,
  extra: Partial<Pick<PiezaViva, 'partes' | 'relaciones' | 'cifras' | 'cita'>> = {},
): PiezaViva => ({ id, padre, nombre, valor, explicacion, partes: [], relaciones: [], ...extra });

function politica(estado: EstadoDeReemplazo): PiezaViva {
  const { politica: cual } = estado.configuracion;
  return pieza('politica', null, 'Política de reemplazo', nombreDePolitica(cual), QUE_HACE[cual], {
    cita: CITAS_DE_POLITICA[cual],
    relaciones: [
      {
        tipo: 'controla',
        hacia: 'memoria',
        explicacion: 'Decide qué página sale de la memoria cuando no queda ningún marco libre.',
      },
    ],
  });
}

function memoria(estado: EstadoDeReemplazo): PiezaViva {
  const total = estado.marcos.length;
  const ocupados = estado.marcos.filter((marco) => marco !== null).length;
  return pieza(
    'memoria',
    null,
    'Memoria principal',
    `${ocupados} de ${unaOVarias(total, 'marco ocupado', 'marcos ocupados')}`,
    `Tiene ${unaOVarias(total, 'marco', 'marcos')} de página, y cada uno guarda una página entera. Cuando están todos ocupados, traer una página obliga a echar otra.`,
    { partes: estado.marcos.map((_, indice) => idDeMarco(indice)) },
  );
}

const bit = (encendido: boolean): string => (encendido ? '1' : '0');

function cuandoVuelve(estado: EstadoDeReemplazo, marco: Marco): Cifra {
  const posicion = futuro(estado).findIndex(
    ({ proceso, pagina }) => proceso === marco.proceso && pagina === marco.pagina,
  );
  return cifra(
    'Se vuelve a pedir',
    posicion < 0 ? 'Nunca' : `Dentro de ${unaOVarias(posicion + 1, 'petición', 'peticiones')}`,
  );
}

function marcoDeMemoria(estado: EstadoDeReemplazo, indice: number): PiezaViva | null {
  const marco = estado.marcos[indice];
  if (marco === undefined) return null;
  const id = idDeMarco(indice);
  if (marco === null) {
    return pieza(
      id,
      'memoria',
      `Marco ${indice}`,
      'Libre',
      'Está vacío. Las páginas que faltan ocupan primero los marcos libres, sin echar a nadie.',
    );
  }
  const pagina = laPagina({ ...marco, conProceso: variosProcesos(estado) });
  const clave = claveDePagina(marco);
  const conCopia = estado.disco[clave] !== undefined || estado.configuracion.primeraVez === 'disco';
  let estadoDeLaPagina =
    'No tiene nada escrito: si sale, basta con volver a llenarla de ceros cuando haga falta.';
  if (marco.sucia) estadoDeLaPagina = 'Está sucia: si sale, antes hay que escribirla en el disco.';
  else if (conCopia)
    estadoDeLaPagina = 'Está limpia: el disco tiene una copia igual y puede salir sin escribir nada.';
  const relaciones: RelacionViva[] =
    !marco.sucia && conCopia
      ? [
          {
            tipo: 'copia',
            hacia: idDeCopia(marco),
            explicacion: 'Lo que guarda es copia de lo que tiene el disco para esta página.',
          },
        ]
      : [];
  const cifras: Cifra[] = [
    cifra('Bit de uso', bit(marco.uso)),
    cifra('Bit de modificada', bit(marco.sucia)),
    cifra('Llegó en la petición', conPuntos(marco.cargadaEn)),
    cifra('Se usó por última vez en la petición', conPuntos(marco.usadaEn)),
    ...(estado.configuracion.politica === 'optima' ? [cuandoVuelve(estado, marco)] : []),
  ];
  return pieza(
    id,
    'memoria',
    `Marco ${indice}`,
    `Página ${marco.pagina}${variosProcesos(estado) ? ` de ${marco.proceso}` : ''}`,
    `Guarda ${pagina}, que llegó en la petición ${conPuntos(marco.cargadaEn)} y se usó por última vez en la ${conPuntos(marco.usadaEn)}. ${estadoDeLaPagina}`,
    { cifras, relaciones, partes: [idDeUso(indice), idDeModificada(indice)] },
  );
}

function bitDeMarco(
  estado: EstadoDeReemplazo,
  indice: number,
  cual: 'bit-de-uso' | 'bit-de-modificada',
): PiezaViva | null {
  const marco = estado.marcos[indice];
  if (marco === undefined || marco === null) return null;
  if (cual === 'bit-de-uso') {
    return pieza(
      idDeUso(indice),
      idDeMarco(indice),
      `Bit de uso del marco ${indice}`,
      bit(marco.uso),
      'El procesador lo enciende cada vez que se usa la página y nunca lo apaga. Solo lo apaga el sistema operativo, y así sabe después si la página se ha vuelto a usar.',
      { cita: { recurso: OSTEP, lugar: '§22.8' } },
    );
  }
  return pieza(
    idDeModificada(indice),
    idDeMarco(indice),
    `Bit de modificada del marco ${indice}`,
    bit(marco.sucia),
    marco.sucia
      ? 'Alguien ha escrito en la página desde que llegó, así que el disco tiene una copia vieja.'
      : 'Nadie ha escrito en la página desde que llegó. El procesador lo encenderá con la primera escritura.',
    { cita: { recurso: OSTEP, lugar: '§22.9' } },
  );
}

function manecilla(estado: EstadoDeReemplazo): PiezaViva {
  const conEscritura = estado.configuracion.politica === 'reloj-y-escritura';
  const buscando = estado.enCurso?.fase === 'elegir';
  return pieza(
    'manecilla',
    null,
    'Manecilla del reloj',
    `Marco ${estado.manecilla}`,
    conEscritura
      ? 'Recorre los marcos en círculo cuando hay que echar una página. En la primera vuelta busca una que ni se haya usado ni esté sucia, sin tocar nada; si no la encuentra, en la segunda acepta una sucia y apaga a su paso los bits de uso.'
      : 'Recorre los marcos en círculo cuando hay que echar una página. Si la que mira tiene el bit de uso encendido, se lo apaga y pasa a la siguiente; si lo tiene apagado, la elige.',
    {
      relaciones: [
        {
          tipo: 'apunta',
          hacia: idDeMarco(estado.manecilla),
          explicacion: buscando
            ? 'Es el marco que mira ahora.'
            : 'La próxima búsqueda empezará por este marco.',
        },
      ],
    },
  );
}

function disco(estado: EstadoDeReemplazo): PiezaViva {
  const { lecturasDeDisco, escriturasEnDisco } = estado.cuentas;
  const { nsDisco, nsMemoria } = estado.configuracion;
  const deOSTEP = nsDisco === NS_DISCO && nsMemoria === NS_MEMORIA;
  return pieza(
    'disco',
    null,
    'Disco',
    `${unaOVarias(lecturasDeDisco, 'lectura', 'lecturas')} y ${unaOVarias(escriturasEnDisco, 'escritura', 'escrituras')}`,
    `Guarda las páginas que no están en memoria. Leer o escribir en él una página cuesta ${duracion(nsDisco)}, y un acceso a memoria, ${duracion(nsMemoria)}.`,
    {
      cifras: [
        {
          ...cifra('Leer o escribir una página', duracion(nsDisco)),
          ...(deOSTEP ? { cita: { recurso: OSTEP, lugar: '§22.1' } } : {}),
        },
      ],
      partes: paginasConocidas(estado).map(idDeCopia),
    },
  );
}

/** Todas las páginas de las que se ha hablado: las que piden los programas y las que ha pedido el lector. */
function paginasConocidas({ configuracion, atendidas, enCurso }: EstadoDeReemplazo): readonly Pagina[] {
  const paginas = [
    ...configuracion.programas.flatMap(({ proceso, peticiones }) =>
      peticiones.map(({ pagina }) => ({ proceso, pagina })),
    ),
    ...atendidas,
    ...(enCurso === null ? [] : [enCurso.peticion]),
  ];
  const unicas = new Map(
    paginas.map(({ proceso, pagina }) => [claveDePagina({ proceso, pagina }), { proceso, pagina }]),
  );
  const orden = configuracion.programas.map(({ proceso }) => proceso);
  return [...unicas.values()].sort(
    (una, otra) => orden.indexOf(una.proceso) - orden.indexOf(otra.proceso) || una.pagina - otra.pagina,
  );
}

function copiaEnElDisco(estado: EstadoDeReemplazo, id: IdPieza): PiezaViva | null {
  const pagina = paginasConocidas(estado).find((una) => idDeCopia(una) === id);
  if (pagina === undefined) return null;
  const clave = claveDePagina(pagina);
  const guardada = estado.disco[clave] ?? 0;
  const faltan = (estado.escrituras[clave] ?? 0) - guardada;
  const enMemoria = estado.marcos.some((marco) => marco !== null && claveDePagina(marco) === clave);
  const nombre = `Copia de ${laPagina({ ...pagina, conProceso: variosProcesos(estado) })}`;
  const escrituras = unaOVarias(faltan, 'escritura', 'escrituras');
  if (faltan > 0 && enMemoria) {
    return pieza(
      id,
      'disco',
      nombre,
      `Le ${faltan === 1 ? 'falta' : 'faltan'} ${escrituras}`,
      'Se ha escrito en la página después de traerla, y lo escrito solo está en la memoria. Llegará aquí cuando la página salga de su marco.',
    );
  }
  if (faltan > 0) {
    return pieza(
      id,
      'disco',
      nombre,
      `Ha perdido ${escrituras}`,
      'La página salió de la memoria sin guardarse. Si se vuelve a pedir, se leerá esta copia vieja.',
    );
  }
  if (estado.disco[clave] === undefined && estado.configuracion.primeraVez === 'ceros') {
    return pieza(
      id,
      'disco',
      nombre,
      'Sin copia',
      'El disco no guarda nada de esta página: mientras nadie escriba en ella y tenga que salir, no hace falta.',
    );
  }
  return pieza(id, 'disco', nombre, 'Al día', 'Tiene todo lo que se ha escrito en la página.');
}

function estadoDeProceso(estado: EstadoDeReemplazo, indice: number, proceso: Proceso, total: number): string {
  if (proceso.hechas >= total) return `Ha terminado sus ${unaOVarias(total, 'petición', 'peticiones')}`;
  const cuenta = `${conPuntos(proceso.hechas)} de ${unaOVarias(total, 'petición', 'peticiones')}`;
  if (proceso.suspendido) return `Suspendido, ${cuenta}`;
  return quienPide(estado)?.indice === indice ? `Le toca, ${cuenta}` : `Esperando, ${cuenta}`;
}

function procesoVivo(estado: EstadoDeReemplazo, indice: number): PiezaViva | null {
  const proceso = estado.procesos[indice];
  const programa = estado.configuracion.programas[indice];
  if (proceso === undefined || programa === undefined) return null;
  const { nombre } = proceso;
  const proximas = programa.peticiones
    .slice(proceso.hechas, proceso.hechas + 5)
    .map(({ pagina, escritura }) => `la ${pagina}${escritura === true ? ' para escribir' : ''}`);
  const siguen =
    proximas.length === 0
      ? 'Ya ha hecho todas sus peticiones.'
      : `Las próximas páginas que pedirá son ${enumerar(proximas)}.`;
  const deMas = proceso.tiempo - proceso.hechas;
  const relaciones: RelacionViva[] = estado.marcos.flatMap((marco, posicion) =>
    marco?.proceso === nombre
      ? [
          {
            tipo: 'posee',
            hacia: idDeMarco(posicion),
            explicacion: `Su página ${marco.pagina} está en este marco.`,
          },
        ]
      : [],
  );
  return pieza(
    idDeProceso(nombre),
    null,
    `Proceso ${nombre}`,
    estadoDeProceso(estado, indice, proceso, programa.peticiones.length),
    `${siguen}${deMas === 0 ? '' : ` Además ha hecho ${unaOVarias(deMas, 'petición', 'peticiones')} que no ${deMas === 1 ? 'estaba' : 'estaban'} en su programa.`}`,
    {
      partes: [
        `${idDeProceso(nombre)}/conjunto-de-trabajo`,
        ...programa.peticiones.map((_, posicion) => idDePeticion(nombre, posicion + 1)),
      ],
      relaciones,
    },
  );
}

function resultadoDe({ resultado, expulsada }: Atendida, conProceso: boolean): string {
  if (resultado === 'acierto') return 'acierto';
  return expulsada === null ? 'fallo' : `fallo, sale ${laPagina({ ...expulsada, conProceso })}`;
}

function peticionDelPrograma(estado: EstadoDeReemplazo, indice: number, orden: number): PiezaViva | null {
  const programa = estado.configuracion.programas[indice];
  const pedida = programa?.peticiones[orden - 1];
  if (programa === undefined || pedida === undefined) return null;
  const { proceso } = programa;
  const { pagina, escritura = false } = pedida;
  const esEsta = (otra: { readonly proceso: string; readonly orden: number | null }): boolean =>
    otra.proceso === proceso && otra.orden === orden;
  const hecha = estado.atendidas.find(esEsta);
  const enCurso = estado.enCurso !== null && esEsta(estado.enCurso.peticion);
  let como = enCurso ? 'en curso' : 'pendiente';
  if (hecha !== undefined) como = resultadoDe(hecha, variosProcesos(estado));
  const marco = estado.marcos.findIndex((uno) => uno?.proceso === proceso && uno.pagina === pagina);
  const enElDisco =
    estado.disco[claveDePagina({ proceso, pagina })] !== undefined ||
    estado.configuracion.primeraVez === 'disco';
  return pieza(
    idDePeticion(proceso, orden),
    idDeProceso(proceso),
    `Petición ${orden}${variosProcesos(estado) ? ` de ${proceso}` : ''}`,
    `Página ${pagina}${escritura ? ', para escribir' : ''}: ${como}`,
    marco < 0
      ? `Ahora mismo la página ${pagina} no está en la memoria: pedirla sería un fallo.`
      : `Ahora mismo la página ${pagina} está en el marco ${marco}: pedirla sería un acierto.`,
    {
      relaciones: [
        marco < 0
          ? {
              tipo: 'necesita',
              hacia: idDeCopia({ proceso, pagina }),
              explicacion: enElDisco
                ? 'La página solo está en el disco.'
                : 'La página no está ni en la memoria ni en el disco: al pedirla, un marco se llenará de ceros.',
            }
          : { tipo: 'necesita', hacia: idDeMarco(marco), explicacion: 'La página está en este marco.' },
      ],
    },
  );
}

function conjuntoDeTrabajo(estado: EstadoDeReemplazo, nombre: string): PiezaViva | null {
  const proceso = estado.procesos.find((uno) => uno.nombre === nombre);
  if (proceso === undefined) return null;
  const paginas = [...new Set(proceso.recientes.slice(-estado.ventana))].sort((una, otra) => una - otra);
  const valor =
    paginas.length === 0
      ? 'Vacío'
      : `${unaOVarias(paginas.length, 'página', 'páginas')}: ${enumerar(paginas.map(String))}`;
  return pieza(
    `${idDeProceso(nombre)}/conjunto-de-trabajo`,
    idDeProceso(nombre),
    `Conjunto de trabajo de ${nombre}`,
    valor,
    `Las páginas distintas que ${nombre} ha pedido en ${susUltimas(estado.ventana)}. Denning lo definió en 1968 como lo mínimo que un proceso necesita en memoria para avanzar sin fallos innecesarios.`,
    {
      cita: { recurso: DENNING, lugar: 'pp. 324 y 326' },
      cifras: [cifra('Tamaño', conPuntos(paginas.length))],
    },
  );
}

function peticion(estado: EstadoDeReemplazo): PiezaViva | null {
  const fallo = estado.enCurso;
  if (fallo === null) return null;
  const { peticion: pedida } = fallo;
  const valor = `Página ${pedida.pagina}${variosProcesos(estado) ? ` de ${pedida.proceso}` : ''}${pedida.escritura ? ', para escribir' : ''}`;
  if (fallo.fase === 'elegir') {
    return pieza(
      'peticion',
      null,
      'Petición en curso',
      valor,
      'Ha fallado: la página no está en memoria y no queda ningún marco libre. Falta elegir qué página sale.',
    );
  }
  const desdeDisco =
    estado.disco[claveDePagina(pedida)] !== undefined || estado.configuracion.primeraVez === 'disco';
  return pieza(
    'peticion',
    null,
    'Petición en curso',
    valor,
    desdeDisco
      ? `Ha fallado y la página llegará del disco al marco ${fallo.marco}.`
      : `Ha fallado y el disco no guarda nada de esta página: el marco ${fallo.marco} se llenará de ceros.`,
    {
      relaciones: desdeDisco
        ? [{ tipo: 'espera', hacia: 'disco', explicacion: 'Espera a que el disco entregue la página.' }]
        : [],
    },
  );
}

function cuantoSeEspera(parte: number): string {
  const porciento = conComa(100 * parte, 1);
  return porciento === '100,0'
    ? 'Hasta ahora, casi todo el tiempo se ha ido en esperar al disco.'
    : `Hasta ahora, el ${porciento} % del tiempo se ha ido en esperar al disco.`;
}

function cuentas(estado: EstadoDeReemplazo): PiezaViva {
  const { cuentas: hechas, configuracion, atendidas } = estado;
  const atendidasYa = atendidas.length;
  const enDisco = hechas.ns - hechas.nsUtiles;
  const cifras: Cifra[] = [
    cifra('Peticiones atendidas', conPuntos(atendidasYa)),
    cifra('Aciertos', conPuntos(hechas.aciertos)),
    cifra('Fallos de página', conPuntos(hechas.fallos)),
    cifra('Lecturas del disco', conPuntos(hechas.lecturasDeDisco)),
    ...(configuracion.primeraVez === 'ceros'
      ? [cifra('Páginas llenadas de ceros', conPuntos(hechas.paginasACero))]
      : []),
    cifra('Escrituras en el disco', conPuntos(hechas.escriturasEnDisco)),
    ...(configuracion.escribirSucias
      ? []
      : [cifra('Escrituras perdidas', conPuntos(hechas.escriturasPerdidas))]),
    cifra('Tiempo total', duracion(hechas.ns)),
    cifra('Tiempo esperando al disco', duracion(enDisco)),
    ...(atendidasYa === 0
      ? []
      : [cifra('Marcos ocupados de media', conComa(hechas.ocupacion / atendidasYa, 1))]),
  ];
  const parteDelDisco = enDisco === 0 ? '' : ` ${cuantoSeEspera(enDisco / hechas.ns)}`;
  return pieza(
    'cuentas',
    null,
    'Cuentas',
    `${unaOVarias(hechas.fallos, 'fallo', 'fallos')} en ${unaOVarias(atendidasYa + (estado.enCurso === null ? 0 : 1), 'petición', 'peticiones')}`,
    `Un acierto cuesta un acceso a memoria. En un fallo, además, hay que leer la página si está en el disco y guardar la que sale si está sucia.${parteDelDisco}`,
    { cifras },
  );
}

export function piezas(estado: EstadoDeReemplazo): readonly IdPieza[] {
  return [
    'politica',
    'memoria',
    ...(esReloj(estado.configuracion.politica) ? ['manecilla'] : []),
    'disco',
    ...estado.procesos.map(({ nombre }) => idDeProceso(nombre)),
    ...(estado.enCurso === null ? [] : ['peticion']),
    'cuentas',
  ];
}

export function examinar(estado: EstadoDeReemplazo, id: IdPieza): PiezaViva | null {
  switch (id) {
    case 'politica':
      return politica(estado);
    case 'memoria':
      return memoria(estado);
    case 'manecilla':
      return esReloj(estado.configuracion.politica) ? manecilla(estado) : null;
    case 'disco':
      return disco(estado);
    case 'peticion':
      return peticion(estado);
    case 'cuentas':
      return cuentas(estado);
    default:
      return porPatron(estado, id);
  }
}

/** Las piezas que se repiten: marcos y sus bits, copias del disco, procesos, conjuntos de trabajo y peticiones. */
function porPatron(estado: EstadoDeReemplazo, id: IdPieza): PiezaViva | null {
  if (id.startsWith('disco/')) return copiaEnElDisco(estado, id);
  const enMemoria = /^memoria\/marco-(\d+)(?:\/(bit-de-uso|bit-de-modificada))?$/u.exec(id);
  if (enMemoria !== null) {
    const indice = Number(enMemoria[1]);
    const cual = enMemoria[2];
    if (cual === undefined) return marcoDeMemoria(estado, indice);
    return bitDeMarco(estado, indice, cual === 'bit-de-uso' ? cual : 'bit-de-modificada');
  }
  const deProceso = /^proceso-([a-z0-9]+)(?:\/(conjunto-de-trabajo|peticion-(\d+)))?$/u.exec(id);
  if (deProceso === null) return null;
  const indice = estado.procesos.findIndex(
    ({ nombre }) => idDeProceso(nombre) === `proceso-${deProceso[1] ?? ''}`,
  );
  const proceso = estado.procesos[indice];
  if (proceso === undefined) return null;
  if (deProceso[2] === undefined) return procesoVivo(estado, indice);
  return deProceso[3] === undefined
    ? conjuntoDeTrabajo(estado, proceso.nombre)
    : peticionDelPrograma(estado, indice, Number(deProceso[3]));
}
