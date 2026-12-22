/**
 * Motor de la mesa `lab11/almacenamiento`. Cada paso es lo más pequeño que se puede ver desde fuera: traer
 * una página, cambiarla en memoria, apuntarlo en el disco, escribir una tabla. Entre dos pasos se puede ir
 * la luz, y también a mitad de escribir una página.
 *
 * Las escenas largas juntan varios pasos en uno, pero por dentro hacen los mismos.
 */
import type { Motor } from '#dominio/laboratorios/nucleo/motor.ts';
import {
  RAIZ,
  apagarArbol,
  bytesDeApuntes,
  cambiar,
  capacidadesDe,
  cerrarControl,
  escribirPagina,
  forzarRegistro,
  haciaLaDerecha,
  hijoPara,
  paginaDe,
  hojasCon,
  rehacer,
  sucias,
  visitar,
} from './arbol.ts';
import type { Apunte, Arbol, PaginaEscrita } from './arbol.ts';
import { buscarCelda, conCelda, sumar } from './comun.ts';
import type { Celda, Cuentas, Escritura, Operacion } from './comun.ts';
import { bytesDeEscritura, iniciar } from './estado.ts';
import type {
  AccionDeAlmacen,
  ConfiguracionDeAlmacen,
  Equivocada,
  EstadoDeAlmacen,
  Tarea,
  Tramo,
} from './estado.ts';
import { invariantesDeAlmacen } from './invariantes.ts';
import {
  apagarLsm,
  bytesDeTabla,
  escribirTablas,
  estrenar,
  fundir,
  meterEnMemtable,
  mirarEn,
  planDeFusion,
  planDeVolcado,
  porAntiguedad,
  sinSobrantes,
  sobrantes,
  tirarTablas,
  tramoDe,
} from './lsm.ts';
import type { Lsm, Plan } from './lsm.ts';
import { describirAccion, narrarSuceso } from './narracion.ts';
import { examinarPieza, piezasDeAlmacen } from './piezas.ts';
import type { MotivoDeRechazo, ResumenDeObra, SucesoDeAlmacen } from './sucesos.ts';

interface Transicion {
  readonly estado: EstadoDeAlmacen;
  readonly sucesos: readonly SucesoDeAlmacen[];
}

const rechazar = (estado: EstadoDeAlmacen, motivo: MotivoDeRechazo): Transicion => ({
  estado,
  sucesos: [{ tipo: 'no-procede', motivo }],
});

const contar = (estado: EstadoDeAlmacen, mas: Partial<Cuentas>): EstadoDeAlmacen => ({
  ...estado,
  cuentas: sumar(estado.cuentas, mas),
});

/** El cliente ya tiene su respuesta: a partir de aquí no se puede perder. */
const confirmar = (estado: EstadoDeAlmacen, escritura: Escritura): EstadoDeAlmacen => ({
  ...estado,
  tarea: null,
  confirmadas: conCelda(estado.confirmadas, escritura),
});

const quita = (
  { escena }: EstadoDeAlmacen,
  regla: 'apuntar-antes-de-contestar' | 'estrenar-antes-de-tirar',
) => escena.quitadas.includes(regla);

function responder(
  estado: EstadoDeAlmacen,
  clave: number,
  version: number | null,
  leidas: number,
): Transicion {
  const ultima = buscarCelda(estado.confirmadas, clave);
  const debia = ultima === undefined || ultima.borra ? null : ultima.version;
  return {
    estado: {
      ...contar(estado, { consultas: 1, leidasAlConsultar: leidas }),
      tarea: null,
      equivocadas:
        version === debia ? estado.equivocadas : [...estado.equivocadas, { clave, version, debia }],
    },
    sucesos: [{ tipo: 'responde', clave, version, debia, leidas }],
  };
}

function responderTramo(
  estado: EstadoDeAlmacen,
  { desde, hasta, halladas }: Tramo,
  leidas: number,
): Transicion {
  const encontradas = fundir([halladas], true);
  const debian = estado.confirmadas.filter(({ clave, borra }) => !borra && clave >= desde && clave <= hasta);
  const claves = new Set([...encontradas, ...debian].map(({ clave }) => clave));
  const mal = [...claves].flatMap((clave): readonly Equivocada[] => {
    const version = buscarCelda(encontradas, clave)?.version ?? null;
    const debia = buscarCelda(debian, clave)?.version ?? null;
    return version === debia ? [] : [{ clave, version, debia }];
  });
  return {
    estado: {
      ...contar(estado, { consultas: 1, leidasAlConsultar: leidas }),
      tarea: null,
      equivocadas: [...estado.equivocadas, ...mal],
    },
    sucesos: [{ tipo: 'responde-tramo', desde, hasta, cuantas: encontradas.length, leidas, mal: mal.length }],
  };
}

