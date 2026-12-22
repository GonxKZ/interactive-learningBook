/**
 * Motor de la mesa SIMT: ejecuta un kernel escrito en un CUDA reducido y cuenta, instrucción a
 * instrucción, qué carriles trabajan y cuáles van vacíos.
 */
import type { Cifra } from '#dominio/anatomia/anatomia.ts';
import { crearAzar, tirarEntero } from '#dominio/azar/azar.ts';
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { Motor, Narracion, PiezaViva, Transicion } from '#dominio/laboratorios/nucleo/motor.ts';
import { CARRILES } from '../comun/bancos.ts';
import { analizar } from './lenguaje/analizar.ts';
import type { Kernel } from './lenguaje/arbol.ts';
import { KERNELS } from './kernels.ts';
import type { IdKernel } from './kernels.ts';
import {
  cicloDe,
  emitidasDe,
  emitir,
  giraEnVano,
  grupoQueToca,
  haAcabado,
  ocupadasDe,
  preparar,
  warpQueToca,
} from './maquina.ts';
import type { Ejecucion, Ocurrido, Planificacion, Warp } from './maquina.ts';
import { NINGUNO, carrilesDe, contar, esta, juntar, quitar } from './mascara.ts';

/** Con qué se llena el primer vector del kernel. Los demás empiezan a cero. */
export type Datos =
  | { readonly tipo: 'ceros' }
  | { readonly tipo: 'azar'; readonly semilla: number }
  /** Los mismos que salen al azar, de menor a mayor. */
  | { readonly tipo: 'ordenados'; readonly semilla: number }
  /** Un 2 para todos menos para un hilo, que tiene un 12. */
  | { readonly tipo: 'uno-largo' }
  /** Cada elemento dice cuál es el siguiente, y el siguiente nunca está cerca. */
  | { readonly tipo: 'cadena' };

export interface ConfiguracionSimt {
  readonly fuente: string;
  readonly datos: Datos;
  readonly bloques: number;
  readonly hilosPorBloque: number;
  readonly planificacion: Planificacion;
  /** Ciclos que tarda un dato de la memoria global; 0 para no contar la espera. */
  readonly latencia: number;
}

export interface EstadoSimt {
  readonly configuracion: ConfiguracionSimt;
  readonly kernel: Kernel;
  /** El primer vector tal como estaba al empezar. */
  readonly entrada: readonly number[];
  readonly ejecucion: Ejecucion;
  /** Ciclos de las ejecuciones que hubo antes en esta historia. */
  readonly ciclosAnteriores: number;
}

export type AccionSimt =
  | { readonly tipo: 'emitir'; readonly warp: number }
  | { readonly tipo: 'terminar' }
  | { readonly tipo: 'ejecutar'; readonly configuracion: ConfiguracionSimt }
  /** Cambia un dato de entrada y empieza de nuevo. */
  | { readonly tipo: 'poner-dato'; readonly hilo: number; readonly valor: number };

/** Una instrucción, como se lee en el kernel. */
interface Sitio {
  readonly linea: number;
  readonly texto: string;
}

export type SucesoSimt =
  | (Extract<Ocurrido, { tipo: 'emitida' }> & { readonly sitio: Sitio })
  | (Extract<Ocurrido, { tipo: 'separados' }> & { readonly sitio: Sitio; readonly reunion: number | null })
  | (Extract<Ocurrido, { tipo: 'juntos' }> & { readonly linea: number | null })
  | Extract<
      Ocurrido,
      { tipo: 'cede' | 'en-barrera' | 'barrera-abierta' | 'hilos-acabados' | 'bloque-acabado' }
    >
  | (Extract<Ocurrido, { tipo: 'parada' }> & { readonly atrapados: number })
  | { readonly tipo: 'empieza'; readonly nombre: string; readonly bloques: number; readonly hilos: number }
  | {
      readonly tipo: 'resumen';
      readonly emitidas: number;
      readonly ocupadas: number;
      readonly acabado: boolean;
    }
  | { readonly tipo: 'espera'; readonly porque: string };

type MotorSimt = Motor<ConfiguracionSimt, EstadoSimt, AccionSimt, SucesoSimt>;
type Paso = Transicion<EstadoSimt, SucesoSimt>;

export const HILOS_COMO_MUCHO = 256;
/** Instrucciones que da de una vez «hasta el final», por si el kernel del lector no acaba nunca. */
const TOPE = 3000;
const SMS = 2;
const MAYOR_DATO = 1000;

const plural = (cuantos: number, singular: string, varios: string): string =>
  `${cuantos} ${cuantos === 1 ? singular : varios}`;

const enumerar = (lista: readonly number[]): string =>
  lista.length === 1 ? String(lista[0]) : `${lista.slice(0, -1).join(', ')} y ${lista.at(-1) ?? ''}`;

const mayuscula = (texto: string): string => texto.charAt(0).toUpperCase() + texto.slice(1);

const PARES = 0x55555555;
const IMPARES = 0xaaaaaaaa;

