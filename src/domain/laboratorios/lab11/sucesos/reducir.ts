/**
 * El servidor, hilo por hilo. El tiempo salta de una cosa a la siguiente: llega algo, el disco contesta o un
 * hilo termina lo que tenía entre manos.
 *
 * Un hilo hace sus tareas en orden y no suelta el núcleo hasta que se duerme. Se duerme cuando llama al
 * sistema para esperar algo que todavía no ha ocurrido, y esa es toda la diferencia entre los tres repartos:
 * a quién espera cada uno cuando se duerme.
 */
import {
  abrirNucleo,
  apuntarHecha,
  cerrar,
  colgar,
  hayAlgo,
  leer,
  llegar,
  buzonDe,
  pedirLectura,
  recogerAvisos,
  recogerHechas,
} from './nucleo.ts';
import type { Hecha } from './nucleo.ts';
import type {
  AccionDeSucesos,
  ClaseDePeticion,
  Conexion,
  ConfiguracionDeSucesos,
  Espera,
  EstadoDeSucesos,
  Hilo,
  Llegada,
  Papel,
  SucesoDeSucesos,
  Tarea,
} from './tipos.ts';

export interface TransicionDeSucesos {
  readonly estado: EstadoDeSucesos;
  readonly sucesos: readonly SucesoDeSucesos[];
}

/**
 * Lo que cuesta cada cosa, en microsegundos. Son números redondos, elegidos para que se vea quién espera a
 * quién. `pruebas/lab11/sucesos/programas/costes.c` mide los tres en la máquina en que se ejecute.
 */
export const COSTES = {
  /** Entrar en el sistema y volver. */
  llamada: 1,
  /** Mover el contenido de un mensaje entre el sistema y el programa. */
  mover: 1,
  /** Poner en marcha un hilo que dormía. */
  despertar: 5,
} as const;

/** Bytes de las peticiones que hace el lector, y lo que cuesta contestar a las que tardan. */
export const PETICION_DEL_LECTOR = { bytes: 300, micros: 5000 } as const;

const CALLADA: Conexion = {
  cerrada: false,
  pide: 0,
  enviados: 0,
  recibidos: 0,
  disco: 0,
  calculo: 0,
  completa: null,
  contestada: null,
};

const contar = (cuantos: number): readonly number[] => Array.from({ length: cuantos }, (_, i) => i);

export function iniciar(configuracion: ConfiguracionDeSucesos): EstadoDeSucesos {
  const { modo, conexiones, hilos, grupo, aviso, bufer, peticiones } = configuracion;
  const deConexiones = modo === 'hilo-por-cliente';
  const dormido = (
    papel: Papel,
    espera: Espera,
    conexion: number | null,
    tareas: readonly Tarea[],
  ): Hilo => ({
    papel,
    conexion,
    fase: { tipo: 'dormido', espera, desde: 0, vuelve: null },
    tareas,
  });
  const atendidas = deConexiones ? Math.min(hilos, conexiones) : 0;
  const vacio = abrirNucleo(modo === 'proactor' ? 'terminada' : aviso, conexiones, bufer);
  const llegadas: readonly Llegada[] = peticiones.flatMap(({ conexion, trozos }) =>
    trozos.map(({ en, bytes }) => ({ en, conexion, bytes })),
  );
  return {
    configuracion,
    ahora: 0,
    nucleo: modo === 'proactor' ? contar(conexiones).reduce(pedirLectura, vacio) : vacio,
    conexiones: contar(conexiones).map((conexion) => {
      const suya = peticiones.find((peticion) => peticion.conexion === conexion);
      return suya === undefined ? CALLADA : { ...CALLADA, disco: suya.disco, calculo: suya.calculo };
    }),
    hilos: [
      ...(deConexiones
        ? contar(atendidas).map((conexion) =>
            dormido('cliente', 'cliente', conexion, [{ tipo: 'leer', conexion, retomada: true }]),
          )
        : [
            dormido('avisos', 'avisos', null, [
              { tipo: 'recoger', retomada: true, cuantas: 0, sinLlamar: false },
            ]),
          ]),
      ...contar(grupo).map(() => dormido('grupo', 'encargos', null, [])),
    ],
    turno: [],
    puerta: deConexiones ? contar(conexiones).slice(atendidas) : [],
    encargos: [],
    pedidas: [],
    discos: [],
    llegadas: llegadas.toSorted((una, otra) => una.en - otra.en),
    llamadas: 0,
    despertares: 0,
    despiertosALaVez: 0,
  };
}