/** Lo que cuesta en el registro y en las páginas haber escrito unas cuantas. */
const costeDe = (escritas: readonly PaginaEscrita[], { escena }: EstadoDeAlmacen): Partial<Cuentas> => ({
  enLosDatos: escritas.length * escena.medidas.pagina,
  enElRegistro: escritas.reduce((suma, { apuntes }) => suma + bytesDeApuntes(apuntes, escena.medidas), 0),
});

/* ── Árbol ─────────────────────────────────────────────────────────────────────────────────────────── */

function bajar(estado: EstadoDeAlmacen, arbol: Arbol, tarea: Extract<Tarea, { tipo: 'baja' }>): Transicion {
  const { escena } = estado;
  const ultima = tarea.camino.at(-1);
  const pagina = ultima === undefined ? null : paginaDe(arbol, ultima);
  if (pagina?.tipo !== 'hoja') {
    const id = pagina === null ? RAIZ : hijoPara(pagina, tarea.clave);
    const visita = visitar(arbol, id, tarea.camino, escena.marcos, escena.quitadas);
    const leida = visita.acierto ? 0 : 1;
    const escritas = visita.salen.flatMap(({ escrita }) => escrita ?? []);
    return {
      estado: {
        ...contar(estado, {
          ...costeDe(escritas, estado),
          leidasAlEscribir: tarea.escritura === null ? 0 : leida,
        }),
        datos: visita.arbol,
        tarea: { ...tarea, camino: [...tarea.camino, id], leidas: tarea.leidas + leida },
      },
      sucesos: [
        {
          tipo: 'visita',
          clave: tarea.clave,
          pagina: id,
          hoja: visita.pagina.tipo === 'hoja',
          acierto: visita.acierto,
          salen: visita.salen,
        },
      ],
    };
  }
  if (tarea.tramo !== null) return recorrerHoja(estado, arbol, tarea, tarea.tramo, pagina.celdas);
  if (tarea.escritura === null) {
    const version = buscarCelda(pagina.celdas, tarea.clave)?.version ?? null;
    return responder(estado, tarea.clave, version, tarea.leidas);
  }
  const { escritura } = tarea;
  const cambio = cambiar(arbol, tarea.camino, escritura, capacidadesDe(escena.medidas), escena.quitadas);
  if (cambio === null) return { estado: { ...estado, tarea: null }, sucesos: [] };
  const cambiado = { ...estado, datos: cambio.arbol };
  const cambia: SucesoDeAlmacen = {
    tipo: 'cambia',
    escritura,
    hoja: pagina.id,
    estaba: buscarCelda(pagina.celdas, escritura.clave) !== undefined,
    enDisco: hojasCon(arbol, escritura.clave).length > 0,
    cambiadas: cambio.cambiadas,
    nuevas: cambio.nuevas,
  };
  if (!quita(estado, 'apuntar-antes-de-contestar')) {
    return { estado: { ...cambiado, tarea: { tipo: 'confirma', escritura } }, sucesos: [cambia] };
  }
  return {
    estado: confirmar(cambiado, escritura),
    sucesos: [cambia, { tipo: 'confirma', escritura, bytes: 0, paginas: 0, memtable: null }],
  };
}

/** Recoge lo que haya del tramo en esta hoja y, si sigue en la de al lado, va hacia ella. */
function recorrerHoja(
  estado: EstadoDeAlmacen,
  arbol: Arbol,
  tarea: Extract<Tarea, { tipo: 'baja' }>,
  tramo: Tramo,
  celdas: readonly Celda[],
): Transicion {
  const suyas = celdas
    .filter(({ clave }) => clave >= tramo.desde && clave <= tramo.hasta)
    .map((celda) => ({ ...celda, borra: false }));
  const con = { ...tramo, halladas: [...tramo.halladas, ...suyas] };
  const sigue = haciaLaDerecha(arbol, tarea.camino, tarea.clave);
  if (sigue === null || sigue.desde > tramo.hasta) return responderTramo(estado, con, tarea.leidas);
  return bajar(estado, arbol, { ...tarea, clave: sigue.desde, camino: sigue.camino, tramo: con });
}

