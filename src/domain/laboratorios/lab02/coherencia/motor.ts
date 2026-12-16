/**
 * Motor de la mesa `lab02/coherencia`: varios núcleos con cachés privadas de líneas de 64 bytes
 * (dos contadores de 8 bytes visibles en cada línea) unidos por bus (MSI, MESI, MOESI) o por
 * directorio punto a punto.
 */
import { haCambiado } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Invariante, Motor, Narracion, PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { ESTADOS_DEL_PROTOCOLO, TABLA_ESPIONAJE, TABLA_LOCAL } from './tabla.ts';
import type { EstadoDeLinea, MensajeDePeticion, Protocolo } from './tabla.ts';

export type TipoDeOperacion = 'leer' | 'escribir' | 'incrementar' | 'expulsar';

export interface OperacionDeCoherencia {
  readonly nucleo: number;
  readonly tipo: TipoDeOperacion;
  readonly linea: number;
  /** Ranura dentro de la línea de 64 bytes: 0 (bytes 0..7) o 1 (bytes 8..15). */
  readonly palabra: 0 | 1;
  /** Valor a escribir si `tipo === 'escribir'`. */
  readonly valor: number;
}

export interface ConfiguracionDeCoherencia {
  readonly protocolo: Protocolo;
  /** Número de núcleos (2 a 4). */
  readonly nucleos: number;
  /** Número de líneas de 64 bytes en la memoria (1 o 2). */
  readonly lineas: number;
  /** Nombres de los dos campos dentro de cada línea de 64 bytes. */
  readonly rotulosPalabras: readonly (readonly [string, string])[];
  readonly guion: readonly OperacionDeCoherencia[];
}

export interface CopiaDeLinea {
  readonly estado: EstadoDeLinea;
  readonly palabras: readonly [number, number];
}

export interface EntradaDeDirectorio {
  readonly estado: 'I' | 'S' | 'M';
  readonly dueno: number | null;
  readonly compartidores: readonly number[];
}

export interface CuentasDeCoherencia {
  readonly operaciones: number;
  readonly mensajesEnRed: number;
  readonly escuchasDeBus: number;
  readonly transferenciasDeLinea: number;
  readonly invalidaciones: number;
  readonly escriturasEnMemoria: number;
  readonly transicionesSilenciosas: number;
}

export interface EstadoDeCoherencia {
  readonly pasoGuion: number;
  readonly ciclos: number;
  readonly caches: readonly (readonly CopiaDeLinea[])[];
  readonly memoria: readonly (readonly [number, number])[];
  /** Último valor escrito en cada `(linea, palabra)` para verificar el invariante de valor. */
  readonly ultimoEscrito: readonly (readonly [number, number])[];
  readonly directorio: readonly EntradaDeDirectorio[];
  readonly cuentas: CuentasDeCoherencia;
  readonly ultimoResumen: string;
  readonly configuracion: ConfiguracionDeCoherencia;
}

export type AccionDeCoherencia =
  | { readonly tipo: 'ejecutar-guion' }
  | {
      readonly tipo: 'operar';
      readonly nucleo: number;
      readonly operacion: TipoDeOperacion;
      readonly linea: number;
      readonly palabra: number;
      readonly valor: number;
    };

export type SucesoDeCoherencia =
  | {
      readonly tipo: 'transicion';
      readonly nucleo: number;
      readonly operacion: TipoDeOperacion;
      readonly linea: number;
      readonly palabra: 0 | 1;
      readonly valorLeidoOEscrito: number;
      readonly estadoAntes: EstadoDeLinea;
      readonly estadoDespues: EstadoDeLinea;
      readonly mensaje: string | null;
      readonly proveedor: number | 'memoria' | null;
      readonly invalidados: readonly number[];
      readonly escribioMemoria: boolean;
      readonly silenciosa: boolean;
      readonly ciclosDelPaso: number;
      readonly piezas: readonly string[];
    }
  | { readonly tipo: 'guion-terminado' }
  | { readonly tipo: 'operacion-invalida'; readonly motivo: string };