/** Lo que lleva hecho una transición. Se queda aquí: fuera solo se ve el estado final. */
interface Marcha {
  estado: EstadoDeSucesos;
  readonly sucesos: SucesoDeSucesos[];
}

const cambiar = (marcha: Marcha, cambios: Partial<EstadoDeSucesos>): void => {
  marcha.estado = { ...marcha.estado, ...cambios };
};

export const conexionDe = ({ conexiones }: EstadoDeSucesos, numero: number): Conexion =>
  conexiones[numero] ?? CALLADA;

const cambiarConexion = (marcha: Marcha, numero: number, cambios: Partial<Conexion>): void => {
  const { conexiones } = marcha.estado;
  cambiar(marcha, {
    conexiones: conexiones.with(numero, { ...conexionDe(marcha.estado, numero), ...cambios }),
  });
};

const cambiarHilo = (marcha: Marcha, numero: number, cambios: Partial<Hilo>): void => {
  cambiar(marcha, {
    hilos: marcha.estado.hilos.map((hilo, i) => (i === numero ? { ...hilo, ...cambios } : hilo)),
  });
};

/** Quién es un hilo, para contar lo que hace. */
const delHilo = ({ estado }: Marcha, hilo: number): { readonly hilo: number; readonly papel: Papel } => ({
  hilo,
  papel: estado.hilos[hilo]?.papel ?? 'avisos',
});

/** Bytes de su petición que el programa aún no tiene. */
export const loQueFalta = ({ pide, recibidos }: Conexion): number => pide - recibidos;

export const despiertos = ({ hilos }: EstadoDeSucesos): number =>
  hilos.filter(({ fase }) => fase.tipo === 'ocupado' || fase.tipo === 'en-turno').length;

export const nucleosLibres = ({ configuracion, hilos }: EstadoDeSucesos): number =>
  configuracion.nucleos - hilos.filter(({ fase }) => fase.tipo === 'ocupado').length;

/** El hilo que dormía ya tiene algo que hacer. Le toca cuando haya un núcleo libre. */
function despertar(marcha: Marcha, numero: number): void {
  const hilo = marcha.estado.hilos[numero];
  if (hilo?.fase.tipo !== 'dormido') return;
  const { espera, desde } = hilo.fase;
  const { ahora, turno } = marcha.estado;
  cambiarHilo(marcha, numero, {
    fase: { tipo: 'en-turno', desde: ahora },
    tareas: [{ tipo: 'despertar', espera, dormido: ahora - desde }, ...hilo.tareas],
  });
  cambiar(marcha, { turno: [...turno, numero], despertares: marcha.estado.despertares + 1 });
  cambiar(marcha, { despiertosALaVez: Math.max(marcha.estado.despiertosALaVez, despiertos(marcha.estado)) });
}

function dormir(marcha: Marcha, numero: number, espera: Espera, vuelve: number | null = null): void {
  const conexion = marcha.estado.hilos[numero]?.conexion ?? null;
  cambiarHilo(marcha, numero, { fase: { tipo: 'dormido', espera, desde: marcha.estado.ahora, vuelve } });
  if (espera !== 'disco')
    marcha.sucesos.push({ tipo: 'se-duerme', ...delHilo(marcha, numero), espera, conexion });
}

/** Despierta a quien esperaba avisos, si ya hay alguno. */
function avisarAlHilo(marcha: Marcha): void {
  const { nucleo, hilos } = marcha.estado;
  if (nucleo.lista.length + nucleo.hechas.length === 0) return;
  const suyo = hilos.findIndex(
    ({ papel, fase }) => papel === 'avisos' && fase.tipo === 'dormido' && fase.espera === 'avisos',
  );
  if (suyo !== -1) despertar(marcha, suyo);
}