/** Lo que pesan unos apuntes y cuántas páginas enteras llevan. */
const resumenDeApuntes = (
  apuntes: readonly Apunte[],
  { escena }: EstadoDeAlmacen,
): { readonly bytes: number; readonly paginas: number } => ({
  bytes: bytesDeApuntes(apuntes, escena.medidas),
  paginas: apuntes.reduce(
    (suma, apunte) => suma + (apunte.tipo === 'paginas' ? apunte.paginas.length : 0),
    0,
  ),
});

function apuntarEnArbol(estado: EstadoDeAlmacen, arbol: Arbol, escritura: Escritura): Transicion {
  const { arbol: con, escritos } = forzarRegistro(arbol);
  const { bytes, paginas } = resumenDeApuntes(escritos, estado);
  return {
    estado: confirmar({ ...contar(estado, { enElRegistro: bytes }), datos: con }, escritura),
    sucesos: [
      {
        tipo: 'confirma',
        escritura,
        bytes,
        paginas,
        memtable: null,
      },
    ],
  };
}

/** El punto de control escribe las páginas con cambios de una en una y al final vacía el registro. */
function seguirControl(
  estado: EstadoDeAlmacen,
  arbol: Arbol,
  paginas: readonly number[],
  aMedias = false,
): Transicion {
  // Alguna puede haber pasado ya al disco por su cuenta desde que empezó el punto de control.
  const conCambios = sucias(arbol);
  const [primera, ...quedan] = paginas.filter((id) => conCambios.includes(id));
  if (primera === undefined) {
    return {
      estado: { ...estado, datos: cerrarControl(arbol), tarea: null },
      sucesos: [{ tipo: 'cierra-control', apuntes: arbol.registro.length }],
    };
  }
  const { arbol: con, escrita } = escribirPagina(arbol, primera, estado.escena.quitadas, aMedias);
  return {
    estado: {
      ...contar(estado, costeDe([escrita], estado)),
      datos: con,
      tarea: { tipo: 'control', paginas: quedan },
    },
    sucesos: [{ tipo: 'escribe-pagina', escrita, quedan: quedan.length }],
  };
}

const tocaControl = ({ escena: { controlCada } }: EstadoDeAlmacen, arbol: Arbol): boolean =>
  controlCada > 0 && arbol.registro.length + arbol.porEscribir.length >= controlCada;

/* ── LSM ───────────────────────────────────────────────────────────────────────────────────────────── */

const resumenDe = ({ escena }: EstadoDeAlmacen, plan: Plan): ResumenDeObra => ({
  causa: plan.causa,
  desde: plan.desde,
  hasta: plan.hasta,
  entran: plan.entran,
  salen: plan.salen.map(({ id }) => id),
  escrituras: plan.salen.reduce((suma, { celdas }) => suma + celdas.length, 0),
  tiradas: plan.tiradas,
  lapidas: plan.lapidas,
  bytes:
    plan.causa === 'mudanza'
      ? 0
      : plan.salen.reduce((suma, tabla) => suma + bytesDeTabla(tabla, escena.forma, escena.medidas), 0),
  llena: plan.salen.some(({ celdas }) => celdas.length >= escena.forma.enMemoria),
});

function empezarObra(estado: EstadoDeAlmacen, lsm: Lsm, plan: Plan): Transicion {
  const obra = resumenDe(estado, plan);
  if (plan.causa === 'mudanza') {
    return {
      estado: { ...estado, datos: estrenar(lsm, plan, estado.escena.forma) },
      sucesos: [{ tipo: 'estrena', obra }],
    };
  }
  return {
    estado: {
      ...contar(estado, { enLosDatos: obra.bytes }),
      datos: escribirTablas(lsm, plan),
      tarea: { tipo: 'obra', plan, hecho: 'escritas' },
    },
    sucesos: [{ tipo: 'escribe-tablas', obra }],
  };
}