const NOMBRE_PROTOCOLO: Readonly<Record<Protocolo, string>> = {
  msi: 'MSI en bus',
  mesi: 'MESI en bus',
  moesi: 'MOESI en bus',
  directorio: 'MESI con directorio',
};

const NOMBRE_ESTADO: Readonly<Record<EstadoDeLinea, string>> = {
  M: 'Modificada (M)',
  O: 'Propietaria (O)',
  E: 'Exclusiva (E)',
  S: 'Compartida (S)',
  I: 'Inválida (I)',
};

function palabrasVacias(): readonly [number, number] {
  return [0, 0];
}

function crearDirectorioVacio(lineas: number): readonly EntradaDeDirectorio[] {
  return Array.from({ length: lineas }, () => ({ estado: 'I', dueno: null, compartidores: [] }));
}

function reemplazarPalabra(
  palabras: readonly [number, number],
  indice: 0 | 1,
  valor: number,
): readonly [number, number] {
  return indice === 0 ? [valor, palabras[1]] : [palabras[0], valor];
}

function nombrePalabra(configuracion: ConfiguracionDeCoherencia, linea: number, palabra: 0 | 1): string {
  return configuracion.rotulosPalabras[linea]?.[palabra] ?? `campo ${palabra}`;
}

function validarOperacion(
  configuracion: ConfiguracionDeCoherencia,
  nucleo: number,
  linea: number,
  palabra: number,
): string | null {
  if (!Number.isInteger(nucleo) || nucleo < 0 || nucleo >= configuracion.nucleos) {
    return `El núcleo ${nucleo} no existe en esta configuración de ${configuracion.nucleos} núcleos.`;
  }
  if (!Number.isInteger(linea) || linea < 0 || linea >= configuracion.lineas) {
    return `La línea ${linea} no existe en esta configuración de ${configuracion.lineas} líneas.`;
  }
  if (palabra !== 0 && palabra !== 1) {
    return `La ranura ${palabra} no existe: cada línea enseña los campos 0 y 1.`;
  }
  return null;
}

function recalcularDirectorio(
  caches: readonly (readonly CopiaDeLinea[])[],
  linea: number,
): EntradaDeDirectorio {
  const compartidores: number[] = [];
  let dueno: number | null = null;
  for (let idNucleo = 0; idNucleo < caches.length; idNucleo += 1) {
    const estado = caches[idNucleo]?.[linea]?.estado ?? 'I';
    if (estado === 'M' || estado === 'E') dueno = idNucleo;
    else if (estado === 'S' || estado === 'O') compartidores.push(idNucleo);
  }
  if (dueno !== null) return { estado: 'M', dueno, compartidores: [] };
  if (compartidores.length > 0) return { estado: 'S', dueno: null, compartidores };
  return { estado: 'I', dueno: null, compartidores: [] };
}

function todasLasPiezasDe(estado: EstadoDeCoherencia): readonly string[] {
  const resultado: string[] = [];
  const pendientes = [...piezasDeNivelSuperior(estado)];
  for (let actual = pendientes.shift(); actual !== undefined; actual = pendientes.shift()) {
    resultado.push(actual);
    const pieza = examinar(estado, actual);
    if (pieza !== null) {
      for (const parte of pieza.partes) pendientes.push(parte);
    }
  }
  return resultado;
}

function piezasCambiadas(antes: EstadoDeCoherencia, despues: EstadoDeCoherencia): readonly string[] {
  return todasLasPiezasDe(despues).filter((id) => haCambiado(examinar(antes, id), examinar(despues, id)));
}