/** «Los 32 carriles», «los carriles pares», «los carriles 0 a 15», «7 carriles». */
export function nombrarCarriles(mascara: number): string {
  const carriles = carrilesDe(mascara);
  const [primero = 0, ultimo = 0] = [carriles[0], carriles.at(-1)];
  if (carriles.length === CARRILES) return `los ${CARRILES} carriles`;
  if (carriles.length === 1) return `el carril ${primero}`;
  if (mascara === PARES) return 'los carriles pares';
  if (mascara === IMPARES) return 'los carriles impares';
  if (carriles.length > 2 && ultimo - primero === carriles.length - 1) {
    return `los carriles ${primero} a ${ultimo}`;
  }
  return carriles.length <= 4 ? `los carriles ${enumerar(carriles)}` : `${carriles.length} carriles`;
}

function datosDe(datos: Datos, cuantos: number): readonly number[] {
  const todos = Array.from({ length: cuantos }, (_, hilo) => hilo);
  switch (datos.tipo) {
    case 'ceros':
      return todos.map(() => 0);
    case 'uno-largo':
      return todos.map((hilo) => (hilo === 5 ? 12 : 2));
    case 'cadena':
      return todos.map((hilo) => (hilo * 7 + 5) % cuantos);
    case 'azar':
    case 'ordenados': {
      let azar = crearAzar(datos.semilla);
      const tirados = todos.map(() => {
        const tirada = tirarEntero(azar, 0, 15);
        azar = tirada.azar;
        return tirada.valor;
      });
      return datos.tipo === 'azar' ? tirados : tirados.toSorted((uno, otro) => uno - otro);
    }
  }
}

/** Por qué la mesa no puede con esta configuración, o `null` si puede. */
function rechazo({ bloques, hilosPorBloque, latencia }: ConfiguracionSimt, kernel: Kernel): string | null {
  const entero = (valor: number, minimo: number, maximo: number): boolean =>
    Number.isInteger(valor) && valor >= minimo && valor <= maximo;
  if (!entero(bloques, 1, 8)) return 'La rejilla de esta mesa tiene de 1 a 8 bloques.';
  if (!entero(hilosPorBloque, 1, 128)) return 'Cada bloque lleva de 1 a 128 hilos.';
  if (bloques * hilosPorBloque > HILOS_COMO_MUCHO) {
    return `Entre todos los bloques caben ${HILOS_COMO_MUCHO} hilos como mucho.`;
  }
  if (!entero(latencia, 0, 200)) return 'Un dato de la memoria tarda de 0 a 200 ciclos.';
  const vectores = kernel.parametros.filter(({ clase }) => clase === 'vector').length;
  return vectores > 3 ? 'La mesa tiene sitio para tres vectores como mucho.' : null;
}

function arrancar(
  configuracion: ConfiguracionSimt,
  kernel: Kernel,
  entrada: readonly number[],
  ciclosAnteriores: number,
): EstadoSimt {
  const { bloques, hilosPorBloque, planificacion, latencia } = configuracion;
  const vectores = kernel.parametros.filter(({ clase }) => clase === 'vector');
  const numeros = kernel.parametros.filter(({ clase }) => clase === 'numero');
  return {
    configuracion,
    kernel,
    entrada,
    ciclosAnteriores,
    ejecucion: preparar({
      kernel,
      planificacion,
      latencia,
      hilosPorBloque,
      bloques,
      sms: Math.min(SMS, bloques),
      global: vectores.map((_, cual) => (cual === 0 ? entrada : entrada.map(() => 0))),
      // Los parámetros `int` del kernel reciben el número de hilos, que es el tamaño de los vectores.
      parametros: numeros.map(() => bloques * hilosPorBloque),
    }),
  };
}

type Intento =
  { readonly ok: true; readonly estado: EstadoSimt } | { readonly ok: false; readonly porque: string };

function intentar(configuracion: ConfiguracionSimt, ciclosAnteriores: number): Intento {
  const analisis = analizar(configuracion.fuente);
  if (!analisis.ok) {
    return { ok: false, porque: `Línea ${analisis.error.linea}: ${analisis.error.mensaje}` };
  }
  const porque = rechazo(configuracion, analisis.kernel);
  if (porque !== null) return { ok: false, porque };
  const entrada = datosDe(configuracion.datos, configuracion.bloques * configuracion.hilosPorBloque);
  return { ok: true, estado: arrancar(configuracion, analisis.kernel, entrada, ciclosAnteriores) };
}

const esperar = (estado: EstadoSimt, porque: string): Paso => ({
  estado,
  sucesos: [{ tipo: 'espera', porque }],
});

const ciclosHasta = ({ ciclosAnteriores, ejecucion }: EstadoSimt): number =>
  ciclosAnteriores + cicloDe(ejecucion);

/** Cómo se lee una instrucción en el kernel del lector. */
function sitioDe({ configuracion, ejecucion }: EstadoSimt, instruccion: number): Sitio | null {
  const lugar = ejecucion.programa[instruccion]?.lugar;
  if (lugar === undefined) return null;
  const texto = configuracion.fuente.slice(lugar.desde, lugar.hasta).replaceAll(/\s+/gu, ' ');
  return { linea: lugar.linea, texto: texto.replace(/^,\s*|;$/gu, '') || 'for (;;)' };
}

