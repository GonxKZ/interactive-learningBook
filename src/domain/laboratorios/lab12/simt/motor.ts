/**
 * Motor de la mesa SIMT: un kernel de CUDA, la rejilla que lo ejecuta y la máscara de carriles activos
 * en cada instrucción. Cada paso es una instrucción que lanza un warp.
 */
import { crearAzar, tirarEntero } from '#dominio/azar/azar.ts';
import type { Azar } from '#dominio/azar/azar.ts';
import type { Cifra } from '#dominio/anatomia/anatomia.ts';
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { Motor, Narracion, PiezaViva, Transicion } from '#dominio/laboratorios/nucleo/motor.ts';
import { numeroEscrito } from '#dominio/texto/numeros.ts';
import { CARRILES } from '../comun/bancos.ts';
import { conUnDecimal, enumerar, mayuscula, nombrarCarriles, plural } from '../comun/texto.ts';
import { analizar } from './lenguaje/analizar.ts';
import type { ErrorDeKernel, Kernel } from './lenguaje/arbol.ts';
import {
  cicloDe,
  lanzadasDe,
  lanzar,
  esperaALaMemoria,
  giraEnVano,
  grupoQueToca,
  haAcabado,
  ocupadasDe,
  preparar,
  warpQueToca,
} from './maquina.ts';
import type { Ejecucion, Ocurrido, Parada, Planificacion, Warp } from './maquina.ts';
import { NINGUNO, carrilesDe, contar, esta, juntar, quitar } from './mascara.ts';

/** Con qué se llena el primer vector del kernel. Los demás empiezan a cero. */
export const DATOS = ['azar', 'ordenados', 'uno-largo', 'cadena', 'ceros'] as const;
export type Datos = (typeof DATOS)[number];

/** Lo que el lector puede cambiar de una ejecución. */
export interface Encargo {
  readonly fuente: string;
  readonly hilosPorBloque: number;
  readonly bloques: number;
  /** Cuántos SM se reparten los bloques. */
  readonly sms: number;
  readonly planificacion: Planificacion;
  readonly latencia: number;
  readonly datos: Datos;
}

export interface ConfiguracionDeSimt extends Encargo {
  readonly semilla: number;
}

export interface EstadoDeSimt {
  readonly encargo: Encargo;
  readonly kernel: Kernel;
  readonly ejecucion: Ejecucion;
  /** Ciclos de las ejecuciones anteriores: el reloj no vuelve atrás al empezar otra. */
  readonly ciclosAnteriores: number;
  readonly azar: Azar;
}

export type AccionDeSimt =
  | { readonly tipo: 'lanzar'; readonly warp: number }
  | { readonly tipo: 'terminar' }
  | { readonly tipo: 'repetir' }
  | { readonly tipo: 'ejecutar'; readonly encargo: Encargo };

/** Una instrucción tal como está escrita en el kernel. */
interface EnElTexto {
  readonly linea: number;
  readonly codigo: string;
}

export type SucesoDeSimt =
  | ({
      readonly tipo: 'lanzada';
      readonly warp: number;
      readonly sm: number;
      readonly instruccion: number;
      readonly mascara: number;
      readonly hilos: number;
      readonly vacios: number;
      readonly espera: number;
    } & EnElTexto)
  | {
      readonly tipo: 'separados';
      readonly warp: number;
      readonly si: number;
      readonly no: number;
      readonly cita: string;
    }
  | {
      readonly tipo: 'juntos';
      readonly warp: number;
      readonly linea: number;
      readonly mascara: number;
      readonly hilos: number;
    }
  | { readonly tipo: 'cede'; readonly warp: number; readonly mascara: number }
  | { readonly tipo: 'en-barrera'; readonly warp: number; readonly mascara: number }
  | { readonly tipo: 'barrera-abierta'; readonly bloque: number }
  | { readonly tipo: 'hilos-acabados'; readonly warp: number; readonly mascara: number }
  | { readonly tipo: 'bloque-acabado'; readonly bloque: number; readonly entra: number | null }
  | {
      readonly tipo: 'bloqueo';
      readonly warp: number;
      readonly lineas: readonly number[];
      readonly pila: boolean;
    }
  | { readonly tipo: 'averia'; readonly hilo: number; readonly bloque: number; readonly que: string }
  | {
      readonly tipo: 'barrera-a-medias';
      readonly warp: number;
      readonly linea: number;
      readonly llegan: number;
      readonly vivos: number;
    }
  | { readonly tipo: 'barreras-distintas'; readonly bloque: number; readonly lineas: readonly number[] }
  | { readonly tipo: 'de-un-tiron'; readonly instrucciones: number }
  | { readonly tipo: 'demasiado-largo' }
  | {
      readonly tipo: 'acabado';
      readonly lanzadas: number;
      readonly ocupadas: number;
      readonly ciclos: number;
    }
  | {
      readonly tipo: 'preparado';
      readonly kernel: string;
      readonly bloques: number;
      readonly hilos: number;
      /** Instrucciones que había lanzado el anterior, y si le quedaba trabajo. */
      readonly antes: number;
      readonly aMedias: boolean;
    }
  | { readonly tipo: 'mal-escrito'; readonly error: ErrorDeKernel }
  | { readonly tipo: 'rechazado'; readonly motivo: string };

export type MotorDeSimt = Motor<ConfiguracionDeSimt, EstadoDeSimt, AccionDeSimt, SucesoDeSimt>;