function aplicarOperacion(
  estado: EstadoDeCoherencia,
  op: OperacionDeCoherencia,
  avanzarGuion: boolean,
): { readonly estado: EstadoDeCoherencia; readonly sucesos: readonly SucesoDeCoherencia[] } {
  const { configuracion } = estado;
  const { protocolo } = configuracion;
  const eventoLocal = op.tipo === 'incrementar' ? 'escribir' : op.tipo;
  const copiaActual = estado.caches[op.nucleo]?.[op.linea] ?? { estado: 'I', palabras: palabrasVacias() };
  const estadoAntes = copiaActual.estado;
  const reglaLocal = TABLA_LOCAL[protocolo][estadoAntes][eventoLocal];

  const cachesNuevas: CopiaDeLinea[][] = estado.caches.map((fila) => fila.map((copia) => ({ ...copia })));
  const memoriaNueva: (readonly [number, number])[] = [...estado.memoria];
  const ultimoEscritoNuevo: (readonly [number, number])[] = [...estado.ultimoEscrito];

  let mensajes = 0;
  let escuchas = 0;
  let transferencias = 0;
  let invalidaciones = 0;
  let escriturasMemoria = 0;
  let silenciosas = 0;
  let ciclosPaso = 4;
  let proveedor: number | 'memoria' | null = null;
  const invalidados: number[] = [];
  let escribioMemoria = false;
  let estadoDespues: EstadoDeLinea = reglaLocal.siguiente;
  let datosDeLinea: readonly [number, number] = copiaActual.palabras;
  let mensajeEfectivo: string | null = reglaLocal.mensaje;

  if (reglaLocal.mensaje === 'GetS' || reglaLocal.mensaje === 'GetM') {
    const peticion: MensajeDePeticion = reglaLocal.mensaje;
    const tablaEspionaje = TABLA_ESPIONAJE[protocolo];
    let otroTieneLinea = false;

    if (protocolo === 'directorio') {
      const entrada = estado.directorio[op.linea] ?? { estado: 'I', dueno: null, compartidores: [] };
      // 1 mensaje de petición del solicitante al directorio.
      mensajes += 1;
      if (entrada.estado === 'M' && entrada.dueno !== null && entrada.dueno !== op.nucleo) {
        const dueno = entrada.dueno;
        const copiaDueno = cachesNuevas[dueno]?.[op.linea];
        if (copiaDueno !== undefined) {
          const transDueno = tablaEspionaje[copiaDueno.estado][peticion];
          otroTieneLinea = true;
          escuchas += 1;
          // Fwd-GetS/Fwd-GetM del directorio al dueño + Data del dueño al solicitante.
          mensajes += 2;
          proveedor = dueno;
          datosDeLinea = copiaDueno.palabras;
          transferencias += 1;
          if (transDueno.escribeMemoria) {
            memoriaNueva[op.linea] = copiaDueno.palabras;
            escriturasMemoria += 1;
            escribioMemoria = true;
            mensajes += 1;
          }
          if (transDueno.invalida) {
            invalidaciones += 1;
            invalidados.push(dueno);
          }
          const filaDueno = cachesNuevas[dueno];
          if (filaDueno !== undefined) {
            filaDueno[op.linea] = {
              estado: transDueno.siguiente,
              palabras: transDueno.siguiente === 'I' ? palabrasVacias() : copiaDueno.palabras,
            };
          }
        }
      } else if (entrada.estado === 'S') {
        const otrosCompartidores = entrada.compartidores.filter((id) => id !== op.nucleo);
        otroTieneLinea = otrosCompartidores.length > 0;
        if (peticion === 'GetM') {
          // Inv dirigido solo a los compartidores + Inv-Ack de vuelta + respuesta del directorio.
          mensajes += otrosCompartidores.length * 2 + 1;
          escuchas += otrosCompartidores.length;
          for (const comp of otrosCompartidores) {
            invalidaciones += 1;
            invalidados.push(comp);
            const filaComp = cachesNuevas[comp];
            if (filaComp !== undefined) {
              filaComp[op.linea] = { estado: 'I', palabras: palabrasVacias() };
            }
          }
          if (estadoAntes === 'I') {
            datosDeLinea = memoriaNueva[op.linea] ?? palabrasVacias();
            proveedor = 'memoria';
            transferencias += 1;
          }
        } else {
          // GetS sobre S: el directorio entrega Data directamente.
          mensajes += 1;
          datosDeLinea = memoriaNueva[op.linea] ?? palabrasVacias();
          proveedor = 'memoria';
          transferencias += 1;
        }
      } else {
        // Directorio en I: entrega Data (exclusivo en GetS).
        mensajes += 1;
        datosDeLinea = memoriaNueva[op.linea] ?? palabrasVacias();
        proveedor = 'memoria';
        transferencias += 1;
      }
      ciclosPaso = proveedor === 'memoria' ? 100 : proveedor !== null ? 45 : 30;
    } else {
      // Protocolo en bus: difusión a todos los demás núcleos.
      mensajes += 1;
      escuchas += configuracion.nucleos - 1;
      for (let otro = 0; otro < configuracion.nucleos; otro += 1) {
        if (otro === op.nucleo) continue;
        const filaOtro = cachesNuevas[otro];
        const copiaOtro = filaOtro?.[op.linea];
        if (filaOtro === undefined || copiaOtro === undefined || copiaOtro.estado === 'I') continue;
        otroTieneLinea = true;
        const trans = tablaEspionaje[copiaOtro.estado][peticion];
        if (trans.entregaDato) {
          proveedor = otro;
          datosDeLinea = copiaOtro.palabras;
          transferencias += 1;
          mensajes += 1;
        }
        if (trans.escribeMemoria) {
          memoriaNueva[op.linea] = copiaOtro.palabras;
          escriturasMemoria += 1;
          escribioMemoria = true;
        }
        if (trans.invalida) {
          invalidaciones += 1;
          invalidados.push(otro);
        }
        filaOtro[op.linea] = {
          estado: trans.siguiente,
          palabras: trans.siguiente === 'I' ? palabrasVacias() : copiaOtro.palabras,
        };
      }
      if (proveedor === null && estadoAntes === 'I') {
        proveedor = 'memoria';
        datosDeLinea = memoriaNueva[op.linea] ?? palabrasVacias();
        transferencias += 1;
        mensajes += 1;
      }
      ciclosPaso = proveedor === 'memoria' ? 100 : proveedor !== null ? 40 : 25;
    }

    if (peticion === 'GetS' && !otroTieneLinea && reglaLocal.siguienteSiSolo !== undefined) {
      estadoDespues = reglaLocal.siguienteSiSolo;
    }
  } else if (reglaLocal.mensaje === 'PutM' || reglaLocal.mensaje === 'PutS') {
    mensajes += protocolo === 'directorio' ? 2 : 1;
    if (reglaLocal.escribeMemoria) {
      memoriaNueva[op.linea] = copiaActual.palabras;
      escriturasMemoria += 1;
      escribioMemoria = true;
      transferencias += 1;
    }
    ciclosPaso = reglaLocal.escribeMemoria ? 80 : 12;
  } else if (reglaLocal.silenciosa === true) {
    silenciosas += 1;
    ciclosPaso = 4;
  }

  let valorLeidoOEscrito = datosDeLinea[op.palabra];
  if (op.tipo === 'escribir' || op.tipo === 'incrementar') {
    const nuevoValor = op.tipo === 'incrementar' ? datosDeLinea[op.palabra] + 1 : op.valor;
    valorLeidoOEscrito = nuevoValor;
    datosDeLinea = reemplazarPalabra(datosDeLinea, op.palabra, nuevoValor);
    ultimoEscritoNuevo[op.linea] = reemplazarPalabra(
      ultimoEscritoNuevo[op.linea] ?? palabrasVacias(),
      op.palabra,
      nuevoValor,
    );
  } else if (op.tipo === 'expulsar') {
    datosDeLinea = palabrasVacias();
    if (estadoAntes === 'I') mensajeEfectivo = null;
  }

  const filaSolicitante = cachesNuevas[op.nucleo];
  if (filaSolicitante !== undefined) {
    filaSolicitante[op.linea] = { estado: estadoDespues, palabras: datosDeLinea };
  }

  const directorioNuevo = Array.from({ length: configuracion.lineas }, (_, l) =>
    recalcularDirectorio(cachesNuevas, l),
  );

  const resumenRed =
    mensajeEfectivo === null
      ? reglaLocal.silenciosa === true
        ? `N${op.nucleo}: E → M silencioso en línea ${op.linea}`
        : `N${op.nucleo}: acierto local (${estadoDespues}) en línea ${op.linea}`
      : `N${op.nucleo} emite ${mensajeEfectivo} por línea ${op.linea} (${estadoAntes} → ${estadoDespues})`;

  const siguiente: EstadoDeCoherencia = {
    pasoGuion: avanzarGuion ? estado.pasoGuion + 1 : estado.pasoGuion,
    ciclos: estado.ciclos + ciclosPaso,
    caches: cachesNuevas,
    memoria: memoriaNueva,
    ultimoEscrito: ultimoEscritoNuevo,
    directorio: directorioNuevo,
    cuentas: {
      operaciones: estado.cuentas.operaciones + 1,
      mensajesEnRed: estado.cuentas.mensajesEnRed + mensajes,
      escuchasDeBus: estado.cuentas.escuchasDeBus + escuchas,
      transferenciasDeLinea: estado.cuentas.transferenciasDeLinea + transferencias,
      invalidaciones: estado.cuentas.invalidaciones + invalidaciones,
      escriturasEnMemoria: estado.cuentas.escriturasEnMemoria + escriturasMemoria,
      transicionesSilenciosas: estado.cuentas.transicionesSilenciosas + silenciosas,
    },
    ultimoResumen: resumenRed,
    configuracion,
  };

  return {
    estado: siguiente,
    sucesos: [
      {
        tipo: 'transicion',
        nucleo: op.nucleo,
        operacion: op.tipo,
        linea: op.linea,
        palabra: op.palabra,
        valorLeidoOEscrito,
        estadoAntes,
        estadoDespues,
        mensaje: mensajeEfectivo,
        proveedor,
        invalidados,
        escribioMemoria,
        silenciosa: reglaLocal.silenciosa === true,
        ciclosDelPaso: ciclosPaso,
        piezas: piezasCambiadas(estado, siguiente),
      },
    ],
  };
}