/** Qué se encuentra lo que llega a una conexión, y a quién despierta. */
function entregar(marcha: Marcha, conexion: number, bytes: number | null): void {
  const { nucleo: antes, configuracion, hilos, puerta } = marcha.estado;
  const nucleo = bytes === null ? colgar(antes, conexion) : llegar(antes, conexion, bytes);
  cambiar(marcha, { nucleo });
  const suyo = hilos.findIndex((hilo) => hilo.papel === 'cliente' && hilo.conexion === conexion);
  const duerme = hilos[suyo]?.fase.tipo === 'dormido';
  const encuentra =
    configuracion.modo === 'reactor'
      ? antes.lista.includes(conexion)
        ? 'ya-avisado'
        : 'aviso'
      : configuracion.modo === 'proactor'
        ? buzonDe(antes, conexion).pedida
          ? 'bufer'
          : 'sin-bufer'
        : puerta.includes(conexion)
          ? 'nadie'
          : duerme
            ? 'su-hilo'
            : 'su-hilo-ocupado';
  marcha.sucesos.push(
    bytes === null
      ? { tipo: 'cuelga', conexion }
      : { tipo: 'llega', conexion, bytes, encuentra, faltan: loQueNoHaMandado(marcha.estado, conexion) },
  );
  if (configuracion.modo === 'hilo-por-cliente') {
    if (duerme) despertar(marcha, suyo);
  } else {
    avisarAlHilo(marcha);
  }
}

/** Bytes de su petición que el cliente todavía no ha mandado. */
export const loQueNoHaMandado = (estado: EstadoDeSucesos, conexion: number): number => {
  const { pide, enviados } = conexionDe(estado, conexion);
  return pide - enviados;
};

/** El cliente manda bytes. Si es lo último de la petición, desde ahora espera la respuesta. */
function mandar(marcha: Marcha, conexion: number, bytes: number, pide: number): void {
  const suya = conexionDe(marcha.estado, conexion);
  const enviados = suya.enviados + bytes;
  cambiarConexion(marcha, conexion, {
    pide,
    enviados,
    completa: enviados >= pide ? marcha.estado.ahora : null,
  });
  entregar(marcha, conexion, bytes);
}

/** Lo que hay que hacer con una petición que ya se tiene entera, según quién la tenga. */
function porHacer(estado: EstadoDeSucesos, conexion: number, papel: Papel, disco: number): readonly Tarea[] {
  const { calculo } = conexionDe(estado, conexion);
  const { modo, grupo } = estado.configuracion;
  if (papel === 'avisos' && grupo > 0) {
    // Con el proactor, el disco no hace esperar a nadie: solo se encarga lo que hay que calcular.
    const seEncarga = modo === 'proactor' ? disco === 0 && calculo > 0 : disco > 0 || calculo > 0;
    if (seEncarga) return [{ tipo: 'encargar', conexion }];
  }
  const traer: readonly Tarea[] = disco > 0 ? [{ tipo: 'disco', conexion }] : [];
  if (papel === 'avisos' && modo === 'proactor' && disco > 0) return traer;
  return [
    ...traer,
    ...(calculo > 0 ? [{ tipo: 'calcular', conexion } as const] : []),
    { tipo: 'escribir', conexion },
  ];
}

/** El programa tiene unos bytes más de una petición. Devuelve lo que toca hacer ahora con ella. */
function recibir(marcha: Marcha, numero: number, conexion: number, bytes: number): readonly Tarea[] {
  const suya = conexionDe(marcha.estado, conexion);
  cambiarConexion(marcha, conexion, { recibidos: suya.recibidos + bytes });
  const falta = loQueFalta(conexionDe(marcha.estado, conexion));
  const papel = marcha.estado.hilos[numero]?.papel ?? 'avisos';
  return falta === 0 ? porHacer(marcha.estado, conexion, papel, suya.disco) : [];
}

/** La conexión se cierra, y el hilo que la atendía queda libre para otra. */
function despedir(marcha: Marcha, numero: number, conexion: number): void {
  cambiarConexion(marcha, conexion, { cerrada: true });
  cambiar(marcha, { nucleo: cerrar(marcha.estado.nucleo, conexion) });
  if (marcha.estado.hilos[numero]?.papel === 'cliente') cambiarHilo(marcha, numero, { conexion: null });
}

function contestar(marcha: Marcha, numero: number, conexion: number, yaEnviada: boolean): void {
  const { ahora } = marcha.estado;
  const { completa } = conexionDe(marcha.estado, conexion);
  cambiarConexion(marcha, conexion, { contestada: ahora });
  marcha.sucesos.push({
    tipo: 'contesta',
    ...delHilo(marcha, numero),
    conexion,
    tardo: ahora - (completa ?? ahora),
    yaEnviada,
  });
  despedir(marcha, numero, conexion);
}

const pedir = (marcha: Marcha, que: Hecha['que'], conexion: number): void => {
  cambiar(marcha, { pedidas: [...marcha.estado.pedidas, { que, conexion }] });
};