/** Primero se estrenan las tablas nuevas y después se tiran las viejas; o al revés, si se quita la regla. */
function seguirObra(
  estado: EstadoDeAlmacen,
  lsm: Lsm,
  { plan, hecho }: Extract<Tarea, { tipo: 'obra' }>,
): Transicion {
  const obra = resumenDe(estado, plan);
  const alReves = quita(estado, 'estrenar-antes-de-tirar');
  const tocaEstrenar = hecho === (alReves && plan.entran.length > 0 ? 'tiradas' : 'escritas');
  if (tocaEstrenar) {
    const acaba = alReves || plan.entran.length === 0;
    return {
      estado: {
        ...estado,
        datos: estrenar(lsm, plan, estado.escena.forma),
        tarea: acaba ? null : { tipo: 'obra', plan, hecho: 'estrenadas' },
      },
      sucesos: [{ tipo: 'estrena', obra }],
    };
  }
  return {
    estado: {
      ...estado,
      datos: tirarTablas(lsm, plan),
      tarea: alReves ? { tipo: 'obra', plan, hecho: 'tiradas' } : null,
    },
    sucesos: [{ tipo: 'tira', obra }],
  };
}

function apuntarEnLsm(estado: EstadoDeAlmacen, lsm: Lsm, escritura: Escritura): Transicion {
  const { medidas, forma } = estado.escena;
  const apuntar = !quita(estado, 'apuntar-antes-de-contestar');
  const bytes = apuntar ? medidas.cabeceraDeApunte + bytesDeEscritura(escritura, medidas) : 0;
  const datos = meterEnMemtable(lsm, escritura, apuntar);
  return {
    estado: confirmar({ ...contar(estado, { enElRegistro: bytes }), datos }, escritura),
    sucesos: [
      {
        tipo: 'confirma',
        escritura,
        bytes,
        paginas: 0,
        memtable: { hay: datos.memtable.length, caben: forma.enMemoria },
      },
    ],
  };
}

function mirarMemtable(estado: EstadoDeAlmacen, lsm: Lsm, clave: number, hasta: number | null): Transicion {
  const tablas = porAntiguedad(lsm).map(({ id }) => id);
  if (hasta !== null) {
    const halladas = lsm.memtable.filter((una) => una.clave >= clave && una.clave <= hasta);
    const tramo: Tramo = { desde: clave, hasta, halladas };
    const mira: SucesoDeAlmacen = {
      tipo: 'mira-memtable',
      clave,
      esta: halladas.length > 0,
      tablas: tablas.length,
    };
    if (tablas.length > 0) {
      return {
        estado: { ...estado, tarea: { tipo: 'mira', clave, tablas, leidas: 0, tramo } },
        sucesos: [mira],
      };
    }
    const { estado: respondida, sucesos } = responderTramo(estado, tramo, 0);
    return { estado: respondida, sucesos: [mira, ...sucesos] };
  }
  const nueva = buscarCelda(lsm.memtable, clave);
  const mira: SucesoDeAlmacen = {
    tipo: 'mira-memtable',
    clave,
    esta: nueva !== undefined,
    tablas: tablas.length,
  };
  if (nueva === undefined && tablas.length > 0) {
    return {
      estado: { ...estado, tarea: { tipo: 'mira', clave, tablas, leidas: 0, tramo: null } },
      sucesos: [mira],
    };
  }
  const version = nueva === undefined || nueva.borra ? null : nueva.version;
  const { estado: respondida, sucesos } = responder(estado, clave, version, 0);
  return { estado: respondida, sucesos: [mira, ...sucesos] };
}

function mirarTabla(estado: EstadoDeAlmacen, lsm: Lsm, tarea: Extract<Tarea, { tipo: 'mira' }>): Transicion {
  const { clave, leidas, tramo } = tarea;
  const [primera = 0, ...quedan] = tarea.tablas;
  const tabla = lsm.archivos[primera];
  if (tabla === undefined) return responder(estado, clave, null, leidas);
  const suceso = {
    tipo: 'mira-tabla',
    clave,
    tabla: primera,
    nivel: lsm.manifiesto.findIndex((ids) => ids.includes(primera)),
  } as const;
  if (tramo !== null) {
    const { celdas, paginas } = tramoDe(tabla, tramo.desde, tramo.hasta, estado.escena.forma);
    const con = { ...tramo, halladas: [...tramo.halladas, ...celdas] };
    const mira: SucesoDeAlmacen = {
      ...suceso,
      mirada: celdas.length > 0 ? 'recorrida' : paginas === 0 ? 'fuera-de-rango' : 'nada-en-el-tramo',
      paginas,
    };
    if (quedan.length > 0) {
      return {
        estado: { ...estado, tarea: { ...tarea, tablas: quedan, leidas: leidas + paginas, tramo: con } },
        sucesos: [mira],
      };
    }
    const { estado: respondida, sucesos } = responderTramo(estado, con, leidas + paginas);
    return { estado: respondida, sucesos: [mira, ...sucesos] };
  }
  const { mirada, celda } = mirarEn(tabla, clave, estado.escena.forma);
  const paginas = mirada === 'encontrada' || mirada === 'no-estaba' ? 1 : 0;
  const mira: SucesoDeAlmacen = { ...suceso, mirada, paginas };
  if (celda === null && quedan.length > 0) {
    return {
      estado: { ...estado, tarea: { ...tarea, tablas: quedan, leidas: leidas + paginas } },
      sucesos: [mira],
    };
  }
  const { estado: respondida, sucesos } = responder(
    estado,
    clave,
    celda === null || celda.borra ? null : celda.version,
    leidas + paginas,
  );
  return { estado: respondida, sucesos: [mira, ...sucesos] };
}