type Paso = Transicion<EstadoDeSimt, SucesoDeSimt>;

/** Con más hilos, la mesa pasaría de las 800 piezas que se pueden dibujar y recorrer con soltura. */
export const HILOS_COMO_MUCHO = 128;
const HILOS_POR_BLOQUE = 64;
const BLOQUES = 4;
const LATENCIA = 100;
const SMS_COMO_MUCHO = 2;
/** Instrucciones que ejecuta «hasta el final» antes de darse por vencida. */
const TIRON = 5000;

const ENTEROS_AL_AZAR = 15;

function rellenar(datos: Datos, cuantos: number, azar: Azar): { valores: readonly number[]; azar: Azar } {
  const valores: number[] = [];
  let actual = azar;
  for (let posicion = 0; posicion < cuantos; posicion += 1) {
    if (datos === 'ceros') valores.push(0);
    else if (datos === 'uno-largo') valores.push(posicion === 5 ? 12 : 2);
    else if (datos === 'cadena') valores.push((posicion * 7 + 5) % cuantos);
    else {
      const tirada = tirarEntero(actual, 0, ENTEROS_AL_AZAR);
      valores.push(tirada.valor);
      actual = tirada.azar;
    }
  }
  if (datos === 'ordenados') valores.sort((uno, otro) => uno - otro);
  return { valores, azar: actual };
}

/** Por qué no se puede ejecutar un encargo, o `null` si se puede. */
function rechazo({ hilosPorBloque, bloques, sms, latencia }: Encargo): string | null {
  const entre = (valor: number, minimo: number, maximo: number): boolean =>
    Number.isInteger(valor) && valor >= minimo && valor <= maximo;
  if (!entre(hilosPorBloque, 1, HILOS_POR_BLOQUE)) return `Un bloque lleva de 1 a ${HILOS_POR_BLOQUE} hilos.`;
  if (!entre(bloques, 1, BLOQUES)) return `La rejilla tiene de 1 a ${BLOQUES} bloques.`;
  if (hilosPorBloque * bloques > HILOS_COMO_MUCHO) {
    return `Aquí caben ${HILOS_COMO_MUCHO} hilos en total, y ${bloques} bloques de ${hilosPorBloque} son ${bloques * hilosPorBloque}.`;
  }
  if (!entre(sms, 1, SMS_COMO_MUCHO)) return `La mesa tiene 1 o ${SMS_COMO_MUCHO} SM.`;
  if (!entre(latencia, 0, LATENCIA)) return `Un dato de la memoria global tarda de 0 a ${LATENCIA} ciclos.`;
  return null;
}

function empezar(encargo: Encargo, kernel: Kernel, azar: Azar, ciclosAnteriores: number): EstadoDeSimt {
  const { hilosPorBloque, bloques, sms, planificacion, latencia, datos } = encargo;
  const elementos = Math.max(CARRILES, hilosPorBloque * bloques);
  const { valores, azar: despues } = rellenar(datos, elementos, azar);
  const vectores = kernel.parametros.filter(({ clase }) => clase === 'vector');
  const numeros = kernel.parametros.filter(({ clase }) => clase === 'numero');
  return {
    encargo,
    kernel,
    ciclosAnteriores,
    azar: despues,
    ejecucion: preparar({
      kernel,
      planificacion,
      latencia,
      hilosPorBloque,
      bloques,
      sms,
      global: vectores.map((_, cual) => (cual === 0 ? valores : valores.map(() => 0))),
      // Un `int` suelto es siempre el número de elementos.
      parametros: numeros.map(() => elementos),
    }),
  };
}