/** Qué hace un hilo que ha acabado sus tareas; `null` si no le queda nada, ni ahora ni nunca. */
function loQueToca(marcha: Marcha, numero: number, hilo: Hilo): readonly Tarea[] | null {
  const { puerta, encargos } = marcha.estado;
  if (hilo.papel === 'avisos') return [{ tipo: 'recoger', retomada: false, cuantas: 0, sinLlamar: false }];
  if (hilo.papel === 'cliente') {
    const conexion = hilo.conexion ?? puerta[0];
    if (conexion === undefined) return null;
    if (hilo.conexion === null) {
      cambiar(marcha, { puerta: puerta.slice(1) });
      cambiarHilo(marcha, numero, { conexion });
    }
    return [{ tipo: 'leer', conexion, retomada: false }];
  }
  const [conexion] = encargos;
  if (conexion === undefined) return [];
  cambiar(marcha, { encargos: encargos.slice(1) });
  marcha.sucesos.push({ tipo: 'coge', ...delHilo(marcha, numero), conexion });
  const { modo } = marcha.estado.configuracion;
  return porHacer(
    marcha.estado,
    conexion,
    'grupo',
    modo === 'proactor' ? 0 : conexionDe(marcha.estado, conexion).disco,
  );
}

/** Le pide una lectura al sistema. Si ya había llegado algo, vuelve hecha. */
function entregarLectura(marcha: Marcha, conexion: number): void {
  const antes = marcha.estado.nucleo;
  const nucleo = pedirLectura(antes, conexion);
  cambiar(marcha, { nucleo });
  const [hecha] = nucleo.hechas.slice(antes.hechas.length);
  if (hecha === undefined) return;
  const quedan = buzonDe(nucleo, conexion).bytes;
  marcha.sucesos.push({ tipo: 'lee-en-el-acto', conexion, bytes: hecha.bytes, quedan, colaIgual: false });
}

/** Entrega al sistema todo lo que el programa tenía pedido. */
function entregarPedidas(marcha: Marcha): void {
  const { pedidas, ahora } = marcha.estado;
  cambiar(marcha, { pedidas: [] });
  for (const { que, conexion } of pedidas) {
    const { nucleo, discos } = marcha.estado;
    if (que === 'lectura') entregarLectura(marcha, conexion);
    else if (que === 'respuesta')
      cambiar(marcha, { nucleo: apuntarHecha(nucleo, { que, conexion, bytes: 0 }) });
    else {
      const { disco } = conexionDe(marcha.estado, conexion);
      cambiar(marcha, { discos: [...discos, { conexion, acaba: ahora + disco }] });
      marcha.sucesos.push({ tipo: 'pide-al-disco', conexion, tarda: disco });
    }
  }
}

/** El hilo se pone con una tarea que gasta procesador. */
function ocupar(marcha: Marcha, numero: number, cuesta: number): void {
  const { ahora } = marcha.estado;
  cambiarHilo(marcha, numero, { fase: { tipo: 'ocupado', desde: ahora, acaba: ahora + cuesta } });
}

/** Se cuenta cuando vuelve. La que duerme a un hilo se cuenta al despertarlo, y así todos cuentan igual. */
const unaLlamada = (marcha: Marcha): void => {
  cambiar(marcha, { llamadas: marcha.estado.llamadas + 1 });
};

/**
 * Empieza la primera tarea del hilo, que tiene un núcleo. Dice si la tarea ha quedado en marcha, si el hilo
 * se ha dormido o si no costaba nada y ya está hecha.
 */