/* ── Lo siguiente ──────────────────────────────────────────────────────────────────────────────────── */

/** El trabajo que el motor se busca solo, antes de atender a nadie más; `null` si no hay. */
function trabajoDeFondo(estado: EstadoDeAlmacen): Transicion | null {
  const { datos, escena } = estado;
  if (datos.clase === 'arbol') {
    return tocaControl(estado, datos) ? seguirControl(estado, datos, sucias(datos)) : null;
  }
  if (datos.memtable.length >= escena.forma.enMemoria) {
    return empezarObra(estado, datos, planDeVolcado(datos));
  }
  const plan = planDeFusion(datos, escena.forma, escena.quitadas);
  return plan === null ? null : empezarObra(estado, datos, plan);
}

function atender(estado: EstadoDeAlmacen, operacion: Operacion): Transicion {
  const { datos, escena } = estado;
  const { clave } = operacion;
  if (operacion.tipo === 'lee' || operacion.tipo === 'recorre') {
    const hasta = operacion.tipo === 'recorre' ? operacion.hasta : null;
    if (datos.clase === 'lsm') return mirarMemtable(estado, datos, clave, hasta);
    const tramo: Tramo | null = hasta === null ? null : { desde: clave, hasta, halladas: [] };
    return bajar(estado, datos, { tipo: 'baja', clave, escritura: null, camino: [], leidas: 0, tramo });
  }
  const escritura: Escritura = { clave, version: estado.version + 1, borra: operacion.tipo === 'borra' };
  const contada = {
    ...contar(estado, { deUsuario: bytesDeEscritura(escritura, escena.medidas) }),
    version: escritura.version,
  };
  if (datos.clase === 'lsm') return apuntarEnLsm(contada, datos, escritura);
  return bajar(contada, datos, { tipo: 'baja', clave, escritura, camino: [], leidas: 0, tramo: null });
}

function rehacerUno(estado: EstadoDeAlmacen, arbol: Arbol, apuntes: number): Transicion {
  const apunte = arbol.registro[arbol.registro.length - apuntes];
  if (apunte === undefined) return { estado: { ...estado, tarea: null }, sucesos: [] };
  const { arbol: con, como } = rehacer(arbol, apunte);
  const quedan = apuntes - 1;
  return {
    estado: { ...estado, datos: con, tarea: quedan === 0 ? null : { tipo: 'recupera', apuntes: quedan } },
    sucesos: [{ tipo: 'rehace', escritura: apunte.escritura, lsn: apunte.lsn, como, quedan }],
  };
}

function seguirTarea(estado: EstadoDeAlmacen, tarea: Tarea): Transicion | null {
  const { datos } = estado;
  if (datos.clase === 'arbol') {
    switch (tarea.tipo) {
      case 'baja':
        return bajar(estado, datos, tarea);
      case 'confirma':
        return apuntarEnArbol(estado, datos, tarea.escritura);
      case 'control':
        return seguirControl(estado, datos, tarea.paginas);
      case 'recupera':
        return rehacerUno(estado, datos, tarea.apuntes);
      case 'mira':
      case 'obra':
        return null;
    }
  }
  switch (tarea.tipo) {
    case 'mira':
      return mirarTabla(estado, datos, tarea);
    case 'obra':
      return seguirObra(estado, datos, tarea);
    case 'recupera': {
      const { registro } = datos;
      return {
        estado: {
          ...estado,
          datos: registro.reduce((lsm, escritura) => meterEnMemtable(lsm, escritura, false), datos),
          tarea: null,
        },
        sucesos: [{ tipo: 'recupera-memtable', apuntes: registro.length }],
      };
    }
    case 'baja':
    case 'confirma':
    case 'control':
      return null;
  }
}