function piezasDeNivelSuperior(estado: EstadoDeCoherencia): readonly string[] {
  return [
    ...Array.from({ length: estado.configuracion.nucleos }, (_, n) => `nucleo-${n}`),
    'red',
    'memoria',
    'tabla',
  ];
}

function examinar(estado: EstadoDeCoherencia, id: string): PiezaViva | null {
  const { configuracion } = estado;
  if (id === 'red') {
    const esDir = configuracion.protocolo === 'directorio';
    const entradasDir = estado.directorio
      .map(
        (d, l) =>
          `L${l}:${d.estado}${d.dueno !== null ? `(N${d.dueno})` : d.compartidores.length > 0 ? `(N${d.compartidores.join(',N')})` : ''}`,
      )
      .join(' · ');
    return {
      id,
      padre: null,
      nombre: esDir ? 'Red y directorio' : 'Bus de coherencia',
      valor: esDir
        ? `${estado.cuentas.mensajesEnRed} mensajes · ${entradasDir}`
        : `${estado.cuentas.mensajesEnRed} mensajes · ${estado.cuentas.invalidaciones} invalidaciones`,
      explicacion: `${NOMBRE_PROTOCOLO[configuracion.protocolo]}. ${estado.ultimoResumen}. Escuchas acumuladas: ${estado.cuentas.escuchasDeBus}.`,
      partes: [],
      relaciones: [
        {
          tipo: 'alimenta',
          hacia: 'memoria',
          explicacion: 'Envía peticiones de lectura y vuelcos de líneas modificadas a la memoria.',
        },
      ],
    };
  }

  if (id === 'tabla') {
    const estadosValidos = ESTADOS_DEL_PROTOCOLO[configuracion.protocolo].join(', ');
    return {
      id,
      padre: null,
      nombre: 'Tabla de transiciones',
      valor: `${NOMBRE_PROTOCOLO[configuracion.protocolo]} (${estadosValidos})`,
      explicacion: `Tabla de estados locales y de respuesta a peticiones ajenas usada por el motor para ${NOMBRE_PROTOCOLO[configuracion.protocolo]}.`,
      partes: [],
      relaciones: [
        {
          tipo: 'controla',
          hacia: 'red',
          explicacion: 'Define qué mensaje emite cada caché y cómo responden los demás núcleos.',
        },
      ],
    };
  }

  if (id === 'memoria') {
    return {
      id,
      padre: null,
      nombre: 'Memoria principal',
      valor: `${estado.cuentas.escriturasEnMemoria} escrituras · ${estado.cuentas.transferenciasDeLinea} transferencias`,
      explicacion: `Guarda ${configuracion.lineas} líneas de 64 bytes compartidas detrás de las cachés privadas.`,
      partes: Array.from({ length: configuracion.lineas }, (_, l) => `memoria/linea-${l}`),
      relaciones: [],
    };
  }

  const memLinea = /^memoria\/linea-(\d+)$/u.exec(id);
  if (memLinea !== null) {
    const l = Number(memLinea[1]);
    const palabras = estado.memoria[l];
    if (palabras === undefined) return null;
    const n0 = nombrePalabra(configuracion, l, 0);
    const n1 = nombrePalabra(configuracion, l, 1);
    return {
      id,
      padre: 'memoria',
      nombre: `Línea ${l} en memoria`,
      valor: `${n0}=${palabras[0]}, ${n1}=${palabras[1]}`,
      explicacion: `Contenido almacenado en la memoria principal para la línea ${l} (puede ir por detrás si algún núcleo la tiene en M u O).`,
      partes: [],
      relaciones: [],
    };
  }

  const nucMatch = /^nucleo-(\d+)$/u.exec(id);
  if (nucMatch !== null) {
    const n = Number(nucMatch[1]);
    const cache = estado.caches[n];
    if (cache === undefined) return null;
    const resumenEstados = cache.map((c, l) => `L${l}:${c.estado}`).join(' · ');
    return {
      id,
      padre: null,
      nombre: `Núcleo ${n}`,
      valor: resumenEstados,
      explicacion: `Caché privada L1 del núcleo ${n}, conectada a los demás núcleos por ${NOMBRE_PROTOCOLO[configuracion.protocolo]}.`,
      partes: Array.from({ length: configuracion.lineas }, (_, l) => `nucleo-${n}/linea-${l}`),
      relaciones: [
        {
          tipo: 'compite',
          hacia: 'red',
          explicacion: 'Emite y escucha mensajes de coherencia para mantener su caché al día.',
        },
      ],
    };
  }

  const linMatch = /^nucleo-(\d+)\/linea-(\d+)$/u.exec(id);
  if (linMatch !== null) {
    const n = Number(linMatch[1]);
    const l = Number(linMatch[2]);
    const copia = estado.caches[n]?.[l];
    if (copia === undefined) return null;
    return {
      id,
      padre: `nucleo-${n}`,
      nombre: `Línea ${l} del núcleo ${n}`,
      valor: NOMBRE_ESTADO[copia.estado],
      explicacion:
        copia.estado === 'I'
          ? `La línea ${l} no es válida en el núcleo ${n}: cualquier lectura o escritura necesitará pedirla.`
          : `La línea ${l} está en estado ${NOMBRE_ESTADO[copia.estado]} con sus dos campos de 8 bytes visibles.`,
      partes: [`nucleo-${n}/linea-${l}/palabra-0`, `nucleo-${n}/linea-${l}/palabra-1`],
      relaciones:
        copia.estado === 'I'
          ? []
          : [
              {
                tipo: 'copia',
                hacia: `memoria/linea-${l}`,
                explicacion: `Copia en caché de la línea ${l} de 64 bytes.`,
              },
            ],
    };
  }

  const palMatch = /^nucleo-(\d+)\/linea-(\d+)\/palabra-([01])$/u.exec(id);
  if (palMatch !== null) {
    const n = Number(palMatch[1]);
    const l = Number(palMatch[2]);
    const p: 0 | 1 = palMatch[3] === '0' ? 0 : 1;
    const copia = estado.caches[n]?.[l];
    if (copia === undefined) return null;
    const rotulo = nombrePalabra(configuracion, l, p);
    return {
      id,
      padre: `nucleo-${n}/linea-${l}`,
      nombre: `Campo ${rotulo} (N${n}, L${l})`,
      valor: copia.estado === 'I' ? 'Inválido' : `${rotulo} = ${copia.palabras[p]}`,
      explicacion:
        copia.estado === 'I'
          ? `Este campo forma parte de la línea ${l}, hoy inválida en el núcleo ${n}.`
          : `Valor visible de ${rotulo} dentro de la línea ${l} de 64 bytes en el núcleo ${n}.`,
      partes: [],
      relaciones: [],
    };
  }

  return null;
}