const lineaDe = (estado: EstadoSimt, instruccion: number): number | null =>
  sitioDe(estado, instruccion)?.linea ?? null;

/** Los hilos que podrían avanzar si les dieran turno. Con la pila, los que esperan debajo del que gira. */
function atrapadosEn(ejecucion: Ejecucion): number {
  return ejecucion.warps.reduce((suma, { bloque, grupos }) => {
    if ((ejecucion.bloques[bloque]?.sm ?? null) === null) return suma;
    const libres = grupos.filter((grupo) => !grupo.enBarrera && !giraEnVano(ejecucion, grupo));
    return suma + libres.reduce((hilos, { mascara }) => hilos + contar(mascara), 0);
  }, 0);
}

function contarlo(estado: EstadoSimt, suceso: Ocurrido): SucesoSimt {
  const sitio = (instruccion: number): Sitio => sitioDe(estado, instruccion) ?? { linea: 0, texto: '' };
  switch (suceso.tipo) {
    case 'emitida':
      return { ...suceso, sitio: sitio(suceso.instruccion) };
    case 'separados':
      return {
        ...suceso,
        sitio: sitio(suceso.instruccion),
        reunion: suceso.cita === null ? null : lineaDe(estado, suceso.cita),
      };
    case 'juntos':
      return { ...suceso, linea: lineaDe(estado, suceso.instruccion) };
    case 'parada':
      return { ...suceso, atrapados: atrapadosEn(estado.ejecucion) };
    case 'cede':
    case 'en-barrera':
    case 'barrera-abierta':
    case 'hilos-acabados':
    case 'bloque-acabado':
      return suceso;
  }
}

const YA_ESTA = 'El kernel ya no sigue. Se puede ejecutar otra vez o cambiar un dato.';

function emitirWarp(estado: EstadoSimt, warp: number): Paso {
  if (haAcabado(estado.ejecucion)) return esperar(estado, YA_ESTA);
  const avance = emitir(estado.ejecucion, warp);
  if (avance === null) return esperar(estado, `El warp ${warp} no tiene nada que emitir ahora.`);
  const despues = { ...estado, ejecucion: avance.ejecucion };
  return { estado: despues, sucesos: avance.ocurrido.map((suceso) => contarlo(despues, suceso)) };
}

function terminar(estado: EstadoSimt): Paso {
  let { ejecucion } = estado;
  let ultimos: readonly Ocurrido[] = [];
  let emitidas = 0;
  for (let warp = warpQueToca(ejecucion); warp !== null && emitidas < TOPE; warp = warpQueToca(ejecucion)) {
    const avance = emitir(ejecucion, warp);
    if (avance === null) break;
    ({ ejecucion, ocurrido: ultimos } = avance);
    emitidas += 1;
  }
  if (emitidas === 0) return esperar(estado, YA_ESTA);
  const despues = { ...estado, ejecucion };
  const paradas = ultimos.filter(({ tipo }) => tipo === 'parada').map((suceso) => contarlo(despues, suceso));
  return {
    estado: despues,
    sucesos: [
      ...paradas,
      {
        tipo: 'resumen',
        emitidas: emitidasDe(ejecucion),
        ocupadas: ocupadasDe(ejecucion),
        acabado: haAcabado(ejecucion),
      },
    ],
  };
}

const empezar = (estado: EstadoSimt): Paso => ({
  estado,
  sucesos: [
    {
      tipo: 'empieza',
      nombre: estado.kernel.nombre,
      bloques: estado.configuracion.bloques,
      hilos: estado.configuracion.hilosPorBloque,
    },
  ],
});

function ponerDato(estado: EstadoSimt, hilo: number, valor: number): Paso {
  const { configuracion, kernel, entrada } = estado;
  if (entrada[hilo] === undefined || kernel.parametros.every(({ clase }) => clase !== 'vector')) {
    return esperar(estado, 'Ese dato no existe en el primer vector del kernel.');
  }
  if (!Number.isInteger(valor) || Math.abs(valor) > MAYOR_DATO) {
    return esperar(estado, `Los datos van de −${MAYOR_DATO} a ${MAYOR_DATO}.`);
  }
  const nueva = entrada.map((antes, cual) => (cual === hilo ? valor : antes));
  return empezar(arrancar(configuracion, kernel, nueva, ciclosHasta(estado)));
}

function reducir(estado: EstadoSimt, accion: AccionSimt): Paso {
  switch (accion.tipo) {
    case 'emitir':
      return emitirWarp(estado, accion.warp);
    case 'terminar':
      return terminar(estado);
    case 'ejecutar': {
      const intento = intentar(accion.configuracion, ciclosHasta(estado));
      return intento.ok ? empezar(intento.estado) : esperar(estado, intento.porque);
    }
    case 'poner-dato':
      return ponerDato(estado, accion.hilo, accion.valor);
  }
}