/** Lo más pequeño que puede ocurrir ahora; `null` si no queda nada por hacer. */
function micropaso(estado: EstadoDeAlmacen): Transicion | null {
  if (!estado.luz) return null;
  if (estado.tarea !== null) return seguirTarea(estado, estado.tarea);
  const fondo = trabajoDeFondo(estado);
  if (fondo !== null) return fondo;
  const [primera, ...quedan] = estado.pedidos;
  return primera === undefined ? null : atender({ ...estado, pedidos: quedan }, primera);
}

/** Repite micropasos hasta que no quede nada a medias. */
function hastaAcabar(estado: EstadoDeAlmacen): Transicion | null {
  const primero = micropaso(estado);
  if (primero === null) return null;
  let actual = primero.estado;
  const sucesos = [...primero.sucesos];
  while (actual.tarea !== null) {
    const siguiente = micropaso(actual);
    if (siguiente === null) break;
    actual = siguiente.estado;
    sucesos.push(...siguiente.sucesos);
  }
  return { estado: actual, sucesos };
}

/** Si lo que toca es atender a un cliente, y no un trabajo de fondo ni una recuperación. */
const tocaAtender = (estado: EstadoDeAlmacen): boolean =>
  estado.luz && estado.tarea === null && estado.pedidos.length > 0 && trabajoDeFondo(estado) === null;

/**
 * Los pasos de un trabajo de fondo, contados como uno. Si el lector ya había empezado el trabajo con «poner al
 * día», aquí solo llega el final, y se cuenta tal cual.
 */
function resumirFondo(sucesos: readonly SucesoDeAlmacen[]): readonly SucesoDeAlmacen[] {
  const paginas = sucesos.flatMap((suceso) =>
    suceso.tipo === 'escribe-pagina' ? suceso.escrita.pagina : [],
  );
  const resumen = sucesos.flatMap((suceso): readonly SucesoDeAlmacen[] => {
    const { tipo } = suceso;
    if (tipo === 'escribe-tablas') return [{ tipo: 'reordena', obra: suceso.obra }];
    if (tipo === 'cierra-control') {
      return [paginas.length === 0 ? suceso : { tipo: 'controla', paginas, apuntes: suceso.apuntes }];
    }
    if (tipo === 'estrena') return suceso.obra.causa === 'mudanza' ? [suceso] : [];
    return tipo === 'tira' || tipo === 'escribe-pagina' ? [] : [suceso];
  });
  return resumen.length === 0 ? sucesos : resumen;
}

function variasDeUnaVez(estado: EstadoDeAlmacen, cuantas: number): Transicion | null {
  if (!tocaAtender(estado)) {
    const fondo = hastaAcabar(estado);
    return fondo === null ? null : { estado: fondo.estado, sucesos: resumirFondo(fondo.sucesos) };
  }
  const antes = estado.cuentas;
  const pedidas = estado.pedidos;
  let actual = estado;
  let [escritas, nuevas] = [0, 0];
  for (let hechas = 0; hechas < cuantas && tocaAtender(actual); hechas += 1) {
    const hecha = hastaAcabar(actual);
    if (hecha === null) break;
    actual = hecha.estado;
    for (const suceso of hecha.sucesos) {
      if (suceso.tipo === 'visita') escritas += suceso.salen.filter(({ escrita }) => escrita !== null).length;
      if (suceso.tipo === 'cambia') nuevas += suceso.nuevas.length;
    }
  }
  const { cuentas } = actual;
  const atendidas = pedidas.slice(0, pedidas.length - actual.pedidos.length);
  return {
    estado: actual,
    sucesos: [
      {
        tipo: 'tanda',
        unica: atendidas.length === 1 ? (atendidas[0] ?? null) : null,
        escrituras: atendidas.filter(({ tipo }) => tipo === 'pon').length,
        borrados: atendidas.filter(({ tipo }) => tipo === 'borra').length,
        consultas: atendidas.filter(({ tipo }) => tipo === 'lee' || tipo === 'recorre').length,
        leidas:
          cuentas.leidasAlConsultar +
          cuentas.leidasAlEscribir -
          antes.leidasAlConsultar -
          antes.leidasAlEscribir,
        escritas,
        nuevas,
        mal: actual.equivocadas.length - estado.equivocadas.length,
      },
    ],
  };
}