function narrar(suceso: SucesoDeCoherencia): Narracion {
  switch (suceso.tipo) {
    case 'transicion': {
      const accionTexto =
        suceso.operacion === 'leer'
          ? `lee el valor ${suceso.valorLeidoOEscrito}`
          : suceso.operacion === 'expulsar'
            ? 'expulsa la línea'
            : `escribe ${suceso.valorLeidoOEscrito}`;
      const redTexto = suceso.silenciosa
        ? 'en silencio (de E a M sin usar el bus)'
        : suceso.mensaje === null
          ? 'en local sin tráfico de red'
          : `emitiendo ${suceso.mensaje}${suceso.proveedor === 'memoria' ? ' con dato desde memoria' : suceso.proveedor !== null ? ` con dato entregado por el núcleo ${suceso.proveedor}` : ''}`;
      const invTexto =
        suceso.invalidados.length === 0
          ? ''
          : `, invalidando al núcleo ${suceso.invalidados.join(' y al núcleo ')}`;
      const memTexto = suceso.escribioMemoria ? ' y volcando la línea a memoria' : '';
      return {
        texto: `El núcleo ${suceso.nucleo} ${accionTexto} en la línea ${suceso.linea} (${suceso.estadoAntes} pasa a ${suceso.estadoDespues}) ${redTexto}${invTexto}${memTexto}.`,
        piezas: suceso.piezas,
      };
    }
    case 'guion-terminado':
      return { texto: 'El guion de la escena ya ha terminado.', piezas: [] };
    case 'operacion-invalida':
      return { texto: `La operación no procede: ${suceso.motivo}`, piezas: [] };
  }
}