function describir(accion: AccionSimt, estado: EstadoSimt): string {
  switch (accion.tipo) {
    case 'emitir': {
      const { ejecucion } = estado;
      const warp = ejecucion.warps[accion.warp];
      const grupo = warp?.grupos[grupoQueToca(ejecucion, warp) ?? -1];
      const sitio = grupo === undefined ? null : sitioDe(estado, grupo.instruccion);
      return sitio === null || emitir(ejecucion, accion.warp) === null
        ? `El warp ${accion.warp} no puede emitir`
        : `El warp ${accion.warp} emite \`${sitio.texto}\``;
    }
    case 'terminar':
      return 'El kernel sigue hasta el final';
    case 'ejecutar': {
      const intento = intentar(accion.configuracion, 0);
      if (!intento.ok) return 'Un kernel que la mesa no puede ejecutar';
      const { bloques, hilosPorBloque } = accion.configuracion;
      return `Empieza \`${intento.estado.kernel.nombre}\` con ${plural(bloques, 'bloque', 'bloques')} de ${plural(hilosPorBloque, 'hilo', 'hilos')}`;
    }
    case 'poner-dato':
      return `El hilo ${accion.hilo} recibe un ${accion.valor} y el kernel vuelve a empezar`;
  }
}

/** «La línea 7» o «el final del kernel». */
const nombrarLinea = (linea: number | null): string =>
  linea === null ? 'el final del kernel' : `la línea ${linea}`;

const enLinea = (linea: number | null): string =>
  linea === null ? 'al final del kernel' : `en la línea ${linea}`;

function narrarEmitida(suceso: Extract<SucesoSimt, { tipo: 'emitida' }>): Narracion {
  const { warp, sm, sitio, mascara, vacios, espera } = suceso;
  const vacias = CARRILES - contar(mascara);
  const antes =
    vacios === 0 ? '' : `El SM ${sm} pasa ${plural(vacios, 'ciclo', 'ciclos')} sin nada que emitir. `;
  const sobran =
    vacias === 0 ? '' : ` ${vacias === 1 ? 'Una ranura va vacía' : `${vacias} ranuras van vacías`}.`;
  const dato = espera === null ? '' : ` El dato llega de la memoria en el ciclo ${espera}.`;
  return {
    texto: `${antes}El warp ${warp} emite \`${sitio.texto}\` para ${nombrarCarriles(mascara)}.${sobran}${dato}`,
    piezas: ['contadores', `warp-${warp}`, `linea-${sitio.linea}`, `sm-${sm}`],
  };
}

function narrarParada({ parada, atrapados }: Extract<SucesoSimt, { tipo: 'parada' }>): string {
  if (parada.tipo === 'averia') {
    return `El carril ${parada.carril} del warp ${parada.warp} ${parada.que}, y el kernel se para.`;
  }
  return atrapados === 0
    ? 'El kernel no acabará nunca: los hilos que quedan esperan en una barrera o dan vueltas a un bucle sin que cambie nada.'
    : `El kernel no acabará nunca. El warp da vueltas esperando algo que tienen que hacer otros hilos suyos, y la pila no les da turno hasta que salga del bucle: ${plural(atrapados, 'hilo se queda', 'hilos se quedan')} sin ejecutar nada más.`;
}

function narrar(suceso: SucesoSimt): Narracion {
  switch (suceso.tipo) {
    case 'emitida':
      return narrarEmitida(suceso);
    case 'separados': {
      const { warp, si, no, sitio, reunion, cita } = suceso;
      const juntarse = cita === null ? 'No volverán a ir juntos' : `Volverán a ir juntos ${enLinea(reunion)}`;
      return {
        texto: `El warp ${warp} se separa. Cumplen \`${sitio.texto}\` ${nombrarCarriles(si)}; no la ${contar(no) === 1 ? 'cumple' : 'cumplen'} ${nombrarCarriles(no)}. ${juntarse}.`,
        piezas: [`warp-${warp}`],
      };
    }
    case 'juntos':
      return {
        texto: `${mayuscula(nombrarCarriles(suceso.mascara))} del warp ${suceso.warp} ${contar(suceso.mascara) === 1 ? 'sigue' : 'siguen juntos'} desde ${nombrarLinea(suceso.linea)}.`,
        piezas: [`warp-${suceso.warp}`],
      };
    case 'cede':
      return {
        texto: `En el warp ${suceso.warp}, ${nombrarCarriles(suceso.mascara)} ${contar(suceso.mascara) === 1 ? 'vuelve' : 'vuelven'} al principio del bucle y ${contar(suceso.mascara) === 1 ? 'deja' : 'dejan'} pasar a los demás.`,
        piezas: [`warp-${suceso.warp}`],
      };
    case 'en-barrera':
      return {
        texto: `${mayuscula(nombrarCarriles(suceso.mascara))} del warp ${suceso.warp} ${contar(suceso.mascara) === 1 ? 'llega' : 'llegan'} a \`__syncthreads()\`.`,
        piezas: [`warp-${suceso.warp}`],
      };
    case 'barrera-abierta':
      return { texto: `Han llegado todos los hilos del bloque ${suceso.bloque}, y la barrera se abre.` };
    case 'hilos-acabados':
      return {
        texto: `${contar(suceso.mascara) === 1 ? 'Acaba' : 'Acaban'} el kernel ${nombrarCarriles(suceso.mascara)} del warp ${suceso.warp}.`,
        piezas: [`warp-${suceso.warp}`],
      };
    case 'bloque-acabado':
      return {
        texto:
          suceso.entra === null
            ? `El bloque ${suceso.bloque} ha acabado.`
            : `El bloque ${suceso.bloque} ha acabado y deja su sitio en el SM al bloque ${suceso.entra}.`,
        piezas: [`bloque-${suceso.bloque}`],
      };
    case 'parada':
      return { texto: narrarParada(suceso) };
    case 'empieza': {
      const { nombre, bloques, hilos } = suceso;
      const warps = Math.ceil(hilos / CARRILES) * bloques;
      return {
        texto: `Empieza \`${nombre}\`: ${plural(bloques, 'bloque', 'bloques')} de ${plural(hilos, 'hilo', 'hilos')}, que ${bloques * hilos === 1 ? 'va' : 'van'} en ${plural(warps, 'warp', 'warps')}.`,
      };
    }
    case 'resumen': {
      const { emitidas, ocupadas, acabado } = suceso;
      const cuentas = `${plural(emitidas, 'instrucción emitida', 'instrucciones emitidas')}, con ${ocupadas} de ${emitidas * CARRILES} ranuras ocupadas`;
      return {
        texto: acabado
          ? `La ejecución termina: ${cuentas}.`
          : `El kernel sigue sin acabar después de ${TOPE} instrucciones más. Lleva ${cuentas}.`,
        piezas: ['contadores'],
      };
    }
    case 'espera':
      return { texto: suceso.porque };
  }
}