function empezarTarea(
  marcha: Marcha,
  numero: number,
  hilo: Hilo,
  tarea: Tarea,
): 'en-marcha' | 'dormido' | 'hecha' {
  const { configuracion, ahora } = marcha.estado;
  const proactor = configuracion.modo === 'proactor';
  switch (tarea.tipo) {
    case 'despertar':
      ocupar(marcha, numero, COSTES.despertar);
      return 'en-marcha';
    case 'recoger': {
      // Lo que ya está hecho se mira sin llamar al sistema: esa cola la comparten los dos. Solo cuando está
      // vacía se llama, y entonces se le entrega de una vez todo lo pedido hasta ahora.
      const sinLlamar = proactor && !tarea.retomada && marcha.estado.nucleo.hechas.length > 0;
      if (proactor && !sinLlamar) entregarPedidas(marcha);
      const { nucleo } = marcha.estado;
      const hayAvisos = nucleo.lista.some((conexion) => hayAlgo(nucleo, conexion));
      if (!hayAvisos && nucleo.hechas.length === 0) {
        // Al mirarlas, el sistema borra de la lista las que ya no tienen nada, y ninguna tenía.
        cambiar(marcha, { nucleo: { ...nucleo, lista: [] } });
        cambiarHilo(marcha, numero, { tareas: [{ ...tarea, retomada: true }] });
        dormir(marcha, numero, 'avisos');
        return 'dormido';
      }
      const movidas = nucleo.hechas.filter(({ que }) => que !== 'disco').length;
      cambiarHilo(marcha, numero, { tareas: [{ ...tarea, cuantas: nucleo.hechas.length, sinLlamar }] });
      ocupar(marcha, numero, (sinLlamar ? 0 : COSTES.llamada) + COSTES.mover * movidas);
      return 'en-marcha';
    }
    case 'leer': {
      const hay = hayAlgo(marcha.estado.nucleo, tarea.conexion);
      if (!hay && hilo.papel === 'cliente') {
        cambiarHilo(marcha, numero, { tareas: [{ ...tarea, retomada: true }] });
        dormir(marcha, numero, 'cliente');
        return 'dormido';
      }
      ocupar(marcha, numero, COSTES.llamada + (hay ? COSTES.mover : 0));
      return 'en-marcha';
    }
    case 'disco': {
      if (proactor && hilo.papel === 'avisos') {
        pedir(marcha, 'disco', tarea.conexion);
        return 'hecha';
      }
      const { disco } = conexionDe(marcha.estado, tarea.conexion);
      marcha.sucesos.push({
        tipo: 'va-al-disco',
        ...delHilo(marcha, numero),
        conexion: tarea.conexion,
        tarda: disco,
      });
      dormir(marcha, numero, 'disco', ahora + disco);
      return 'dormido';
    }
    case 'calcular': {
      const { calculo } = conexionDe(marcha.estado, tarea.conexion);
      marcha.sucesos.push({
        tipo: 'empieza-a-calcular',
        ...delHilo(marcha, numero),
        conexion: tarea.conexion,
        tarda: calculo,
      });
      ocupar(marcha, numero, calculo);
      return 'en-marcha';
    }
    case 'escribir':
      if (proactor && hilo.papel === 'avisos') {
        pedir(marcha, 'respuesta', tarea.conexion);
        return 'hecha';
      }
      ocupar(marcha, numero, COSTES.llamada + COSTES.mover);
      return 'en-marcha';
    case 'encargar':
      ocupar(marcha, numero, COSTES.llamada);
      return 'en-marcha';
  }
}

/** El hilo, que tiene un núcleo, sigue con lo suyo hasta quedarse con algo entre manos o dormirse. */
function seguir(marcha: Marcha, numero: number): void {
  for (;;) {
    const hilo = marcha.estado.hilos[numero];
    if (hilo === undefined) return;
    const tareas = hilo.tareas.length > 0 ? hilo.tareas : loQueToca(marcha, numero, hilo);
    if (tareas === null) {
      cambiarHilo(marcha, numero, { fase: { tipo: 'acabado' } });
      marcha.sucesos.push({ tipo: 'acaba', ...delHilo(marcha, numero) });
      return;
    }
    const [primera, ...resto] = tareas;
    if (primera === undefined) {
      dormir(marcha, numero, 'encargos');
      return;
    }
    cambiarHilo(marcha, numero, { tareas });
    if (empezarTarea(marcha, numero, hilo, primera) !== 'hecha') return;
    cambiarHilo(marcha, numero, { tareas: resto });
  }
}

/** Los núcleos libres se dan a los hilos que esperan uno, por orden. */
function repartirNucleos(marcha: Marcha): void {
  for (;;) {
    const [primero, ...resto] = marcha.estado.turno;
    if (primero === undefined || nucleosLibres(marcha.estado) <= 0) return;
    cambiar(marcha, { turno: resto });
    seguir(marcha, primero);
  }
}