const seguir = (estado: EstadoDeAlmacen): Transicion | null =>
  estado.escena.deUnaVez === 0 ? micropaso(estado) : variasDeUnaVez(estado, estado.escena.deUnaVez);

/* ── Cortes ────────────────────────────────────────────────────────────────────────────────────────── */

/** La página que se escribiría en el próximo paso, o `null` si no toca ninguna. */
function paginaEnCurso(estado: EstadoDeAlmacen): number | null {
  const siguiente = micropaso(estado)?.sucesos[0];
  if (siguiente?.tipo === 'escribe-pagina') return siguiente.escrita.pagina;
  // También se escribe una con cambios cuando tiene que dejar su sitio en memoria a la que se va a leer.
  return siguiente?.tipo === 'visita'
    ? (siguiente.salen.find(({ escrita }) => escrita !== null)?.pagina ?? null)
    : null;
}

function cortarLaLuz(estado: EstadoDeAlmacen, aMedias: boolean): Transicion {
  if (!estado.luz) return rechazar(estado, 'no-hay-luz');
  const enCurso = aMedias ? paginaEnCurso(estado) : null;
  if (aMedias && enCurso === null) return rechazar(estado, 'no-se-escribe');
  const { datos, tarea } = estado;
  let queda: Arbol | Lsm;
  let enMemoria: number;
  let porDelante = 0;
  let sinApuntar: readonly number[] = [];
  if (datos.clase === 'arbol') {
    const rota =
      enCurso === null ? datos : escribirPagina(datos, enCurso, estado.escena.quitadas, true).arbol;
    queda = apagarArbol(rota);
    enMemoria = sucias(datos).length;
    porDelante = datos.porEscribir.length - rota.porEscribir.length;
    sinApuntar = rota.porEscribir.map(({ lsn }) => lsn);
  } else {
    queda = apagarLsm(datos);
    enMemoria = datos.memtable.length;
  }
  const sinContestar = tarea?.tipo === 'confirma' || tarea?.tipo === 'baja' ? tarea.escritura : null;
  return {
    estado: {
      ...estado,
      datos: queda,
      luz: false,
      tarea: null,
      cortes: estado.cortes + 1,
    },
    sucesos: [
      {
        tipo: 'se-va-la-luz',
        aMedias: enCurso,
        porDelante,
        enMemoria,
        sinApuntar,
        motor: datos.clase,
        sinContestar,
      },
    ],
  };
}

function encender(estado: EstadoDeAlmacen): Transicion {
  if (estado.luz) return rechazar(estado, 'ya-hay-luz');
  const { datos } = estado;
  const sobran = datos.clase === 'lsm' ? sobrantes(datos) : [];
  const apuntes = datos.registro.length;
  return {
    estado: {
      ...estado,
      luz: true,
      datos: datos.clase === 'lsm' ? sinSobrantes(datos) : datos,
      tarea: apuntes === 0 ? null : { tipo: 'recupera', apuntes },
    },
    sucesos: [{ tipo: 'vuelve-la-luz', apuntes, sobran }],
  };
}

function ponerAlDia(estado: EstadoDeAlmacen): Transicion {
  if (!estado.luz) return rechazar(estado, 'no-hay-luz');
  if (estado.tarea !== null) return rechazar(estado, 'esta-ocupado');
  const { datos } = estado;
  if (datos.clase === 'arbol') {
    return datos.registro.length + datos.porEscribir.length === 0
      ? rechazar(estado, 'nada-que-guardar')
      : seguirControl(estado, datos, sucias(datos));
  }
  return datos.memtable.length === 0
    ? rechazar(estado, 'nada-que-guardar')
    : empezarObra(estado, datos, planDeVolcado(datos));
}

/**
 * Un motor puede escribir una página con cambios cuando le convenga. Si su apunte todavía no estaba en el
 * registro, va por delante, y con él queda confirmada la escritura que lo esperaba.
 */