const porCien = (parte: number, total: number): string =>
  `${((100 * parte) / total).toFixed(1).replace('.', ',')} %`;

const cifra = (nombre: string, valor: string): Cifra => ({ nombre, valor, categoria: 'implementacion' });

/** Las líneas del kernel que tienen alguna instrucción, de arriba abajo. */
const lineasDe = ({ ejecucion }: EstadoSimt): readonly number[] =>
  [...new Set(ejecucion.programa.map(({ lugar }) => lugar.linea))].sort((una, otra) => una - otra);

const vectoresDe = ({ kernel }: EstadoSimt): readonly string[] =>
  kernel.parametros.filter(({ clase }) => clase === 'vector').map(({ nombre }) => nombre);

const warpsDe = ({ ejecucion }: EstadoSimt, bloque: number): readonly number[] =>
  ejecucion.warps.flatMap((warp, numero) => (warp.bloque === bloque ? [numero] : []));

function examinarContadores({ ejecucion }: EstadoSimt): PiezaViva {
  const [emitidas, ocupadas] = [emitidasDe(ejecucion), ocupadasDe(ejecucion)];
  const vacios = ejecucion.sms.reduce((suma, sm) => suma + sm.vacios, 0);
  return {
    id: 'contadores',
    padre: null,
    nombre: 'Contadores',
    valor: plural(emitidas, 'instrucción emitida', 'instrucciones emitidas'),
    explicacion:
      'Cada instrucción que emite un warp ocupa 32 ranuras, una por carril. Las de los carriles que no la ejecutan se pierden.',
    cifras: [
      cifra('Ranuras ocupadas', `${ocupadas} de ${emitidas * CARRILES}`),
      cifra('Ranuras perdidas', String(emitidas * CARRILES - ocupadas)),
      ...(emitidas === 0 ? [] : [cifra('Aprovechado', porCien(ocupadas, emitidas * CARRILES))]),
      cifra('Ciclos', String(cicloDe(ejecucion))),
      cifra('Ciclos sin emitir', String(vacios)),
    ],
    partes: [],
    relaciones: [],
  };
}

function examinarLinea(estado: EstadoSimt, linea: number): PiezaViva | null {
  const { ejecucion, configuracion } = estado;
  if (!lineasDe(estado).includes(linea)) return null;
  const cuentas = ejecucion.cuentas.filter((_, cual) => ejecucion.programa[cual]?.lugar.linea === linea);
  const emitidas = cuentas.reduce((suma, cuenta) => suma + cuenta.emitidas, 0);
  const ocupadas = cuentas.reduce((suma, cuenta) => suma + cuenta.ocupadas, 0);
  return {
    id: `linea-${linea}`,
    padre: 'kernel',
    nombre: `Línea ${linea}`,
    valor: emitidas === 0 ? 'Sin emitir' : `Emitida ${plural(emitidas, 'vez', 'veces')}`,
    explicacion: `Dice \`${(configuracion.fuente.split('\n')[linea - 1] ?? '').trim()}\`.`,
    cifras: emitidas === 0 ? [] : [cifra('Ranuras ocupadas', `${ocupadas} de ${emitidas * CARRILES}`)],
    partes: [],
    relaciones: [],
  };
}