/** Lo que hace el programa con cada cosa que el sistema le entrega ya hecha. */
function atenderHecha(marcha: Marcha, numero: number, { que, conexion, bytes }: Hecha): readonly Tarea[] {
  if (que === 'respuesta') {
    contestar(marcha, numero, conexion, true);
    return [];
  }
  if (que === 'disco') return porHacer(marcha.estado, conexion, 'avisos', 0);
  if (bytes === 0) {
    marcha.sucesos.push({ tipo: 'se-despide', ...delHilo(marcha, numero), conexion });
    despedir(marcha, numero, conexion);
    return [];
  }
  const tareas = recibir(marcha, numero, conexion, bytes);
  const faltan = loQueFalta(conexionDe(marcha.estado, conexion));
  marcha.sucesos.push({ tipo: 'ya-estaba', ...delHilo(marcha, numero), conexion, bytes, faltan });
  if (faltan > 0) pedir(marcha, 'lectura', conexion);
  return tareas;
}

function recogido(
  marcha: Marcha,
  numero: number,
  { cuantas, sinLlamar }: Extract<Tarea, { tipo: 'recoger' }>,
): readonly Tarea[] {
  const { nucleo, configuracion } = marcha.estado;
  if (configuracion.modo === 'proactor') {
    const { nucleo: despues, recogidas } = recogerHechas(nucleo, cuantas);
    cambiar(marcha, { nucleo: despues });
    marcha.sucesos.push({
      tipo: 'recoge-hechas',
      ...delHilo(marcha, numero),
      hechas: recogidas,
      sinLlamar,
      colaIgual: false,
    });
    return recogidas.flatMap((hecha) => atenderHecha(marcha, numero, hecha));
  }
  const { nucleo: despues, avisos } = recogerAvisos(nucleo, configuracion.avisosPorVez);
  cambiar(marcha, { nucleo: despues });
  const vuelven = configuracion.aviso === 'nivel';
  const quedan = despues.lista.length - (vuelven ? avisos.length : 0);
  marcha.sucesos.push({ tipo: 'recoge-avisos', ...delHilo(marcha, numero), avisos, vuelven, quedan });
  return avisos.map((conexion) => ({ tipo: 'leer', conexion, retomada: false }));
}

function leido(marcha: Marcha, numero: number, hilo: Hilo, conexion: number): readonly Tarea[] {
  const { nucleo: antes, configuracion } = marcha.estado;
  const { nucleo, leidos } = leer(antes, conexion, configuracion.bufer);
  cambiar(marcha, { nucleo });
  if (leidos === null) {
    marcha.sucesos.push({ tipo: 'nada-que-leer', ...delHilo(marcha, numero), conexion });
    return [];
  }
  if (leidos === 0) {
    marcha.sucesos.push({ tipo: 'se-despide', ...delHilo(marcha, numero), conexion });
    despedir(marcha, numero, conexion);
    return [];
  }
  const tareas = recibir(marcha, numero, conexion, leidos);
  const faltan = loQueFalta(conexionDe(marcha.estado, conexion));
  const quedan = buzonDe(nucleo, conexion).bytes;
  marcha.sucesos.push({ tipo: 'lee', ...delHilo(marcha, numero), conexion, bytes: leidos, faltan, quedan });
  return faltan > 0 && hilo.papel === 'avisos' && configuracion.apurar
    ? [{ tipo: 'leer', conexion, retomada: false }]
    : tareas;
}

/** Un hilo termina la tarea que tenía entre manos. Devuelve las que salen de ella. */
function terminarTarea(marcha: Marcha, numero: number, hilo: Hilo, tarea: Tarea): readonly Tarea[] {
  switch (tarea.tipo) {
    case 'despertar':
      marcha.sucesos.push({
        tipo: 'despierta',
        ...delHilo(marcha, numero),
        espera: tarea.espera,
        dormido: tarea.dormido,
      });
      return [];
    case 'recoger':
      if (!tarea.sinLlamar) unaLlamada(marcha);
      return recogido(marcha, numero, tarea);
    case 'leer':
      unaLlamada(marcha);
      return leido(marcha, numero, hilo, tarea.conexion);
    case 'disco':
      return [];
    case 'calcular': {
      const { calculo } = conexionDe(marcha.estado, tarea.conexion);
      marcha.sucesos.push({
        tipo: 'calculado',
        ...delHilo(marcha, numero),
        conexion: tarea.conexion,
        tarda: calculo,
      });
      return [];
    }
    case 'escribir':
      unaLlamada(marcha);
      contestar(marcha, numero, tarea.conexion, false);
      return [];
    case 'encargar': {
      const { encargos, hilos } = marcha.estado;
      marcha.sucesos.push({
        tipo: 'encarga',
        ...delHilo(marcha, numero),
        conexion: tarea.conexion,
        delante: encargos.length,
      });
      cambiar(marcha, { encargos: [...encargos, tarea.conexion] });
      const libre = hilos.findIndex(
        ({ papel, fase }) => papel === 'grupo' && fase.tipo === 'dormido' && fase.espera === 'encargos',
      );
      if (libre !== -1) despertar(marcha, libre);
      return [];
    }
  }
}