export function cumpleSWMR(estado: EstadoDeCoherencia): boolean {
  for (let l = 0; l < estado.configuracion.lineas; l += 1) {
    let escritores = 0;
    let duenos = 0;
    let validos = 0;
    for (const cache of estado.caches) {
      const est = cache[l]?.estado;
      if (est === undefined) return false;
      if (est === 'M' || est === 'E') escritores += 1;
      if (est === 'M' || est === 'E' || est === 'O') duenos += 1;
      if (est !== 'I') validos += 1;
    }
    if (escritores > 1 || duenos > 1) return false;
    if (escritores === 1 && validos > 1) return false;
  }
  return true;
}

export function cumpleValorDeDatos(estado: EstadoDeCoherencia): boolean {
  for (let l = 0; l < estado.configuracion.lineas; l += 1) {
    const esperado = estado.ultimoEscrito[l];
    const mem = estado.memoria[l];
    if (esperado === undefined || mem === undefined) return false;
    let haySucio = false;
    for (const cache of estado.caches) {
      const copia = cache[l];
      if (copia === undefined) return false;
      if (copia.estado === 'M' || copia.estado === 'O') haySucio = true;
      if (copia.estado !== 'I') {
        if (copia.palabras[0] !== esperado[0] || copia.palabras[1] !== esperado[1]) return false;
      }
    }
    if (!haySucio && (mem[0] !== esperado[0] || mem[1] !== esperado[1])) return false;
  }
  return true;
}