function escribirYa(estado: EstadoDeAlmacen, pagina: number): Transicion {
  const { datos, tarea, escena } = estado;
  if (!estado.luz) return rechazar(estado, 'no-hay-luz');
  if (tarea !== null && tarea.tipo !== 'confirma') return rechazar(estado, 'esta-ocupado');
  if (datos.clase === 'lsm' || !sucias(datos).includes(pagina)) return rechazar(estado, 'nada-que-guardar');
  const { arbol, escrita } = escribirPagina(datos, pagina, escena.quitadas);
  const escribe: SucesoDeAlmacen = { tipo: 'escribe-pagina', escrita, quedan: sucias(arbol).length };
  const con = { ...contar(estado, costeDe([escrita], estado)), datos: arbol };
  if (tarea === null || escrita.apuntes.length === 0) return { estado: con, sucesos: [escribe] };
  const apuntado = resumenDeApuntes(escrita.apuntes, estado);
  return {
    estado: confirmar(con, tarea.escritura),
    sucesos: [escribe, { tipo: 'confirma', escritura: tarea.escritura, ...apuntado, memtable: null }],
  };
}

/** Las claves que se pueden pedir: números enteros que caben en la hoja. */
const esClave = (clave: number): boolean => Number.isInteger(clave) && clave >= 0 && clave <= 9999;

function aplicar(estado: EstadoDeAlmacen, accion: AccionDeAlmacen): Transicion {
  switch (accion.tipo) {
    case 'seguir': {
      if (!estado.luz) return rechazar(estado, 'no-hay-luz');
      return seguir(estado) ?? rechazar(estado, 'nada-que-guardar');
    }
    case 'pedir':
      return esClave(accion.operacion.clave) &&
        (accion.operacion.tipo !== 'recorre' || esClave(accion.operacion.hasta))
        ? {
            estado: { ...estado, pedidos: [...estado.pedidos, accion.operacion] },
            sucesos: [{ tipo: 'pide', operacion: accion.operacion }],
          }
        : rechazar(estado, 'clave-rara');
    case 'cortar-la-luz':
      return cortarLaLuz(estado, accion.aMedias);
    case 'encender':
      return encender(estado);
    case 'escribir-pagina':
      return escribirYa(estado, accion.pagina);
    case 'poner-al-dia':
      return ponerAlDia(estado);
  }
}

/** Hace lo que se pide y, si ha servido para algo, el guion avanza un paso. */
function reducir(estado: EstadoDeAlmacen, accion: AccionDeAlmacen): Transicion {
  const [previsto, ...quedan] = estado.guion;
  const transicion = aplicar(estado, accion);
  if (previsto === undefined || transicion.estado === estado || accion.tipo === 'pedir') return transicion;
  const guion = previsto.tras === 0 ? quedan : [{ ...previsto, tras: previsto.tras - 1 }, ...quedan];
  return { ...transicion, estado: { ...transicion.estado, guion } };
}

/** Lo que diga el guion. Si no dice nada, seguir, y mientras queden cortes por probar, que se vaya la luz. */
function alternativas(estado: EstadoDeAlmacen): readonly AccionDeAlmacen[] {
  const [previsto] = estado.guion;
  if (previsto?.tras === 0 && aplicar(estado, previsto.accion).estado !== estado) return [previsto.accion];
  if (!estado.luz) return [{ tipo: 'encender' }];
  const sigue: readonly AccionDeAlmacen[] = seguir(estado) === null ? [] : [{ tipo: 'seguir' }];
  if (sigue.length === 0 || estado.cortes >= estado.escena.cortes) return sigue;
  const corta: AccionDeAlmacen = { tipo: 'cortar-la-luz', aMedias: false };
  const { datos, tarea } = estado;
  if (datos.clase === 'arbol' && tarea?.tipo === 'confirma') {
    return [
      ...sigue,
      corta,
      ...sucias(datos)
        .slice(-1)
        .map((pagina): AccionDeAlmacen => ({ tipo: 'escribir-pagina', pagina })),
    ];
  }
  return paginaEnCurso(estado) === null
    ? [...sigue, corta]
    : [...sigue, corta, { tipo: 'cortar-la-luz', aMedias: true }];
}

export const motorDeAlmacen: Motor<
  ConfiguracionDeAlmacen,
  EstadoDeAlmacen,
  AccionDeAlmacen,
  SucesoDeAlmacen
> = {
  id: 'lab11/almacenamiento',
  iniciar,
  reducir,
  siguiente: (estado) => alternativas(estado)[0] ?? null,
  alternativas,
  describir: (accion, estado) => describirAccion(accion, estado, reducir),
  narrar: narrarSuceso,
  piezas: piezasDeAlmacen,
  examinar: examinarPieza,
  invariantes: invariantesDeAlmacen,
};