/** Lo próximo que va a ocurrir. Si caen dos cosas a la vez, primero llega lo de fuera. */
type Proximo =
  | { readonly en: number; readonly tipo: 'llegada'; readonly llegada: Llegada }
  | { readonly en: number; readonly tipo: 'disco'; readonly conexion: number }
  | { readonly en: number; readonly tipo: 'hilo'; readonly numero: number };

export function proximo({ llegadas, discos, hilos }: EstadoDeSucesos): Proximo | null {
  const [llegada] = llegadas;
  const candidatos: readonly Proximo[] = [
    ...(llegada === undefined ? [] : [{ en: llegada.en, tipo: 'llegada', llegada } as const]),
    ...discos.map(({ conexion, acaba }) => ({ en: acaba, tipo: 'disco', conexion }) as const),
    ...hilos.flatMap(({ fase }, numero): readonly Proximo[] => {
      if (fase.tipo === 'ocupado') return [{ en: fase.acaba, tipo: 'hilo', numero }];
      return fase.tipo === 'dormido' && fase.vuelve !== null
        ? [{ en: fase.vuelve, tipo: 'hilo', numero }]
        : [];
    }),
  ];
  return candidatos.reduce<Proximo | null>(
    (mejor, uno) => (mejor === null || uno.en < mejor.en ? uno : mejor),
    null,
  );
}

function ocurrir(marcha: Marcha, suceso: Proximo): void {
  cambiar(marcha, { ahora: suceso.en });
  switch (suceso.tipo) {
    case 'llegada': {
      const { conexion, bytes } = suceso.llegada;
      cambiar(marcha, { llegadas: marcha.estado.llegadas.slice(1) });
      const suya = marcha.estado.configuracion.peticiones.find((una) => una.conexion === conexion);
      const pide = suya?.trozos.reduce((suma, trozo) => suma + trozo.bytes, 0) ?? bytes;
      mandar(marcha, conexion, bytes, pide);
      return;
    }
    case 'disco': {
      const { conexion } = suceso;
      cambiar(marcha, {
        discos: marcha.estado.discos.filter((uno) => uno.conexion !== conexion),
        nucleo: apuntarHecha(marcha.estado.nucleo, { que: 'disco', conexion, bytes: 0 }),
      });
      marcha.sucesos.push({ tipo: 'trae-el-disco', conexion, hilo: null });
      avisarAlHilo(marcha);
      return;
    }
    case 'hilo': {
      const hilo = marcha.estado.hilos[suceso.numero];
      const [tarea, ...resto] = hilo?.tareas ?? [];
      if (hilo === undefined || tarea === undefined) return;
      if (hilo.fase.tipo === 'dormido') {
        // Vuelve del disco: la lectura ya está hecha y solo falta que el hilo se ponga en marcha.
        if (tarea.tipo === 'disco')
          marcha.sucesos.push({ tipo: 'trae-el-disco', conexion: tarea.conexion, hilo: suceso.numero });
        cambiarHilo(marcha, suceso.numero, { tareas: resto });
        despertar(marcha, suceso.numero);
        return;
      }
      cambiarHilo(marcha, suceso.numero, { tareas: resto });
      const nuevas = terminarTarea(marcha, suceso.numero, hilo, tarea);
      cambiarHilo(marcha, suceso.numero, { tareas: [...nuevas, ...resto] });
      seguir(marcha, suceso.numero);
      return;
    }
  }
}

const nada = (estado: EstadoDeSucesos, porque: string): TransicionDeSucesos => ({
  estado,
  sucesos: [{ tipo: 'no-procede', porque }],
});

/** Si la cola de lo hecho se ve igual: las mismas cosas, de las mismas conexiones y en el mismo orden. */
const mismaCola = (una: readonly Hecha[], otra: readonly Hecha[]): boolean =>
  una.length === otra.length &&
  una.every(({ que, conexion }, lugar) => otra[lugar]?.que === que && otra[lugar].conexion === conexion);