function examinarSm({ ejecucion }: EstadoSimt, cual: number): PiezaViva | null {
  const sm = ejecucion.sms[cual];
  if (sm === undefined) return null;
  const suyos = ejecucion.bloques.flatMap((bloque, numero) => (bloque.sm === cual ? [numero] : []));
  return {
    id: `sm-${cual}`,
    padre: null,
    nombre: `SM ${cual}`,
    valor: `Ciclo ${sm.ciclo}`,
    explicacion:
      'Ejecuta los bloques que le han tocado. En cada ciclo elige un warp que esté listo y emite una instrucción suya; si ninguno lo está, el ciclo se pierde.',
    cifras: [cifra('Ciclos sin emitir', String(sm.vacios))],
    partes: [],
    relaciones: suyos.map((bloque) => ({
      tipo: 'controla',
      hacia: `bloque-${bloque}`,
      explicacion: 'Lo ejecuta de principio a fin.',
    })),
  };
}

function examinarBloque(estado: EstadoSimt, cual: number): PiezaViva | null {
  const bloque = estado.ejecucion.bloques[cual];
  if (bloque === undefined) return null;
  const warps = warpsDe(estado, cual).map((numero) => estado.ejecucion.warps[numero]);
  const quedan = warps.reduce(
    (suma, warp) => suma + (warp === undefined ? 0 : contar(quitar(warp.hilos, warp.acabados))),
    0,
  );
  let valor = `En el SM ${bloque.sm ?? 0}, con ${plural(quedan, 'hilo', 'hilos')} por acabar`;
  if (quedan === 0) valor = 'Ha acabado';
  else if (bloque.sm === null) valor = 'Espera sitio en un SM';
  return {
    id: `bloque-${cual}`,
    padre: 'rejilla',
    nombre: `Bloque ${cual}`,
    valor,
    explicacion:
      'Un grupo de hilos que va entero al mismo SM. Solo entre ellos pueden usar la memoria compartida y esperarse con `__syncthreads()`.',
    partes: [
      ...warpsDe(estado, cual).map((warp): IdPieza => `warp-${warp}`),
      ...bloque.compartida.map((_, vector): IdPieza => `bloque-${cual}/compartida-${vector}`),
    ],
    relaciones: [],
  };
}

function examinarCompartida(
  { ejecucion, kernel }: EstadoSimt,
  bloque: number,
  cual: number,
): PiezaViva | null {
  const elementos = ejecucion.bloques[bloque]?.compartida[cual];
  const declarado = kernel.compartidos[cual];
  if (elementos === undefined || declarado === undefined) return null;
  return {
    id: `bloque-${bloque}/compartida-${cual}`,
    padre: `bloque-${bloque}`,
    nombre: `Vector compartido \`${declarado.nombre}\` del bloque ${bloque}`,
    valor: elementos.join(' '),
    explicacion:
      'Cada bloque tiene el suyo y los demás bloques no lo ven. La mesa lo empieza a cero; en una GPU empieza con lo que hubiera.',
    partes: [],
    relaciones: [],
  };
}

const mascaraEnHexadecimal = (mascara: number): string => `0x${mascara.toString(16).padStart(8, '0')}`;

function valorDelWarp(estado: EstadoSimt, warp: Warp): string {
  const { ejecucion } = estado;
  if (quitar(warp.hilos, warp.acabados) === NINGUNO) return 'Ha acabado';
  const sm = ejecucion.bloques[warp.bloque]?.sm ?? null;
  if (sm === null) return 'Espera a que su bloque tenga sitio';
  const grupo = warp.grupos[grupoQueToca(ejecucion, warp) ?? -1];
  if (grupo === undefined) return 'Espera en la barrera';
  const ahora = `${nombrarLinea(lineaDe(estado, grupo.instruccion))} para ${plural(contar(grupo.mascara), 'carril', 'carriles')}`;
  return warp.listoEn > (ejecucion.sms[sm]?.ciclo ?? 0)
    ? `Espera a la memoria hasta el ciclo ${warp.listoEn}, y luego ${ahora}`
    : `Va a emitir ${ahora}`;
}

function examinarWarp(estado: EstadoSimt, numero: number): PiezaViva | null {
  const { ejecucion } = estado;
  const warp = ejecucion.warps[numero];
  if (warp === undefined) return null;
  const grupo = warp.grupos[grupoQueToca(ejecucion, warp) ?? -1];
  return {
    id: `warp-${numero}`,
    padre: `bloque-${warp.bloque}`,
    nombre: `Warp ${numero}`,
    valor: valorDelWarp(estado, warp),
    explicacion:
      'Lleva 32 carriles y emite una instrucción cada vez. La máscara dice qué carriles la ejecutan, y es el mismo número que devuelve `__activemask()`.',
    cifras: [
      ...(grupo === undefined ? [] : [cifra('Máscara', mascaraEnHexadecimal(grupo.mascara))]),
      cifra('Instrucciones emitidas', String(warp.emitidas)),
      cifra('Ranuras ocupadas', `${warp.ocupadas} de ${warp.emitidas * CARRILES}`),
      cifra('Grupos de carriles', String(warp.grupos.length)),
    ],
    partes: Array.from({ length: CARRILES }, (_, carril): IdPieza => `warp-${numero}/carril-${carril}`),
    relaciones: [],
  };
}