export function cumpleDirectorio(estado: EstadoDeCoherencia): boolean {
  for (let l = 0; l < estado.configuracion.lineas; l += 1) {
    const esperada = recalcularDirectorio(estado.caches, l);
    const actual = estado.directorio[l];
    if (actual === undefined) return false;
    if (actual.estado !== esperada.estado || actual.dueno !== esperada.dueno) return false;
    if (actual.compartidores.length !== esperada.compartidores.length) return false;
    if (actual.compartidores.some((c, i) => c !== esperada.compartidores[i])) return false;
  }
  return true;
}

const invariantes: readonly Invariante<EstadoDeCoherencia>[] = [
  {
    nombre: 'el paso, el reloj y las cuentas de coherencia no son negativos',
    seCumple: ({ pasoGuion, ciclos, cuentas, configuracion, caches }) =>
      pasoGuion >= 0 &&
      pasoGuion <= configuracion.guion.length &&
      ciclos >= 0 &&
      cuentas.operaciones >= pasoGuion &&
      cuentas.mensajesEnRed >= 0 &&
      cuentas.invalidaciones >= 0 &&
      caches.length === configuracion.nucleos,
  },
  {
    nombre: 'un solo escritor o muchos lectores (SWMR)',
    seCumple: cumpleSWMR,
  },
  {
    nombre: 'quien lee ve siempre la última escritura',
    seCumple: cumpleValorDeDatos,
  },
  {
    nombre: 'el directorio refleja exactamente el estado de todas las cachés',
    seCumple: cumpleDirectorio,
  },
];