/** Ejecuta algo que cambia el estado, reparte los núcleos libres y cuenta quién se ha quedado sin ninguno. */
function hacer(estado: EstadoDeSucesos, que: (marcha: Marcha) => void): TransicionDeSucesos {
  const marcha: Marcha = { estado, sucesos: [] };
  que(marcha);
  repartirNucleos(marcha);
  marcha.estado.turno.forEach((hilo, delante) => {
    if (!estado.turno.includes(hilo)) {
      marcha.sucesos.push({ tipo: 'sin-nucleo', ...delHilo(marcha, hilo), delante });
    }
  });
  // Hasta el final no se sabe: lo que se recoge puede dejar sitio, en el mismo paso, a otra lectura igual.
  const colaIgual = mismaCola(estado.nucleo.hechas, marcha.estado.nucleo.hechas);
  return {
    estado: marcha.estado,
    sucesos: marcha.sucesos.map((suceso) => ('colaIgual' in suceso ? { ...suceso, colaIgual } : suceso)),
  };
}

/** Lo que cambia en una conexión cuando el lector la hace hablar con una petición nueva. */
function peticionNueva(clase: ClaseDePeticion): {
  readonly pide: number;
  readonly cambios: Partial<Conexion>;
} {
  const { bytes, micros } = PETICION_DEL_LECTOR;
  switch (clase) {
    case 'corta':
      return { pide: bytes, cambios: {} };
    case 'a-medias':
      return { pide: 2 * bytes, cambios: {} };
    case 'con-disco':
      return { pide: bytes, cambios: { disco: micros } };
    case 'con-calculo':
      return { pide: bytes, cambios: { calculo: micros } };
  }
}

function hablar(estado: EstadoDeSucesos, conexion: number, clase: ClaseDePeticion): TransicionDeSucesos {
  const suya = estado.conexiones[conexion];
  const porque = suya === undefined ? 'Esa conexión no existe.' : porQueNoHabla(estado, suya, conexion);
  if (porque !== null) return nada(estado, porque);
  const { pide, enviados } = conexionDe(estado, conexion);
  if (enviados > 0) {
    return hacer(estado, (marcha) => {
      mandar(marcha, conexion, pide - enviados, pide);
    });
  }
  return hacer(estado, (marcha) => {
    const nueva = peticionNueva(clase);
    cambiarConexion(marcha, conexion, nueva.cambios);
    mandar(marcha, conexion, PETICION_DEL_LECTOR.bytes, nueva.pide);
  });
}

/** Por qué un cliente no puede hablar ahora, o `null` si puede. */
function porQueNoHabla(estado: EstadoDeSucesos, suya: Conexion, conexion: number): string | null {
  if (suya.cerrada) return 'Esa conexión ya está cerrada.';
  if (buzonDe(estado.nucleo, conexion).colgado) return 'Ese cliente ya ha colgado.';
  if (suya.completa !== null) return 'Ese cliente ya lo ha pedido todo y espera la respuesta.';
  if (estado.llegadas.some((una) => una.conexion === conexion)) return 'Ese cliente ya está hablando.';
  return null;
}

function colgarElCliente(estado: EstadoDeSucesos, conexion: number): TransicionDeSucesos {
  const suya = estado.conexiones[conexion];
  if (suya === undefined) return nada(estado, 'Esa conexión no existe.');
  if (suya.cerrada) return nada(estado, 'Esa conexión ya está cerrada.');
  if (buzonDe(estado.nucleo, conexion).colgado) return nada(estado, 'Ese cliente ya ha colgado.');
  if (suya.completa !== null) {
    return nada(estado, 'Ese cliente ya lo ha pedido todo, y no cuelga hasta tener la respuesta.');
  }
  return hacer(estado, (marcha) => {
    cambiar(marcha, { llegadas: estado.llegadas.filter((una) => una.conexion !== conexion) });
    entregar(marcha, conexion, null);
  });
}

export const siguiente = (estado: EstadoDeSucesos): AccionDeSucesos | null =>
  proximo(estado) === null ? null : { tipo: 'sigue' };

export function reducir(estado: EstadoDeSucesos, accion: AccionDeSucesos): TransicionDeSucesos {
  switch (accion.tipo) {
    case 'sigue': {
      const suceso = proximo(estado);
      return suceso === null
        ? nada(estado, 'No queda nada en marcha: todos los hilos duermen y ningún cliente va a hablar.')
        : hacer(estado, (marcha) => {
            ocurrir(marcha, suceso);
          });
    }
    case 'habla':
      return hablar(estado, accion.conexion, accion.clase);
    case 'cuelga':
      return colgarElCliente(estado, accion.conexion);
  }
}