/** Dónde está un carril y, si espera a otros, el primero que le falta. */
function situacionDe(
  estado: EstadoSimt,
  warp: Warp,
  carril: number,
): { readonly valor: string; readonly falta?: number } {
  if (!esta(warp.hilos, carril)) return { valor: 'Sin hilo' };
  if (esta(warp.acabados, carril)) return { valor: 'Ha acabado' };
  const cita = warp.citas.find(({ esperan }) => esta(esperan, carril));
  if (cita !== undefined) {
    const [falta] = carrilesDe(cita.faltan);
    const valor = `Espera a los demás ${enLinea(lineaDe(estado, cita.instruccion))}`;
    return falta === undefined ? { valor } : { valor, falta };
  }
  const cual = warp.grupos.findIndex(({ mascara }) => esta(mascara, carril));
  const grupo = warp.grupos[cual];
  const donde = enLinea(lineaDe(estado, grupo?.instruccion ?? -1));
  if (grupo?.enBarrera === true) return { valor: `Espera en la barrera, ${donde}` };
  return {
    valor: cual === grupoQueToca(estado.ejecucion, warp) ? mayuscula(donde) : `Espera turno ${donde}`,
  };
}

function examinarCarril(estado: EstadoSimt, numero: number, carril: number): PiezaViva | null {
  const warp = estado.ejecucion.warps[numero];
  if (warp === undefined || carril >= CARRILES) return null;
  const { hilosPorBloque } = estado.configuracion;
  const dentro = numero % Math.ceil(hilosPorBloque / CARRILES);
  const { valor, falta } = situacionDe(estado, warp, carril);
  const variables = (warp.variables[carril] ?? []).flatMap((suya, sitio) =>
    suya === null ? [] : [cifra(estado.kernel.variables[sitio] ?? '', String(suya))],
  );
  return {
    id: `warp-${numero}/carril-${carril}`,
    padre: `warp-${numero}`,
    nombre: `Carril ${carril} del warp ${numero}`,
    valor,
    explicacion: esta(warp.hilos, carril)
      ? `Lleva el hilo ${dentro * CARRILES + carril} del bloque ${warp.bloque}. Tiene sus propias variables, pero solo avanza cuando el warp emite la instrucción en la que está.`
      : `El bloque tiene ${plural(hilosPorBloque, 'hilo', 'hilos')} y no llena su último warp. Este carril va vacío en todas las instrucciones.`,
    cifras: variables,
    partes: [],
    relaciones:
      falta === undefined
        ? []
        : [
            {
              tipo: 'espera',
              hacia: `warp-${numero}/carril-${falta}`,
              explicacion: 'Es el primero de los que faltan por llegar.',
            },
          ],
  };
}

function examinarVector(estado: EstadoSimt, cual: number): PiezaViva | null {
  const elementos = estado.ejecucion.global[cual];
  const nombre = vectoresDe(estado)[cual];
  if (elementos === undefined || nombre === undefined) return null;
  return {
    id: `vector-${cual}`,
    padre: 'memoria-global',
    nombre: `Vector \`${nombre}\``,
    valor: plural(elementos.length, 'elemento', 'elementos'),
    explicacion: 'Un parámetro del kernel que apunta a la memoria global. Lo ven todos los bloques.',
    partes: elementos.map((_, posicion) => `vector-${cual}/elemento-${posicion}`),
    relaciones: [],
  };
}

function examinarElemento(estado: EstadoSimt, cual: number, posicion: number): PiezaViva | null {
  const valor = estado.ejecucion.global[cual]?.[posicion];
  const nombre = vectoresDe(estado)[cual];
  if (valor === undefined || nombre === undefined) return null;
  return {
    id: `vector-${cual}/elemento-${posicion}`,
    padre: `vector-${cual}`,
    nombre: `\`${nombre}[${posicion}]\``,
    valor: String(valor),
    explicacion: cual === 0 ? 'Un dato de entrada, salvo que el kernel lo haya cambiado.' : 'Empieza en 0.',
    partes: [],
    relaciones: [],
  };
}

const PARTE = /^([a-z]+)-(0|[1-9]\d*)(?:\/([a-z]+)-(0|[1-9]\d*))?$/u;

function examinarParte(estado: EstadoSimt, id: IdPieza): PiezaViva | null {
  const [, familia = '', numero = '', parte, cual = ''] = PARTE.exec(id) ?? [];
  const [primero, segundo] = [Number(numero), Number(cual)];
  switch (parte === undefined ? familia : `${familia}/${parte}`) {
    case 'linea':
      return examinarLinea(estado, primero);
    case 'sm':
      return examinarSm(estado, primero);
    case 'bloque':
      return examinarBloque(estado, primero);
    case 'bloque/compartida':
      return examinarCompartida(estado, primero, segundo);
    case 'warp':
      return examinarWarp(estado, primero);
    case 'warp/carril':
      return examinarCarril(estado, primero, segundo);
    case 'vector':
      return examinarVector(estado, primero);
    case 'vector/elemento':
      return examinarElemento(estado, primero, segundo);
    default:
      return null;
  }
}