export const motorDeCoherencia: Motor<
  ConfiguracionDeCoherencia,
  EstadoDeCoherencia,
  AccionDeCoherencia,
  SucesoDeCoherencia
> = {
  id: 'lab02/coherencia',
  iniciar: (configuracion) => ({
    pasoGuion: 0,
    ciclos: 0,
    caches: Array.from({ length: configuracion.nucleos }, () =>
      Array.from({ length: configuracion.lineas }, () => ({
        estado: 'I' as const,
        palabras: palabrasVacias(),
      })),
    ),
    memoria: Array.from({ length: configuracion.lineas }, () => palabrasVacias()),
    ultimoEscrito: Array.from({ length: configuracion.lineas }, () => palabrasVacias()),
    directorio: crearDirectorioVacio(configuracion.lineas),
    cuentas: {
      operaciones: 0,
      mensajesEnRed: 0,
      escuchasDeBus: 0,
      transferenciasDeLinea: 0,
      invalidaciones: 0,
      escriturasEnMemoria: 0,
      transicionesSilenciosas: 0,
    },
    ultimoResumen: 'Todas las cachés empiezan vacías (I)',
    configuracion,
  }),
  reducir: (estado, accion) => {
    if (accion.tipo === 'ejecutar-guion') {
      const siguiente = estado.configuracion.guion[estado.pasoGuion];
      if (siguiente === undefined) return { estado, sucesos: [{ tipo: 'guion-terminado' }] };
      return aplicarOperacion(estado, siguiente, true);
    }
    const error = validarOperacion(estado.configuracion, accion.nucleo, accion.linea, accion.palabra);
    if (error !== null) return { estado, sucesos: [{ tipo: 'operacion-invalida', motivo: error }] };
    const palabra: 0 | 1 = accion.palabra === 0 ? 0 : 1;
    return aplicarOperacion(
      estado,
      {
        nucleo: accion.nucleo,
        tipo: accion.operacion,
        linea: accion.linea,
        palabra,
        valor: accion.valor,
      },
      false,
    );
  },
  siguiente: (estado) =>
    estado.pasoGuion < estado.configuracion.guion.length ? { tipo: 'ejecutar-guion' } : null,
  describir: (accion, estado) => {
    if (accion.tipo === 'ejecutar-guion') {
      const op = estado.configuracion.guion[estado.pasoGuion];
      if (op === undefined) return 'El guion ya ha terminado';
      const campo = nombrePalabra(estado.configuracion, op.linea, op.palabra);
      if (op.tipo === 'leer') return `El núcleo ${op.nucleo} lee ${campo} (línea ${op.linea})`;
      if (op.tipo === 'incrementar') return `El núcleo ${op.nucleo} incrementa ${campo} (línea ${op.linea})`;
      if (op.tipo === 'escribir') return `El núcleo ${op.nucleo} escribe ${op.valor} en ${campo}`;
      return `El núcleo ${op.nucleo} expulsa la línea ${op.linea}`;
    }
    return `Núcleo ${accion.nucleo}: ${accion.operacion} en línea ${accion.linea}, campo ${accion.palabra}`;
  },
  reloj: {
    momento: ({ ciclos }) => ciclos,
    describir: (ciclos) => `ciclo ${ciclos}`,
  },
  narrar,
  piezas: piezasDeNivelSuperior,
  examinar,
  invariantes,
};
