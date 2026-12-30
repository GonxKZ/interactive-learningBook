/**
 * Las piezas de la mesa, tal como están en cada instante: la política, la memoria con sus marcos, la
 * manecilla del reloj, el disco, cada proceso con su conjunto de trabajo, la petición en curso y las
 * cuentas.
 */
import type { Cifra } from '#dominio/anatomia/anatomia.ts';
import type { Cita, IdPieza } from '#dominio/compartido/identificadores.ts';
import type { PiezaViva, RelacionViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { numeroEscrito } from '#dominio/texto/numeros.ts';
import { conUnDecimal, duracion, enumerar, unaOVarias } from '../comun/numeros.ts';
import { claveDePagina, esReloj, tieneCopia } from './atender.ts';
import { esperaAReanudarse, futuro, quienPide } from './planificador.ts';
import type { Atendida, EstadoDeReemplazo, Marco, Pagina, Politica, Proceso } from './tipos.ts';
import { NS_DISCO, NS_MEMORIA } from './tipos.ts';
import {
  idDeConjunto,
  idDeCopia,
  idDeMarco,
  idDeModificada,
  idDePeticion,
  idDeProceso,
  idDeUso,
  laPagina,
  mayuscula,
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
    ...(cual === 'conjunto-de-trabajo'
      ? { cifras: [cifra('Peticiones de cada proceso que mira', numeroEscrito(estado.ventana))] }
      : {}),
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
  const nunca = esperaAReanudarse(estado, marco) ? `Cuando se reanude ${marco.proceso}` : 'Nunca';
  return cifra(
    'Se vuelve a pedir',
    posicion < 0 ? nunca : `Dentro de ${unaOVarias(posicion + 1, 'petición', 'peticiones')}`,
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
  const conCopia = tieneCopia(estado, clave);
  let estadoDeLaPagina =
    'No tiene nada escrito: si sale, basta con volver a llenarla de ceros cuando haga falta.';
  if (marco.sucia)
    estadoDeLaPagina = estado.configuracion.escribirSucias
      ? 'Está sucia: si sale, antes hay que escribirla en el disco.'
      : 'Está sucia, y aquí las páginas salen sin guardarse: si sale, se pierde lo escrito.';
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
  const cuentan = bitsQueCuentan(estado);
  const cifras: Cifra[] = [
    cifra('Bit de uso', bit(marco.uso)),
    cifra('Bit de modificada', bit(marco.sucia)),
    cifra('Llegó en la petición', numeroEscrito(marco.cargadaEn)),
    cifra('Se usó por última vez en la petición', numeroEscrito(marco.usadaEn)),
    ...(estado.configuracion.politica === 'optima' ? [cuandoVuelve(estado, marco)] : []),
  ];
  return pieza(
    id,
    'memoria',
    `Marco ${indice}`,
    `Página ${marco.pagina}${variosProcesos(estado) ? ` de ${marco.proceso}` : ''}`,
    `Guarda ${pagina}, que llegó en la petición ${numeroEscrito(marco.cargadaEn)} y se usó por última vez en la ${numeroEscrito(marco.usadaEn)}. ${estadoDeLaPagina}`,
    {
      cifras,
      relaciones,
      partes: [
        ...(cuentan.uso ? [idDeUso(indice)] : []),
        ...(cuentan.modificada ? [idDeModificada(indice)] : []),
      ],
    },
  );
}

/** De los dos bits de cada marco, los que cuentan: el de uso si alguien lo mira y el de modificada si alguien escribe. */
export function bitsQueCuentan({ configuracion, atendidas, enCurso }: EstadoDeReemplazo): {
  readonly uso: boolean;
  readonly modificada: boolean;
} {
  const pedidas = [
    ...configuracion.programas.flatMap(({ peticiones }) => peticiones),
    ...atendidas,
    ...(enCurso === null ? [] : [enCurso.peticion]),
  ];
  return {
    uso: esReloj(configuracion.politica),
    modificada: pedidas.some(({ escritura }) => escritura === true),
  };
}

function bitDeMarco(
  estado: EstadoDeReemplazo,
  indice: number,
  cual: 'bit-de-uso' | 'bit-de-modificada',
): PiezaViva | null {
  const marco = estado.marcos[indice];
  const cuentan = bitsQueCuentan(estado);
  const cuenta = cual === 'bit-de-uso' ? cuentan.uso : cuentan.modificada;
  if (marco === undefined || marco === null || !cuenta) return null;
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
  const siSale = estado.configuracion.escribirSucias
    ? 'habrá que escribirla en él si sale'
    : 'si sale se pierde lo escrito';
  const loQueTieneElDisco = tieneCopia(estado, claveDePagina(marco))
    ? ', así que el disco tiene una copia vieja.'
    : `. El disco no guarda nada de ella, así que ${siSale}.`;
  return pieza(
    idDeModificada(indice),
    idDeMarco(indice),
    `Bit de modificada del marco ${indice}`,
    bit(marco.sucia),
    marco.sucia
      ? `Alguien ha escrito en la página desde que llegó${loQueTieneElDisco}`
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
export function paginasConocidas({
  configuracion,
  atendidas,
  enCurso,
}: EstadoDeReemplazo): readonly Pagina[] {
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

/** Lo que se ha escrito en una página y no está en el disco: lo que sigue en su marco y lo que ya no está. */
export function loQueFalta(
  { marcos, disco, escrituras }: EstadoDeReemplazo,
  clave: string,
): { readonly marco: number | null; readonly pendientes: number; readonly perdidas: number } {
  const indice = marcos.findIndex((marco) => marco !== null && claveDePagina(marco) === clave);
  const guardada = disco[clave] ?? 0;
  const ultima = marcos[indice]?.version ?? guardada;
  return {
    marco: indice < 0 ? null : indice,
    pendientes: ultima - guardada,
    perdidas: (escrituras[clave] ?? 0) - ultima,
  };
}

function copiaEnElDisco(estado: EstadoDeReemplazo, id: IdPieza): PiezaViva | null {
  const pagina = paginasConocidas(estado).find((una) => idDeCopia(una) === id);
  if (pagina === undefined) return null;
  const clave = claveDePagina(pagina);
  const nombre = `Copia de ${laPagina({ ...pagina, conProceso: variosProcesos(estado) })}`;
  const { marco, pendientes, perdidas } = loQueFalta(estado, clave);
  const hayCopia = tieneCopia(estado, clave);
  if (pendientes === 0 && perdidas === 0) {
    return hayCopia
      ? pieza(id, 'disco', nombre, 'Al día', 'Tiene todo lo que se ha escrito en la página.')
      : pieza(
          id,
          'disco',
          nombre,
          'Sin copia',
          'El disco no guarda nada de esta página. Mientras nadie escriba en ella no hace falta: basta con volver a llenar un marco de ceros.',
        );
  }
  const alSalir = estado.configuracion.escribirSucias
    ? 'Llegará aquí cuando la página salga de él.'
    : 'Si la página sale de él, se perderá.';
  if (perdidas === 0 && !hayCopia) {
    return pieza(
      id,
      'disco',
      nombre,
      'Sin copia',
      `El disco no guarda nada de esta página. Lo que se ha escrito en ella solo está en el marco ${marco ?? 0}. ${alSalir}`,
    );
  }
  const quePaso =
    perdidas === 0
      ? []
      : [
          `La página salió de la memoria sin guardarse${hayCopia ? '' : ', y el disco no guarda nada de ella'}.`,
          loQueHayDespuesDePerder(marco, pendientes, hayCopia),
        ];
  const queFalta =
    pendientes === 0
      ? []
      : [`Lo último que se ha escrito en la página solo está en el marco ${marco ?? 0}.`, alSalir];
  const cuantas = (n: number): string => unaOVarias(n, 'escritura', 'escrituras');
  const valor = [
    ...(perdidas === 0 ? [] : [`ha perdido ${cuantas(perdidas)}`]),
    ...(pendientes === 0 ? [] : [`le ${pendientes === 1 ? 'falta' : 'faltan'} ${cuantas(pendientes)}`]),
  ].join(', ');
  return pieza(id, 'disco', nombre, mayuscula(valor), [...quePaso, ...queFalta].join(' '));
}

/** Dónde ha acabado una página que perdió lo que se había escrito en ella. */
function loQueHayDespuesDePerder(marco: number | null, pendientes: number, hayCopia: boolean): string {
  if (marco === null) {
    return hayCopia
      ? 'Si se vuelve a pedir, llegará esta copia vieja.'
      : 'Si se vuelve a pedir, un marco se llenará de ceros.';
  }
  if (pendientes > 0) return 'Después volvió y se ha escrito otra vez en ella.';
  return hayCopia
    ? `Lo que hay ahora en el marco ${marco} es otra vez esta copia vieja.`
    : `El marco ${marco} se ha vuelto a llenar de ceros.`;
}

function estadoDeProceso(estado: EstadoDeReemplazo, indice: number, proceso: Proceso, total: number): string {
  const cuenta = `${numeroEscrito(proceso.hechas)} de ${unaOVarias(total, 'petición', 'peticiones')}`;
  const { suspendido } = proceso;
  if (estado.enCurso?.peticion.proceso === proceso.nombre) {
    return suspendido ? `Suspendido con una página en camino, ${cuenta}` : `Espera su página, ${cuenta}`;
  }
  if (total === 0) return suspendido ? 'Suspendido, y sin nada que pedir' : 'No tiene nada que pedir';
  if (proceso.hechas >= total) {
    const todas = total === 1 ? 'su petición' : `sus ${numeroEscrito(total)} peticiones`;
    return `Ha terminado ${todas}${suspendido ? ' y está suspendido' : ''}`;
  }
  if (suspendido) return `Suspendido, ${cuenta}`;
  return estado.enCurso === null && quienPide(estado)?.indice === indice
    ? `Le toca, ${cuenta}`
    : `Esperando, ${cuenta}`;
}

function procesoVivo(estado: EstadoDeReemplazo, indice: number): PiezaViva | null {
  const proceso = estado.procesos[indice];
  const programa = estado.configuracion.programas[indice];
  if (proceso === undefined || programa === undefined) return null;
  const { nombre } = proceso;
  const proximas = programa.peticiones
    .slice(proceso.hechas, proceso.hechas + 5)
    .map(({ pagina, escritura }) => `la ${pagina}${escritura === true ? ' para escribir' : ''}`);
  const hechasYa =
    programa.peticiones.length === 0
      ? 'Su programa no hace ninguna petición.'
      : 'Ya ha hecho todas sus peticiones.';
  const siguen =
    proximas.length === 0 ? hechasYa : `Las próximas páginas que pedirá son ${enumerar(proximas)}.`;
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
        ...(cuentaElConjunto(estado) ? [idDeConjunto(nombre)] : []),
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
  const enElDisco = tieneCopia(estado, claveDePagina({ proceso, pagina }));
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

/** Lo mira la política que lleva su nombre. Y con varios procesos dice si caben todos a la vez. */
const cuentaElConjunto = (estado: EstadoDeReemplazo): boolean =>
  estado.configuracion.politica === 'conjunto-de-trabajo' || variosProcesos(estado);

function conjuntoDeTrabajo(estado: EstadoDeReemplazo, nombre: string): PiezaViva | null {
  const proceso = estado.procesos.find((uno) => uno.nombre === nombre);
  if (proceso === undefined || !cuentaElConjunto(estado)) return null;
  const paginas = [...new Set(proceso.recientes.slice(-estado.ventana))].sort((una, otra) => una - otra);
  const valor =
    paginas.length === 0
      ? 'Vacío'
      : `${unaOVarias(paginas.length, 'página', 'páginas')}: ${enumerar(paginas.map(String))}`;
  return pieza(
    idDeConjunto(nombre),
    idDeProceso(nombre),
    `Conjunto de trabajo de ${nombre}`,
    valor,
    `Las páginas distintas que ${nombre} ha pedido en ${susUltimas(estado.ventana)}. Denning lo definió en 1968 como lo mínimo que un proceso necesita en memoria para avanzar sin fallos innecesarios.`,
    {
      cita: { recurso: DENNING, lugar: 'pp. 324 y 326' },
      cifras: [cifra('Tamaño', numeroEscrito(paginas.length))],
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
  const desdeDisco = tieneCopia(estado, claveDePagina(pedida));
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
  const porciento = conUnDecimal(100 * parte);
  return porciento === '100,0'
    ? 'Hasta ahora, casi todo el tiempo se ha ido en esperar al disco.'
    : `Hasta ahora, el ${porciento} % del tiempo se ha ido en esperar al disco.`;
}

function cuentas(estado: EstadoDeReemplazo): PiezaViva {
  const { cuentas: hechas, configuracion, atendidas } = estado;
  const atendidasYa = atendidas.length;
  const enDisco = hechas.ns - hechas.nsUtiles;
  const cifras: Cifra[] = [
    cifra('Peticiones atendidas', numeroEscrito(atendidasYa)),
    cifra('Aciertos', numeroEscrito(hechas.aciertos)),
    cifra('Fallos de página', numeroEscrito(hechas.fallos)),
    cifra('Lecturas del disco', numeroEscrito(hechas.lecturasDeDisco)),
    ...(configuracion.primeraVez === 'ceros'
      ? [cifra('Páginas llenadas de ceros', numeroEscrito(hechas.paginasACero))]
      : []),
    cifra('Escrituras en el disco', numeroEscrito(hechas.escriturasEnDisco)),
    ...(configuracion.escribirSucias
      ? []
      : [cifra('Escrituras perdidas', numeroEscrito(hechas.escriturasPerdidas))]),
    cifra('Tiempo total', duracion(hechas.ns)),
    cifra('Tiempo esperando al disco', duracion(enDisco)),
    ...(atendidasYa === 0
      ? []
      : [cifra('Marcos ocupados de media', conUnDecimal(hechas.ocupacion / atendidasYa))]),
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