function examinar(estado: EstadoSimt, id: IdPieza): PiezaViva | null {
  const { ejecucion, kernel, configuracion } = estado;
  switch (id) {
    case 'contadores':
      return examinarContadores(estado);
    case 'kernel':
      return {
        id,
        padre: null,
        nombre: `Kernel \`${kernel.nombre}\``,
        valor:
          configuracion.planificacion === 'pila'
            ? 'Con una pila por warp, como hasta Pascal'
            : 'Con un contador de programa por hilo, como desde Volta',
        explicacion:
          'El mismo programa para todos los hilos. Cada uno sabe quién es por `threadIdx` y `blockIdx`.',
        partes: lineasDe(estado).map((linea): IdPieza => `linea-${linea}`),
        relaciones: [],
      };
    case 'rejilla':
      return {
        id,
        padre: null,
        nombre: 'Rejilla',
        valor: `${plural(configuracion.bloques, 'bloque', 'bloques')} de ${plural(configuracion.hilosPorBloque, 'hilo', 'hilos')}`,
        explicacion: 'Todo lo que se ha lanzado con una llamada al kernel.',
        partes: ejecucion.bloques.map((_, bloque): IdPieza => `bloque-${bloque}`),
        relaciones: [],
      };
    case 'memoria-global':
      return {
        id,
        padre: null,
        nombre: 'Memoria global',
        valor: plural(ejecucion.global.length, 'vector', 'vectores'),
        explicacion:
          configuracion.latencia === 0
            ? 'En esta escena los datos llegan al momento, para mirar solo las instrucciones.'
            : `Un dato tarda en llegar ${plural(configuracion.latencia, 'ciclo', 'ciclos')}, y mientras tanto el SM puede emitir para otros warps.`,
        partes: ejecucion.global.map((_, vector): IdPieza => `vector-${vector}`),
        relaciones: [],
      };
    default:
      return examinarParte(estado, id);
  }
}

/** Todos los sitios en los que puede estar un carril de un warp. */
const sitiosDe = ({ grupos, citas, acabados }: Warp): readonly number[] => [
  acabados,
  ...grupos.map(({ mascara }) => mascara),
  ...citas.map(({ esperan }) => esperan),
];

/** El kernel de una escena siempre se entiende: lo comprueban las pruebas de la mesa. */
function iniciar(configuracion: ConfiguracionSimt): EstadoSimt {
  const intento = intentar(configuracion, 0);
  if (!intento.ok) throw new Error(intento.porque);
  return intento.estado;
}

export const motorSimt: MotorSimt = {
  id: 'lab12/simt',
  iniciar,
  reducir,
  siguiente: ({ ejecucion }) => {
    const warp = warpQueToca(ejecucion);
    return warp === null ? null : { tipo: 'emitir', warp };
  },
  describir,
  reloj: {
    momento: ciclosHasta,
    describir: (ciclo) => `ciclo ${ciclo}`,
  },
  narrar,
  piezas: ({ ejecucion }) => [
    'kernel',
    'rejilla',
    ...ejecucion.sms.map((_, sm): IdPieza => `sm-${sm}`),
    'memoria-global',
    'contadores',
  ],
  examinar,
  invariantes: [
    {
      nombre: 'cada hilo está en un solo sitio del kernel',
      seCumple: ({ ejecucion }) =>
        ejecucion.warps.every((warp) => {
          const sitios = sitiosDe(warp);
          return (
            sitios.reduce(juntar, NINGUNO) === warp.hilos &&
            sitios.reduce((suma, mascara) => suma + contar(mascara), 0) === contar(warp.hilos)
          );
        }),
    },
    {
      nombre: 'una cita solo espera a hilos que siguen vivos',
      seCumple: ({ ejecucion }) =>
        ejecucion.warps.every(({ citas, hilos, acabados }) =>
          citas.every(({ faltan }) => quitar(faltan, quitar(hilos, acabados)) === NINGUNO),
        ),
    },
    {
      nombre: 'lo que cuentan los warps es lo que cuentan las líneas del kernel',
      seCumple: ({ ejecucion }) =>
        ejecucion.cuentas.reduce((suma, { ocupadas }) => suma + ocupadas, 0) === ocupadasDe(ejecucion) &&
        ejecucion.cuentas.reduce((suma, { emitidas }) => suma + emitidas, 0) === emitidasDe(ejecucion),
    },
    {
      nombre: 'ningún hilo que puede avanzar se queda sin turno para siempre',
      seCumple: ({ ejecucion }) => ejecucion.parada?.tipo !== 'bloqueo' || atrapadosEn(ejecucion) === 0,
      // Con la pila no se cumple, y por eso Volta la cambió.
      exigible: ({ configuracion }) => configuracion.planificacion === 'por-hilo',
    },
  ],
};

/** La configuración corriente para un kernel de la mesa. */
export const conKernel = (id: IdKernel, resto: Partial<ConfiguracionSimt> = {}): ConfiguracionSimt => ({
  fuente: KERNELS[id],
  datos: { tipo: 'azar', semilla: 12 },
  bloques: 1,
  hilosPorBloque: 32,
  planificacion: 'por-hilo',
  latencia: 0,
  ...resto,
});