const textoDe = ({ encargo, ejecucion }: EstadoDeSimt, numero: number): EnElTexto | null => {
  const lugar = ejecucion.programa[numero]?.lugar;
  if (lugar === undefined) return null;
  const codigo = encargo.fuente
    .slice(lugar.desde, lugar.hasta)
    .replaceAll(/\/\/[^\n]*|\/\*[\s\S]*?\*\//gu, ' ')
    .replaceAll(/\s+/gu, ' ');
  // El segundo nombre de `int a = 1, b = 2` empieza en la coma, y un `for (;;)` no tiene condición.
  return { linea: lugar.linea, codigo: codigo.replace(/^,\s*/u, '').replace(/^;$/u, 'for (;;)') };
};

const LA_MISMA_BARRERA =
  'CUDA pide que a cada barrera lleguen todos los hilos del bloque que no han acabado, y si no, no dice qué pasa.';

const lineaDe = (estado: EstadoDeSimt, numero: number): number | null =>
  textoDe(estado, numero)?.linea ?? null;

function dondeSeJuntan(estado: EstadoDeSimt, cita: number | null): string {
  if (cita === null) return 'No se volverán a juntar.';
  const linea = lineaDe(estado, cita);
  return linea === null ? 'Se juntarán al final del kernel.' : `Se juntarán en la línea ${linea}.`;
}

/** Las líneas de unas instrucciones, por orden y sin repetir. */
const lineasDe = (estado: EstadoDeSimt, instrucciones: readonly number[]): readonly number[] =>
  [...new Set(instrucciones.map((numero) => lineaDe(estado, numero) ?? 0))].sort((una, otra) => una - otra);

function contarParada(estado: EstadoDeSimt, parada: Parada): SucesoDeSimt {
  if (parada.tipo === 'barreras-distintas') {
    const { tipo, bloque, instrucciones } = parada;
    return { tipo, bloque, lineas: lineasDe(estado, instrucciones) };
  }
  if (parada.tipo === 'barrera-a-medias') {
    const { tipo, warp, instruccion, llegan, vivos } = parada;
    return {
      tipo,
      warp,
      linea: lineaDe(estado, instruccion) ?? 0,
      llegan: contar(llegan),
      vivos: contar(vivos),
    };
  }
  const { warps, hilosPorBloque, planificacion } = estado.ejecucion;
  const warp = warps[parada.warp];
  if (parada.tipo === 'averia') {
    const bloque = warp?.bloque ?? 0;
    const delBloque = parada.warp - bloque * Math.ceil(hilosPorBloque / CARRILES);
    return { tipo: 'averia', hilo: delBloque * CARRILES + parada.carril, bloque, que: parada.que };
  }
  return {
    tipo: 'bloqueo',
    warp: parada.warp,
    lineas: lineasDe(
      estado,
      (warp?.grupos ?? []).map(({ instruccion }) => instruccion),
    ),
    pila: planificacion === 'pila',
  };
}

/** Lo que ha ocurrido, con las palabras del kernel. `estado` es el de después. */
function relatar(estado: EstadoDeSimt, ocurrido: Ocurrido): readonly SucesoDeSimt[] {
  const hilosDe = (warp: number): number => estado.ejecucion.warps[warp]?.hilos ?? NINGUNO;
  switch (ocurrido.tipo) {
    case 'lanzada': {
      const { warp, sm, instruccion, mascara, vacios, espera } = ocurrido;
      const texto = textoDe(estado, instruccion) ?? { linea: 0, codigo: '' };
      return [
        {
          tipo: 'lanzada',
          warp,
          sm,
          instruccion,
          mascara,
          vacios,
          hilos: hilosDe(warp),
          espera: espera === null ? 0 : estado.encargo.latencia,
          ...texto,
        },
      ];
    }
    case 'separados': {
      const { warp, si, no, cita } = ocurrido;
      return [{ tipo: 'separados', warp, si, no, cita: dondeSeJuntan(estado, cita) }];
    }
    case 'juntos': {
      const linea = lineaDe(estado, ocurrido.instruccion);
      // Los que se juntan al final del kernel acaban ahí mismo, y ya lo dice el suceso siguiente.
      if (linea === null) return [];
      const { warp, mascara } = ocurrido;
      return [{ tipo: 'juntos', warp, linea, mascara, hilos: hilosDe(warp) }];
    }
    case 'parada':
      return [contarParada(estado, ocurrido.parada)];
    case 'cede':
    case 'en-barrera':
    case 'barrera-abierta':
    case 'hilos-acabados':
    case 'bloque-acabado':
      return [ocurrido];
  }
}

const alAcabar = ({ ejecucion }: EstadoDeSimt): readonly SucesoDeSimt[] =>
  haAcabado(ejecucion) && ejecucion.parada === null
    ? [
        {
          tipo: 'acabado',
          lanzadas: lanzadasDe(ejecucion),
          ocupadas: ocupadasDe(ejecucion),
          ciclos: cicloDe(ejecucion),
        },
      ]
    : [];

const YA_ACABO = 'El kernel ya no tiene nada que lanzar. Puedes repetirlo o cambiar algo.';

function lanzarUna(estado: EstadoDeSimt, numero: number): Paso {
  const { ejecucion } = estado;
  if (haAcabado(ejecucion)) return { estado, sucesos: [{ tipo: 'rechazado', motivo: YA_ACABO }] };
  const avance = lanzar(ejecucion, numero);
  if (avance === null)
    return { estado, sucesos: [{ tipo: 'rechazado', motivo: porQueNoLanza(estado, numero) }] };
  const despues = { ...estado, ejecucion: avance.ejecucion };
  return {
    estado: despues,
    sucesos: [...avance.ocurrido.flatMap((suceso) => relatar(despues, suceso)), ...alAcabar(despues)],
  };
}

function porQueNoLanza({ ejecucion }: EstadoDeSimt, numero: number): string {
  const warp = ejecucion.warps[numero];
  if (warp === undefined) return `Aquí no hay ningún warp ${numero}.`;
  if (ejecucion.bloques[warp.bloque]?.sm === null) {
    return `El bloque ${warp.bloque} todavía no tiene sitio en ningún SM.`;
  }
  return warp.grupos.length === 0
    ? `Los hilos del warp ${numero} ya han acabado.`
    : `El warp ${numero} espera en la barrera a los demás hilos de su bloque.`;
}

function terminar(estado: EstadoDeSimt): Paso {
  if (haAcabado(estado.ejecucion)) return { estado, sucesos: [{ tipo: 'rechazado', motivo: YA_ACABO }] };
  let { ejecucion } = estado;
  let instrucciones = 0;
  for (let warp = warpQueToca(ejecucion); warp !== null && instrucciones < TIRON; instrucciones += 1) {
    const avance = lanzar(ejecucion, warp);
    if (avance === null) break;
    ejecucion = avance.ejecucion;
    warp = warpQueToca(ejecucion);
  }
  const despues = { ...estado, ejecucion };
  const { parada } = ejecucion;
  return {
    estado: despues,
    sucesos: [
      { tipo: 'de-un-tiron', instrucciones },
      ...(parada === null ? [] : [contarParada(despues, parada)]),
      ...(haAcabado(ejecucion) ? alAcabar(despues) : [{ tipo: 'demasiado-largo' } as const]),
    ],
  };
}

function ejecutar(estado: EstadoDeSimt, encargo: Encargo, azar: Azar): Paso {
  const analisis = analizar(encargo.fuente);
  if (!analisis.ok) return { estado, sucesos: [{ tipo: 'mal-escrito', error: analisis.error }] };
  const motivo = rechazo(encargo);
  if (motivo !== null) return { estado, sucesos: [{ tipo: 'rechazado', motivo }] };
  const { kernel } = analisis;
  const antes = lanzadasDe(estado.ejecucion);
  return {
    estado: empezar(encargo, kernel, azar, estado.ciclosAnteriores + cicloDe(estado.ejecucion)),
    sucesos: [
      {
        tipo: 'preparado',
        kernel: kernel.nombre,
        bloques: encargo.bloques,
        hilos: encargo.hilosPorBloque,
        antes,
        aMedias: antes > 0 && !haAcabado(estado.ejecucion),
      },
    ],
  };
}

function reducir(estado: EstadoDeSimt, accion: AccionDeSimt): Paso {
  switch (accion.tipo) {
    case 'lanzar':
      return lanzarUna(estado, accion.warp);
    case 'terminar':
      return terminar(estado);
    case 'repetir':
      return ejecutar(estado, estado.encargo, estado.azar);
    case 'ejecutar':
      return ejecutar(estado, accion.encargo, estado.azar);
  }
}

/** «16 de sus 32 carriles», «sus 32 carriles» o «sus 8 hilos», si el warp no está lleno. */
function paraQuienes(mascara: number, hilos: number): string {
  const [cuantos, todos] = [contar(mascara), contar(hilos)];
  const quienes = todos === CARRILES ? 'carriles' : 'hilos';
  if (cuantos === todos) return `sus ${todos} ${quienes}`;
  return `${cuantos} de sus ${todos} ${quienes}`;
}

const son = (mascara: number, uno: string, varios: string): string => (contar(mascara) === 1 ? uno : varios);

function contarLanzada(suceso: Extract<SucesoDeSimt, { tipo: 'lanzada' }>): Narracion {
  const { warp, sm, instruccion, mascara, hilos, vacios, espera, linea, codigo } = suceso;
  const antes =
    vacios === 0
      ? ''
      : `El SM ${sm} pasa ${plural(vacios, 'ciclo', 'ciclos')} sin nadie que pueda lanzar nada. `;
  const despues = espera === 0 ? '' : ` El dato tarda ${plural(espera, 'ciclo', 'ciclos')} en llegar.`;
  return {
    texto: `${antes}El warp ${warp} lanza la línea ${linea}, \`${codigo}\`, para ${paraQuienes(mascara, hilos)}.${despues}`,
    piezas: ['contadores', `sm-${sm}`, `warp-${warp}`, `kernel/instruccion-${instruccion}`],
  };
}

function narrar(suceso: SucesoDeSimt): Narracion {
  switch (suceso.tipo) {
    case 'lanzada':
      return contarLanzada(suceso);
    case 'separados': {
      const si = nombrarCarriles(carrilesDe(suceso.si));
      const no = nombrarCarriles(carrilesDe(suceso.no));
      return {
        texto: `No todos van por el mismo sitio: ${si} ${son(suceso.si, 'cumple', 'cumplen')} la condición y ${no}, no. ${suceso.cita}`,
        piezas: [`warp-${suceso.warp}`],
      };
    }
    case 'juntos':
      return {
        texto:
          suceso.mascara === suceso.hilos
            ? `El warp ${suceso.warp} vuelve a ir entero desde la línea ${suceso.linea}.`
            : `${mayuscula(nombrarCarriles(carrilesDe(suceso.mascara)))} del warp ${suceso.warp} ${son(suceso.mascara, 'sigue', 'siguen juntos')} desde la línea ${suceso.linea}.`,
        piezas: [`warp-${suceso.warp}`],
      };
    case 'cede':
      return {
        texto: `${mayuscula(nombrarCarriles(carrilesDe(suceso.mascara)))} del warp ${suceso.warp} ${son(suceso.mascara, 'deja', 'dejan')} pasar a los demás antes de dar otra vuelta.`,
        piezas: [`warp-${suceso.warp}`],
      };
    case 'en-barrera':
      return {
        texto: `${mayuscula(nombrarCarriles(carrilesDe(suceso.mascara)))} del warp ${suceso.warp} ${son(suceso.mascara, 'espera', 'esperan')} en la barrera.`,
        piezas: [`warp-${suceso.warp}`],
      };
    case 'barrera-abierta':
      return {
        texto: `Han llegado todos los hilos del bloque ${suceso.bloque}, y la barrera los deja seguir.`,
      };
    case 'hilos-acabados':
      return {
        texto: `${mayuscula(nombrarCarriles(carrilesDe(suceso.mascara)))} del warp ${suceso.warp} ${son(suceso.mascara, 'acaba', 'acaban')} el kernel.`,
        piezas: [`warp-${suceso.warp}`],
      };
    case 'bloque-acabado':
      return {
        texto: `Acaba el bloque ${suceso.bloque}.${suceso.entra === null ? '' : ` En su sitio entra el bloque ${suceso.entra}.`}`,
        piezas: [
          `bloque-${suceso.bloque}`,
          ...(suceso.entra === null ? [] : [`bloque-${suceso.entra}` as const]),
        ],
      };
    case 'bloqueo': {
      const donde = `${suceso.lineas.length === 1 ? 'la línea' : 'las líneas'} ${enumerar(suceso.lineas)}`;
      return {
        texto: `El kernel no va a acabar nunca. El warp ${suceso.warp} se queda en ${donde}.${suceso.pila && suceso.lineas.length > 1 ? ' Mientras un grupo da vueltas, los que podrían sacarlo de ahí no reciben su turno.' : ''}`,
      };
    }
    case 'averia':
      return {
        texto: `El kernel se para: el hilo ${suceso.hilo} del bloque ${suceso.bloque} ${suceso.que}.`,
      };
    case 'barrera-a-medias':
      return {
        texto: `El kernel se para: a la barrera de la línea ${suceso.linea} solo ${suceso.llegan === 1 ? 'llega' : 'llegan'} ${suceso.llegan} de los ${suceso.vivos} carriles que quedan en el warp ${suceso.warp}. ${LA_MISMA_BARRERA}`,
      };
    case 'barreras-distintas':
      return {
        texto: `El kernel se para: los hilos del bloque ${suceso.bloque} esperan en barreras distintas, en las líneas ${enumerar(suceso.lineas)}. ${LA_MISMA_BARRERA}`,
      };
    case 'de-un-tiron':
      return { texto: `Se lanzan seguidas ${plural(suceso.instrucciones, 'instrucción', 'instrucciones')}.` };
    case 'demasiado-largo':
      return {
        texto: `Al kernel le queda trabajo después de ${TIRON} instrucciones. Puedes seguir desde aquí.`,
      };
    case 'acabado': {
      return {
        texto:
          suceso.lanzadas === 0
            ? 'El kernel no tiene ninguna instrucción.'
            : `El kernel acaba en ${plural(suceso.ciclos, 'ciclo', 'ciclos')}, con ${plural(suceso.lanzadas, 'instrucción lanzada', 'instrucciones lanzadas')} y ${enRanuras(suceso.ocupadas, suceso.lanzadas)} ranuras ocupadas.`,
      };
    }
    case 'preparado':
      return {
        texto: `Todo listo para ejecutar \`${suceso.kernel}\` con ${plural(suceso.bloques, 'bloque', 'bloques')} de ${plural(suceso.hilos, 'hilo', 'hilos')}.${suceso.aMedias ? ' El que estaba en marcha se queda sin acabar.' : ''}`,
        ...(suceso.antes === 0 ? {} : { piezas: ['contadores'] }),
      };
    case 'mal-escrito':
      return { texto: `Línea ${suceso.error.linea}: ${suceso.error.mensaje}` };
    case 'rechazado':
      return { texto: suceso.motivo };
  }
}

function describir(accion: AccionDeSimt, estado: EstadoDeSimt): string {
  const { ejecucion } = estado;
  switch (accion.tipo) {
    case 'lanzar': {
      const warp = ejecucion.warps[accion.warp];
      const grupo = warp?.grupos[grupoQueToca(ejecucion, warp) ?? -1];
      const texto = grupo === undefined ? null : textoDe(estado, grupo.instruccion);
      return texto === null
        ? `El warp ${accion.warp} no tiene nada que lanzar`
        : `El warp ${accion.warp} lanza la línea ${texto.linea}, \`${texto.codigo}\``;
    }
    case 'terminar':
      return 'El kernel sigue hasta el final';
    case 'repetir':
      return 'El mismo kernel empieza otra vez';
    case 'ejecutar': {
      const { fuente, bloques, hilosPorBloque } = accion.encargo;
      const analisis = analizar(fuente);
      return analisis.ok
        ? `Empieza \`${analisis.kernel.nombre}\` con ${plural(bloques, 'bloque', 'bloques')} de ${plural(hilosPorBloque, 'hilo', 'hilos')}`
        : 'Un kernel que la mesa no entiende';
    }
  }
}

const cifra = (nombre: string, valor: string): Cifra => ({ nombre, valor, categoria: 'implementacion' });

const enRanuras = (ocupadas: number, lanzadas: number): string =>
  `${numeroEscrito(ocupadas)} de ${numeroEscrito(lanzadas * CARRILES)}`;

const warpsDeBloque = ({ ejecucion }: EstadoDeSimt, bloque: number): readonly number[] =>
  ejecucion.warps.flatMap((warp, numero) => (warp.bloque === bloque ? [numero] : []));

function examinarContadores({ ejecucion }: EstadoDeSimt): PiezaViva {
  const [lanzadas, ocupadas] = [lanzadasDe(ejecucion), ocupadasDe(ejecucion)];
  return {
    id: 'contadores',
    padre: null,
    nombre: 'Contadores',
    valor: plural(lanzadas, 'instrucción lanzada', 'instrucciones lanzadas'),
    explicacion:
      'Cada instrucción que lanza un warp ocupa 32 ranuras, una por carril, trabaje o no. Las perdidas son de carriles que iban por otro camino, habían acabado o no tenían hilo.',
    cifras: [
      cifra('Ranuras ocupadas', enRanuras(ocupadas, lanzadas)),
      cifra('Ranuras perdidas', numeroEscrito(lanzadas * CARRILES - ocupadas)),
      ...(lanzadas === 0
        ? []
        : [cifra('Aprovechado', `${conUnDecimal((100 * ocupadas) / (lanzadas * CARRILES))} %`)]),
    ],
    partes: [],
    relaciones: [],
  };
}

function examinarInstruccion(estado: EstadoDeSimt, numero: number): PiezaViva | null {
  const texto = textoDe(estado, numero);
  const instruccion = estado.ejecucion.programa[numero];
  const cuenta = estado.ejecucion.cuentas[numero];
  if (texto === null || instruccion === undefined || cuenta === undefined) return null;
  const { operacion } = instruccion;
  const cita = operacion.tipo === 'salto' ? operacion.cita : null;
  const lee = esperaALaMemoria(instruccion)
    ? ' Lee de la memoria global, así que el warp tiene que esperar el dato.'
    : '';
  return {
    id: `kernel/instruccion-${numero}`,
    padre: 'kernel',
    nombre: `Línea ${texto.linea}: \`${texto.codigo}\``,
    valor: cuenta.lanzadas === 0 ? 'Sin lanzar' : `Lanzada ${plural(cuenta.lanzadas, 'vez', 'veces')}`,
    explicacion: `${operacion.tipo === 'salto' ? 'Es una condición: aquí se pueden separar los carriles de un warp.' : 'La ejecutan a la vez los carriles activos del warp que la lanza.'}${lee}`,
    cifras: [cifra('Ranuras ocupadas', enRanuras(cuenta.ocupadas, cuenta.lanzadas))],
    partes: [],
    relaciones:
      cita === null || cita >= estado.ejecucion.programa.length
        ? []
        : [
            {
              tipo: 'precede',
              hacia: `kernel/instruccion-${cita}`,
              explicacion: 'Los carriles que se separan aquí se vuelven a juntar allí.',
            },
          ],
  };
}

function examinarSm(estado: EstadoDeSimt, numero: number): PiezaViva | null {
  const sm = estado.ejecucion.sms[numero];
  if (sm === undefined) return null;
  const bloques = estado.ejecucion.bloques.flatMap((bloque, cual) => (bloque.sm === numero ? [cual] : []));
  return {
    id: `sm-${numero}`,
    padre: null,
    nombre: `SM ${numero}`,
    ingles: 'streaming multiprocessor',
    valor: `Ciclo ${sm.ciclo}`,
    explicacion:
      'En cada ciclo elige un warp que esté listo y lanza una instrucción suya. Si todos esperan a la memoria, el ciclo se pierde.',
    cifras: [cifra('Ciclos sin lanzar nada', numeroEscrito(sm.vacios))],
    partes: [],
    relaciones: bloques.map((bloque) => ({
      tipo: 'posee' as const,
      hacia: `bloque-${bloque}`,
      explicacion: 'Lo ejecuta de principio a fin.',
    })),
  };
}

const acabo = ({ hilos, acabados }: Warp): boolean => quitar(hilos, acabados) === NINGUNO;

function examinarBloque(estado: EstadoDeSimt, numero: number): PiezaViva | null {
  const { bloques, warps } = estado.ejecucion;
  const bloque = bloques[numero];
  if (bloque === undefined) return null;
  const suyos = warpsDeBloque(estado, numero);
  const acabado = suyos.every((warp) => warps[warp] !== undefined && acabo(warps[warp]));
  let valor = bloque.sm === null ? 'Espera sitio en un SM' : `En el SM ${bloque.sm}`;
  if (acabado) valor = 'Ha acabado';
  return {
    id: `bloque-${numero}`,
    padre: 'rejilla',
    nombre: `Bloque ${numero}`,
    valor,
    explicacion: `Tiene ${plural(estado.encargo.hilosPorBloque, 'hilo', 'hilos')}, repartidos en ${plural(suyos.length, 'warp', 'warps')} de 32 carriles. Sus hilos comparten memoria y pueden esperarse unos a otros; con los de otro bloque, no.`,
    partes: [
      ...suyos.map((warp): IdPieza => `warp-${warp}`),
      ...estado.kernel.compartidos.map((_, cual): IdPieza => `bloque-${numero}/compartida-${cual}`),
    ],
    relaciones: [],
  };
}

function examinarCompartida(estado: EstadoDeSimt, bloque: number, cual: number): PiezaViva | null {
  const vector = estado.kernel.compartidos[cual];
  const valores = estado.ejecucion.bloques[bloque]?.compartida[cual];
  if (vector === undefined || valores === undefined) return null;
  return {
    id: `bloque-${bloque}/compartida-${cual}`,
    padre: `bloque-${bloque}`,
    nombre: `El vector \`${vector.nombre}\` del bloque ${bloque}`,
    valor: valores.map(numeroEscrito).join(', '),
    explicacion: `Un vector de ${vector.elementos} \`int\` que ven todos los hilos del bloque ${bloque} y nadie más.`,
    partes: [],
    relaciones: [],
  };
}

/** Qué hace un carril ahora mismo. */
function situacionDe(estado: EstadoDeSimt, warp: Warp, carril: number): string {
  if (!esta(warp.hilos, carril)) return 'Sin hilo';
  if (esta(warp.acabados, carril)) return 'Ha acabado';
  const enLinea = (instruccion: number): string => {
    const linea = lineaDe(estado, instruccion);
    return linea === null ? 'al final del kernel' : `en la línea ${linea}`;
  };
  const cita = warp.citas.find(({ esperan }) => esta(esperan, carril));
  if (cita !== undefined) return `Espera a los demás ${enLinea(cita.instruccion)}`;
  const cual = warp.grupos.findIndex(({ mascara }) => esta(mascara, carril));
  const grupo = warp.grupos[cual];
  if (grupo === undefined) return 'Ha acabado';
  if (grupo.enBarrera) return `Espera en la barrera, ${enLinea(grupo.instruccion)}`;
  if (cual === grupoQueToca(estado.ejecucion, warp)) return `Le toca, ${enLinea(grupo.instruccion)}`;
  return `Espera su turno, ${enLinea(grupo.instruccion)}`;
}

function examinarWarp(estado: EstadoDeSimt, numero: number): PiezaViva | null {
  const { ejecucion } = estado;
  const warp = ejecucion.warps[numero];
  if (warp === undefined) return null;
  const grupo = warp.grupos[grupoQueToca(ejecucion, warp) ?? -1];
  let valor = 'Espera en la barrera';
  if (acabo(warp)) valor = 'Ha acabado';
  else if (ejecucion.bloques[warp.bloque]?.sm === null) valor = 'Espera a que su bloque tenga sitio';
  else if (grupo !== undefined) {
    const linea = lineaDe(estado, grupo.instruccion) ?? 0;
    valor = `Línea ${linea}, ${plural(contar(grupo.mascara), 'carril activo', 'carriles activos')}`;
    if (giraEnVano(ejecucion, grupo)) valor += ', dando vueltas sin que cambie nada';
  }
  const espera = warp.listoEn - (ejecucion.sms[ejecucion.bloques[warp.bloque]?.sm ?? -1]?.ciclo ?? 0);
  return {
    id: `warp-${numero}`,
    padre: `bloque-${warp.bloque}`,
    nombre: `Warp ${numero}`,
    valor,
    explicacion: `Lanza una sola instrucción cada vez, y la ejecutan los carriles que están en ella. ${
      warp.grupos.length > 1
        ? `Ahora va partido en ${warp.grupos.length} grupos, ${ejecucion.planificacion === 'pila' ? 'y uno no empieza hasta que acaba el otro' : 'y puede cambiar de uno a otro'}.`
        : 'Los demás, si los hay, esperan con la máscara a cero.'
    }`,
    cifras: [
      cifra('Instrucciones lanzadas', numeroEscrito(warp.lanzadas)),
      cifra('Ranuras ocupadas', enRanuras(warp.ocupadas, warp.lanzadas)),
      ...(espera > 0 && !acabo(warp)
        ? [cifra('Espera a la memoria', plural(espera, 'ciclo', 'ciclos'))]
        : []),
    ],
    partes: Array.from({ length: CARRILES }, (_, carril): IdPieza => `warp-${numero}/carril-${carril}`),
    relaciones: [],
  };
}

const valorDe = (variable: number | null | undefined): string =>
  typeof variable === 'number' ? numeroEscrito(variable) : 'sin valor';

function examinarCarril(estado: EstadoDeSimt, numero: number, carril: number): PiezaViva | null {
  const warp = estado.ejecucion.warps[numero];
  if (warp === undefined || carril >= CARRILES) return null;
  const hay = esta(warp.hilos, carril);
  const [primero = numero] = warpsDeBloque(estado, warp.bloque);
  return {
    id: `warp-${numero}/carril-${carril}`,
    padre: `warp-${numero}`,
    nombre: `Carril ${carril} del warp ${numero}`,
    valor: situacionDe(estado, warp, carril),
    explicacion: hay
      ? `Lleva el hilo ${(numero - primero) * CARRILES + carril} del bloque ${warp.bloque}. Tiene sus propias variables, pero no puede lanzar nada por su cuenta.`
      : 'El bloque no tiene hilos bastantes para llenar este warp. El carril existe y no hace nada.',
    cifras: hay
      ? estado.kernel.variables.map((nombre, sitio) =>
          cifra(`\`${nombre}\``, valorDe(warp.variables[carril]?.[sitio])),
        )
      : [],
    partes: [],
    relaciones: [],
  };
}

const vectoresDe = ({ kernel }: EstadoDeSimt) => kernel.parametros.filter(({ clase }) => clase === 'vector');

function examinarVector(estado: EstadoDeSimt, cual: number): PiezaViva | null {
  const vector = vectoresDe(estado)[cual];
  const valores = estado.ejecucion.global[cual];
  if (vector === undefined || valores === undefined) return null;
  return {
    id: `global-${cual}`,
    padre: 'memoria-global',
    nombre: `El vector \`${vector.nombre}\``,
    valor: `${valores.length} elementos`,
    explicacion: 'Está en la memoria global: lo ven todos los hilos de todos los bloques.',
    partes: valores.map((_, posicion): IdPieza => `global-${cual}/elemento-${posicion}`),
    relaciones: [],
  };
}

function examinarElemento(estado: EstadoDeSimt, cual: number, posicion: number): PiezaViva | null {
  const vector = vectoresDe(estado)[cual];
  const valor = estado.ejecucion.global[cual]?.[posicion];
  if (vector === undefined || valor === undefined) return null;
  return {
    id: `global-${cual}/elemento-${posicion}`,
    padre: `global-${cual}`,
    nombre: `\`${vector.nombre}[${posicion}]\``,
    valor: numeroEscrito(valor),
    explicacion: 'Un `int` de la memoria global.',
    partes: [],
    relaciones: [],
  };
}

const PARTE = /^(?<de>[a-z]+)(?:-(?<numero>0|[1-9]\d*))?(?:\/(?<que>[a-z]+)-(?<cual>0|[1-9]\d*))?$/u;

function examinar(estado: EstadoDeSimt, id: IdPieza): PiezaViva | null {
  if (id === 'contadores') return examinarContadores(estado);
  if (id === 'kernel') {
    return {
      id,
      padre: null,
      nombre: `El kernel \`${estado.kernel.nombre}\``,
      valor: plural(estado.ejecucion.programa.length, 'instrucción', 'instrucciones'),
      explicacion:
        'Es el programa de un solo hilo. Lo ejecutan todos, y cada uno sabe cuál es por `threadIdx` y `blockIdx`.',
      partes: estado.ejecucion.programa.map((_, numero): IdPieza => `kernel/instruccion-${numero}`),
      relaciones: [],
    };
  }
  if (id === 'rejilla') {
    const { bloques } = estado.ejecucion;
    return {
      id,
      padre: null,
      nombre: 'La rejilla',
      valor: `${plural(bloques.length, 'bloque', 'bloques')} de ${plural(estado.encargo.hilosPorBloque, 'hilo', 'hilos')}`,
      explicacion:
        'Todos los hilos que se han pedido, repartidos en bloques. El orden en que se ejecutan los bloques no lo decide el programa.',
      partes: bloques.map((_, bloque): IdPieza => `bloque-${bloque}`),
      relaciones: [],
    };
  }
  if (id === 'memoria-global') {
    return {
      id,
      padre: null,
      nombre: 'Memoria global',
      valor: plural(vectoresDe(estado).length, 'vector', 'vectores'),
      explicacion: 'Los vectores que recibe el kernel. Leer de aquí hace esperar al warp.',
      partes: vectoresDe(estado).map((_, cual): IdPieza => `global-${cual}`),
      relaciones: [],
    };
  }
  const { de, numero, que, cual } = PARTE.exec(id)?.groups ?? {};
  const [primero, segundo] = [Number(numero), Number(cual)];
  if (de === 'kernel' && numero === undefined && que === 'instruccion')
    return examinarInstruccion(estado, segundo);
  if (numero === undefined) return null;
  switch (`${de}/${que ?? ''}`) {
    case 'sm/':
      return examinarSm(estado, primero);
    case 'bloque/':
      return examinarBloque(estado, primero);
    case 'bloque/compartida':
      return examinarCompartida(estado, primero, segundo);
    case 'warp/':
      return examinarWarp(estado, primero);
    case 'warp/carril':
      return examinarCarril(estado, primero, segundo);
    case 'global/':
      return examinarVector(estado, primero);
    case 'global/elemento':
      return examinarElemento(estado, primero, segundo);
    default:
      return null;
  }
}

/** Dónde está cada carril de un warp: en un grupo, esperando en una cita o fuera porque ha acabado. */
const paraderos = ({ grupos, citas, acabados }: Warp): readonly number[] =>
  [...grupos.map(({ mascara }) => mascara), ...citas.map(({ esperan }) => esperan), acabados].filter(
    (mascara) => mascara !== NINGUNO,
  );

export const motorDeSimt: MotorDeSimt = {
  id: 'lab12/simt',
  iniciar: ({ semilla, ...encargo }) => {
    const analisis = analizar(encargo.fuente);
    const motivo = analisis.ok ? rechazo(encargo) : analisis.error.mensaje;
    if (!analisis.ok || motivo !== null) throw new Error(`Esta escena no se puede ejecutar: ${motivo ?? ''}`);
    return empezar(encargo, analisis.kernel, crearAzar(semilla), 0);
  },
  reducir,
  siguiente: ({ ejecucion }) => {
    const warp = warpQueToca(ejecucion);
    return warp === null ? null : { tipo: 'lanzar', warp };
  },
  describir,
  reloj: {
    momento: ({ ciclosAnteriores, ejecucion }) => ciclosAnteriores + cicloDe(ejecucion),
    describir: (ciclo) => `ciclo ${numeroEscrito(ciclo)}`,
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
      nombre: 'cada hilo está en un solo sitio: en un grupo, esperando a los demás o fuera',
      seCumple: ({ ejecucion }) =>
        ejecucion.warps.every((warp) => {
          const sitios = paraderos(warp);
          const todos = sitios.reduce(juntar, NINGUNO);
          return (
            todos === warp.hilos && sitios.reduce((suma, sitio) => suma + contar(sitio), 0) === contar(todos)
          );
        }),
    },
    {
      nombre: 'en una cita solo se espera a hilos que todavía pueden llegar',
      seCumple: ({ ejecucion }) =>
        ejecucion.warps.every(({ citas, hilos, acabados }) =>
          citas.every(
            ({ faltan, esperan }) => quitar(faltan, quitar(quitar(hilos, acabados), esperan)) === NINGUNO,
          ),
        ),
    },
    {
      nombre: 'un SM lanza como mucho una instrucción por ciclo',
      seCumple: ({ ejecucion }) =>
        ejecucion.sms.every(({ ciclo, vacios }, sm) => {
          const suyas = ejecucion.warps
            .filter(({ bloque }) => ejecucion.bloques[bloque]?.sm === sm)
            .reduce((suma, { lanzadas }) => suma + lanzadas, 0);
          return suyas + vacios === ciclo;
        }),
    },
    {
      nombre: 'un hilo que puede avanzar acaba teniendo su turno',
      exigible: ({ encargo }) => encargo.planificacion === 'por-hilo',
      seCumple: ({ ejecucion }) =>
        ejecucion.parada?.tipo !== 'bloqueo' ||
        ejecucion.warps.every(({ grupos }) =>
          grupos.every((grupo) => grupo.enBarrera || giraEnVano(ejecucion, grupo)),
        ),
    },
  ],
};
