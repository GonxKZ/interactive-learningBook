/**
 * Motor de la mesa `coma-flotante` del laboratorio 1.
 *
 * Representa los tres campos de un número IEEE 754 (signo, exponente y fracción), la regla graduada
 * con su ventana y separación (ULP), el desarrollo paso a paso de suma, resta, multiplicación y
 * división, la suma de secuencias ingenua frente a Kahan y el recorrido de los 256 patrones de 8 bits.
 * Todo se calcula con `BigInt` en `comun/flotante.ts`, sin usar nunca el `number` de JavaScript.
 */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { Motor, PiezaViva, Transicion } from '#dominio/laboratorios/nucleo/motor.ts';
import { binarioAgrupado, decimal, hexadecimal, mascara, patronDe } from '../comun/bits.ts';
import {
  FORMATOS_FLOTANTE,
  codificarDecimal,
  compararFlotantes,
  decimalExacto,
  decodificarFlotante,
  dividirFlotantes,
  errorDecimal,
  multiplicarFlotantes,
  operarConPasos,
  restarFlotantes,
  siguienteRepresentable,
  sumarFlotantes,
  ulpDe,
  type FormatoFlotante,
  type IdFormatoFlotante,
  type ModoDeRedondeo,
  type OperacionFlotante,
} from '../comun/flotante.ts';
import { piezasCambiadas } from '../comun/piezas.ts';

export type ModoOperacionFlotante = 'aritmetica' | 'secuencia' | 'recorrer-formato';
export type AlgoritmoDeSuma = 'ingenua' | 'kahan';

export interface ConfiguracionDeFlotante {
  readonly formato: IdFormatoFlotante;
  readonly modoOperacion: ModoOperacionFlotante;
  readonly operacion: OperacionFlotante;
  readonly redondeo: ModoDeRedondeo;
  readonly subnormales: boolean;
  readonly a: bigint;
  readonly b: bigint;
  readonly textoOriginalA?: string;
  readonly textoOriginalB?: string;
  readonly algoritmo?: AlgoritmoDeSuma;
  readonly sumandos?: readonly bigint[];
  /** Cuántos vecinos se recorren en `recorrer-formato`. */
  readonly pasosDeRecorrido?: number;
}

export interface EstadoDeFlotante {
  readonly formato: IdFormatoFlotante;
  readonly modoOperacion: ModoOperacionFlotante;
  readonly operacion: OperacionFlotante;
  readonly redondeo: ModoDeRedondeo;
  readonly subnormales: boolean;
  readonly a: bigint;
  readonly b: bigint;
  readonly textoOriginalA: string | null;
  readonly textoOriginalB: string | null;
  readonly algoritmo: AlgoritmoDeSuma;
  readonly sumandos: readonly bigint[];
  readonly pasosDeRecorrido: number;
  readonly pasoActual: number;
  readonly totalPasos: number;
  readonly etapaActual: string;
  readonly acumulador: bigint;
  readonly compensacion: bigint;
  readonly resultado: bigint | null;
  readonly terminado: boolean;
}

export type AccionDeFlotante =
  | { readonly tipo: 'paso' }
  | { readonly tipo: 'completar' }
  | { readonly tipo: 'reiniciar' }
  | { readonly tipo: 'alternar-bit'; readonly operando: 'a' | 'b'; readonly posicion: number }
  | { readonly tipo: 'escribir-decimal'; readonly operando: 'a' | 'b'; readonly texto: string }
  | { readonly tipo: 'cambiar-redondeo'; readonly redondeo: ModoDeRedondeo }
  | { readonly tipo: 'cambiar-formato'; readonly formato: IdFormatoFlotante }
  | { readonly tipo: 'cambiar-operacion'; readonly operacion: OperacionFlotante }
  | { readonly tipo: 'alternar-subnormales' }
  | { readonly tipo: 'vecino'; readonly operando: 'a' | 'b'; readonly direccion: 1 | -1 };

export type SucesoDeFlotante = (
  | {
      readonly tipo: 'etapa-aritmetica';
      readonly paso: number;
      readonly total: number;
      readonly titulo: string;
      readonly detalle: string;
    }
  | {
      readonly tipo: 'paso-secuencia';
      readonly indice: number;
      readonly total: number;
      readonly algoritmo: AlgoritmoDeSuma;
      readonly sumando: bigint;
      readonly acumulador: bigint;
      readonly compensacion: bigint;
      readonly formato: IdFormatoFlotante;
    }
  | {
      readonly tipo: 'paso-recorrido';
      readonly paso: number;
      readonly total: number;
      readonly patron: bigint;
      readonly formato: IdFormatoFlotante;
    }
  | {
      readonly tipo: 'operacion-completada';
      readonly formato: IdFormatoFlotante;
      readonly resultado: bigint;
    }
  | {
      readonly tipo: 'bit-alternado';
      readonly operando: 'a' | 'b';
      readonly posicion: number;
      readonly patron: bigint;
      readonly formato: IdFormatoFlotante;
    }
  | {
      readonly tipo: 'decimal-escrito';
      readonly operando: 'a' | 'b';
      readonly texto: string;
      readonly patron: bigint;
      readonly formato: IdFormatoFlotante;
    }
  | { readonly tipo: 'redondeo-cambiado'; readonly redondeo: ModoDeRedondeo }
  | { readonly tipo: 'formato-cambiado'; readonly formato: IdFormatoFlotante }
  | { readonly tipo: 'operacion-cambiada'; readonly operacion: OperacionFlotante }
  | { readonly tipo: 'subnormales-cambiados'; readonly subnormales: boolean }
  | {
      readonly tipo: 'vecino-elegido';
      readonly operando: 'a' | 'b';
      readonly direccion: 1 | -1;
      readonly patron: bigint;
      readonly formato: IdFormatoFlotante;
    }
  | { readonly tipo: 'reiniciado' }
  | { readonly tipo: 'accion-no-procede'; readonly motivo: string }
) & { readonly piezas?: readonly IdPieza[] };

const NOMBRES_REDONDEO: Readonly<Record<ModoDeRedondeo, string>> = {
  'mas-cercano-par': 'al más cercano (empate a par)',
  'hacia-cero': 'hacia cero',
  'hacia-mas-infinito': 'hacia +∞',
  'hacia-menos-infinito': 'hacia −∞',
};

const NOMBRES_OPERACION: Readonly<Record<OperacionFlotante, string>> = {
  sumar: 'Suma (+)',
  restar: 'Resta (−)',
  multiplicar: 'Multiplicación (×)',
  dividir: 'División (÷)',
};

const PIEZAS_RAIZ: readonly IdPieza[] = ['operando-a', 'operando-b', 'regla', 'unidad-flotante', 'resultado'];

function hexDePatron(formato: FormatoFlotante, patron: bigint): string {
  return hexadecimal(patron, formato.anchura);
}

function resumenCorto(formato: FormatoFlotante, patron: bigint): string {
  const texto = decimalExacto(formato, patron);
  return texto.length > 28 ? `${texto.slice(0, 26)}…` : texto;
}

function crearEstadoInicial(config: ConfiguracionDeFlotante): EstadoDeFlotante {
  const fmt = FORMATOS_FLOTANTE[config.formato];
  const a = patronDe(config.a, fmt.anchura);
  const b = patronDe(config.b, fmt.anchura);
  const algoritmo = config.algoritmo ?? 'ingenua';
  const sumandos = (config.sumandos ?? [a, b]).map((x) => patronDe(x, fmt.anchura));
  const pasosDeRecorrido = config.pasosDeRecorrido ?? 8;

  let totalPasos: number;
  if (config.modoOperacion === 'aritmetica') {
    totalPasos = operarConPasos(fmt, config.operacion, a, b, config.redondeo, config.subnormales).pasos
      .length;
  } else if (config.modoOperacion === 'secuencia') {
    totalPasos = sumandos.length;
  } else {
    totalPasos = pasosDeRecorrido;
  }

  return {
    formato: config.formato,
    modoOperacion: config.modoOperacion,
    operacion: config.operacion,
    redondeo: config.redondeo,
    subnormales: config.subnormales,
    a,
    b,
    textoOriginalA: config.textoOriginalA ?? null,
    textoOriginalB: config.textoOriginalB ?? null,
    algoritmo,
    sumandos,
    pasosDeRecorrido,
    pasoActual: 0,
    totalPasos,
    etapaActual: 'Preparado para el primer paso',
    acumulador: 0n,
    compensacion: 0n,
    resultado: config.modoOperacion === 'recorrer-formato' ? a : null,
    terminado: totalPasos === 0,
  };
}

function avanzarPaso(estado: EstadoDeFlotante): Transicion<EstadoDeFlotante, SucesoDeFlotante> {
  if (estado.terminado) {
    return {
      estado,
      sucesos: [
        {
          tipo: 'accion-no-procede',
          motivo: 'La operación ya ha terminado: cambia un bit, escribe un decimal o reinicia.',
        },
      ],
    };
  }

  const fmt = FORMATOS_FLOTANTE[estado.formato];

  if (estado.modoOperacion === 'aritmetica') {
    const traza = operarConPasos(
      fmt,
      estado.operacion,
      estado.a,
      estado.b,
      estado.redondeo,
      estado.subnormales,
    );
    const indice = estado.pasoActual;
    const paso = traza.pasos[indice];
    const siguientePaso = indice + 1;
    const terminado = siguientePaso >= traza.pasos.length;
    const siguiente: EstadoDeFlotante = {
      ...estado,
      pasoActual: siguientePaso,
      totalPasos: traza.pasos.length,
      etapaActual: paso?.titulo ?? 'Operación completada',
      resultado: terminado ? traza.resultado : estado.resultado,
      terminado,
    };
    return {
      estado: siguiente,
      sucesos: [
        {
          tipo: 'etapa-aritmetica',
          paso: siguientePaso,
          total: traza.pasos.length,
          titulo: paso?.titulo ?? 'Completar',
          detalle: paso?.detalle ?? `Resultado final: ${decimalExacto(fmt, traza.resultado)}.`,
        },
      ],
    };
  }

  if (estado.modoOperacion === 'secuencia') {
    const indice = estado.pasoActual;
    const x = estado.sumandos[indice] ?? 0n;
    let acumulador: bigint;
    let compensacion = estado.compensacion;
    if (estado.algoritmo === 'ingenua') {
      acumulador = sumarFlotantes(fmt, estado.acumulador, x, estado.redondeo, estado.subnormales);
    } else {
      const y = restarFlotantes(fmt, x, compensacion, estado.redondeo, estado.subnormales);
      const t = sumarFlotantes(fmt, estado.acumulador, y, estado.redondeo, estado.subnormales);
      const recuperado = restarFlotantes(fmt, t, estado.acumulador, estado.redondeo, estado.subnormales);
      compensacion = restarFlotantes(fmt, recuperado, y, estado.redondeo, estado.subnormales);
      acumulador = t;
    }
    const siguientePaso = indice + 1;
    const terminado = siguientePaso >= estado.sumandos.length;
    const siguiente: EstadoDeFlotante = {
      ...estado,
      pasoActual: siguientePaso,
      etapaActual: `Sumando ${siguientePaso} de ${estado.sumandos.length} (${estado.algoritmo})`,
      acumulador,
      compensacion,
      resultado: acumulador,
      terminado,
    };
    return {
      estado: siguiente,
      sucesos: [
        {
          tipo: 'paso-secuencia',
          indice: siguientePaso,
          total: estado.sumandos.length,
          algoritmo: estado.algoritmo,
          sumando: x,
          acumulador,
          compensacion,
          formato: estado.formato,
        },
      ],
    };
  }

  // Modo `recorrer-formato`: salta al siguiente representable en la regla.
  const base = estado.resultado ?? estado.a;
  const nuevo = siguienteRepresentable(fmt, base, 1);
  const siguientePaso = estado.pasoActual + 1;
  const terminado = siguientePaso >= estado.pasosDeRecorrido;
  const siguiente: EstadoDeFlotante = {
    ...estado,
    pasoActual: siguientePaso,
    etapaActual: `Paso ${siguientePaso} de ${estado.pasosDeRecorrido} en la regla`,
    resultado: nuevo,
    terminado,
  };
  return {
    estado: siguiente,
    sucesos: [
      {
        tipo: 'paso-recorrido',
        paso: siguientePaso,
        total: estado.pasosDeRecorrido,
        patron: nuevo,
        formato: estado.formato,
      },
    ],
  };
}

function reiniciarCon(estado: EstadoDeFlotante, cambios: Partial<ConfiguracionDeFlotante>): EstadoDeFlotante {
  return crearEstadoInicial({
    formato: cambios.formato ?? estado.formato,
    modoOperacion: cambios.modoOperacion ?? estado.modoOperacion,
    operacion: cambios.operacion ?? estado.operacion,
    redondeo: cambios.redondeo ?? estado.redondeo,
    subnormales: cambios.subnormales ?? estado.subnormales,
    a: cambios.a ?? estado.a,
    b: cambios.b ?? estado.b,
    ...(cambios.textoOriginalA !== undefined
      ? { textoOriginalA: cambios.textoOriginalA }
      : estado.textoOriginalA !== null
        ? { textoOriginalA: estado.textoOriginalA }
        : {}),
    ...(cambios.textoOriginalB !== undefined
      ? { textoOriginalB: cambios.textoOriginalB }
      : estado.textoOriginalB !== null
        ? { textoOriginalB: estado.textoOriginalB }
        : {}),
    algoritmo: cambios.algoritmo ?? estado.algoritmo,
    sumandos: cambios.sumandos ?? estado.sumandos,
    pasosDeRecorrido: cambios.pasosDeRecorrido ?? estado.pasosDeRecorrido,
  });
}

function reducirInterno(
  estado: EstadoDeFlotante,
  accion: AccionDeFlotante,
): Transicion<EstadoDeFlotante, SucesoDeFlotante> {
  const fmt = FORMATOS_FLOTANTE[estado.formato];
  switch (accion.tipo) {
    case 'paso':
      return avanzarPaso(estado);
    case 'completar': {
      if (estado.terminado) {
        return {
          estado,
          sucesos: [{ tipo: 'accion-no-procede', motivo: 'La operación ya ha terminado: no quedan pasos.' }],
        };
      }
      let actual = estado;
      while (!actual.terminado) actual = avanzarPaso(actual).estado;
      return {
        estado: actual,
        sucesos: [
          {
            tipo: 'operacion-completada',
            formato: actual.formato,
            resultado: actual.resultado ?? 0n,
          },
        ],
      };
    }
    case 'reiniciar': {
      const reiniciado = reiniciarCon(estado, {});
      return { estado: reiniciado, sucesos: [{ tipo: 'reiniciado' }] };
    }
    case 'alternar-bit': {
      const { operando, posicion } = accion;
      if (!Number.isInteger(posicion) || posicion < 0 || posicion >= fmt.anchura) {
        return {
          estado,
          sucesos: [
            {
              tipo: 'accion-no-procede',
              motivo: `La posición ${posicion} queda fuera de los bits 0 a ${fmt.anchura - 1} de ${fmt.nombre}.`,
            },
          ],
        };
      }
      const actual = operando === 'a' ? estado.a : estado.b;
      const patron = actual ^ (1n << BigInt(posicion));
      const siguiente = crearEstadoInicial({
        formato: estado.formato,
        modoOperacion: 'aritmetica',
        operacion: estado.operacion,
        redondeo: estado.redondeo,
        subnormales: estado.subnormales,
        a: operando === 'a' ? patron : estado.a,
        b: operando === 'b' ? patron : estado.b,
        ...(operando === 'a'
          ? {}
          : estado.textoOriginalA !== null
            ? { textoOriginalA: estado.textoOriginalA }
            : {}),
        ...(operando === 'b'
          ? {}
          : estado.textoOriginalB !== null
            ? { textoOriginalB: estado.textoOriginalB }
            : {}),
      });
      return {
        estado: siguiente,
        sucesos: [{ tipo: 'bit-alternado', operando, posicion, patron, formato: estado.formato }],
      };
    }
    case 'escribir-decimal': {
      const patron = codificarDecimal(fmt, accion.texto, estado.redondeo, estado.subnormales);
      const limpio = accion.texto.trim().replaceAll('`', '');
      if (patron === null) {
        return {
          estado,
          sucesos: [
            {
              tipo: 'accion-no-procede',
              motivo:
                limpio === ''
                  ? 'El texto está vacío: escribe un número decimal, +inf, −inf o nan.'
                  : `\`${limpio}\` no es un número decimal válido.`,
            },
          ],
        };
      }
      const siguiente = crearEstadoInicial({
        formato: estado.formato,
        modoOperacion: 'aritmetica',
        operacion: estado.operacion,
        redondeo: estado.redondeo,
        subnormales: estado.subnormales,
        a: accion.operando === 'a' ? patron : estado.a,
        b: accion.operando === 'b' ? patron : estado.b,
        ...(accion.operando === 'a'
          ? { textoOriginalA: limpio }
          : estado.textoOriginalA !== null
            ? { textoOriginalA: estado.textoOriginalA }
            : {}),
        ...(accion.operando === 'b'
          ? { textoOriginalB: limpio }
          : estado.textoOriginalB !== null
            ? { textoOriginalB: estado.textoOriginalB }
            : {}),
      });
      return {
        estado: siguiente,
        sucesos: [
          {
            tipo: 'decimal-escrito',
            operando: accion.operando,
            texto: limpio,
            patron,
            formato: estado.formato,
          },
        ],
      };
    }
    case 'cambiar-redondeo': {
      const siguiente = reiniciarCon(estado, { redondeo: accion.redondeo });
      return { estado: siguiente, sucesos: [{ tipo: 'redondeo-cambiado', redondeo: accion.redondeo }] };
    }
    case 'cambiar-formato': {
      const nuevoFmt = FORMATOS_FLOTANTE[accion.formato];
      const textoA = estado.textoOriginalA ?? decimalExacto(fmt, estado.a);
      const textoB = estado.textoOriginalB ?? decimalExacto(fmt, estado.b);
      const nuevaA = codificarDecimal(nuevoFmt, textoA, estado.redondeo, estado.subnormales) ?? 0n;
      const nuevaB = codificarDecimal(nuevoFmt, textoB, estado.redondeo, estado.subnormales) ?? 0n;
      const siguiente = crearEstadoInicial({
        formato: accion.formato,
        modoOperacion: 'aritmetica',
        operacion: estado.operacion,
        redondeo: estado.redondeo,
        subnormales: estado.subnormales,
        a: nuevaA,
        b: nuevaB,
        ...(estado.textoOriginalA !== null ? { textoOriginalA: estado.textoOriginalA } : {}),
        ...(estado.textoOriginalB !== null ? { textoOriginalB: estado.textoOriginalB } : {}),
      });
      return { estado: siguiente, sucesos: [{ tipo: 'formato-cambiado', formato: accion.formato }] };
    }
    case 'cambiar-operacion': {
      const siguiente = crearEstadoInicial({
        formato: estado.formato,
        modoOperacion: 'aritmetica',
        operacion: accion.operacion,
        redondeo: estado.redondeo,
        subnormales: estado.subnormales,
        a: estado.a,
        b: estado.b,
        ...(estado.textoOriginalA !== null ? { textoOriginalA: estado.textoOriginalA } : {}),
        ...(estado.textoOriginalB !== null ? { textoOriginalB: estado.textoOriginalB } : {}),
      });
      return { estado: siguiente, sucesos: [{ tipo: 'operacion-cambiada', operacion: accion.operacion }] };
    }
    case 'alternar-subnormales': {
      const subnormales = !estado.subnormales;
      const siguiente = reiniciarCon(estado, { subnormales });
      return { estado: siguiente, sucesos: [{ tipo: 'subnormales-cambiados', subnormales }] };
    }
    case 'vecino': {
      const actual = accion.operando === 'a' ? estado.a : estado.b;
      const vecino = siguienteRepresentable(fmt, actual, accion.direccion);
      const siguiente = crearEstadoInicial({
        formato: estado.formato,
        modoOperacion: 'aritmetica',
        operacion: estado.operacion,
        redondeo: estado.redondeo,
        subnormales: estado.subnormales,
        a: accion.operando === 'a' ? vecino : estado.a,
        b: accion.operando === 'b' ? vecino : estado.b,
      });
      return {
        estado: siguiente,
        sucesos: [
          {
            tipo: 'vecino-elegido',
            operando: accion.operando,
            direccion: accion.direccion,
            patron: vecino,
            formato: estado.formato,
          },
        ],
      };
    }
  }
}

function adjuntarPiezas(
  antes: EstadoDeFlotante,
  transicion: Transicion<EstadoDeFlotante, SucesoDeFlotante>,
): Transicion<EstadoDeFlotante, SucesoDeFlotante> {
  if (antes === transicion.estado) return transicion;
  const piezas = piezasCambiadas(antes, transicion.estado, () => PIEZAS_RAIZ, examinar);
  if (piezas.length === 0) return transicion;
  const ultimo = transicion.sucesos.length - 1;
  return {
    estado: transicion.estado,
    sucesos: transicion.sucesos.map((suceso, i) => (i === ultimo ? { ...suceso, piezas } : suceso)),
  };
}

function reducir(
  estado: EstadoDeFlotante,
  accion: AccionDeFlotante,
): Transicion<EstadoDeFlotante, SucesoDeFlotante> {
  return adjuntarPiezas(estado, reducirInterno(estado, accion));
}

function describir(accion: AccionDeFlotante, estado: EstadoDeFlotante): string {
  switch (accion.tipo) {
    case 'paso':
      if (estado.modoOperacion === 'secuencia') {
        return `Sumar el término ${estado.pasoActual + 1} de ${estado.totalPasos}`;
      }
      if (estado.modoOperacion === 'recorrer-formato') {
        return `Avanzar al siguiente número representable (${estado.pasoActual + 1} de ${estado.totalPasos})`;
      }
      return `Avanzar a la etapa ${estado.pasoActual + 1} de ${estado.totalPasos}`;
    case 'completar':
      return 'Completar todos los pasos pendientes';
    case 'reiniciar':
      return 'Reiniciar la operación actual';
    case 'alternar-bit':
      return `Invertir el bit ${accion.posicion} del operando ${accion.operando.toUpperCase()}`;
    case 'escribir-decimal': {
      const limpio = accion.texto.trim().replaceAll('`', '');
      return limpio === ''
        ? `Intentar escribir un texto vacío en ${accion.operando.toUpperCase()}`
        : `Escribir \`${limpio}\` en el operando ${accion.operando.toUpperCase()}`;
    }
    case 'cambiar-redondeo':
      return `Cambiar el redondeo a ${NOMBRES_REDONDEO[accion.redondeo]}`;
    case 'cambiar-formato':
      return `Cambiar el formato a ${FORMATOS_FLOTANTE[accion.formato].nombre}`;
    case 'cambiar-operacion':
      return `Cambiar la operación a ${NOMBRES_OPERACION[accion.operacion]}`;
    case 'alternar-subnormales':
      return estado.subnormales
        ? 'Desactivar subnormales (volcado a cero)'
        : 'Activar subnormales (desbordamiento gradual)';
    case 'vecino':
      return `Mover ${accion.operando.toUpperCase()} al flotante ${accion.direccion === 1 ? 'siguiente' : 'anterior'}`;
  }
}

function textoDeSuceso(suceso: SucesoDeFlotante): string {
  switch (suceso.tipo) {
    case 'etapa-aritmetica':
      return `Etapa ${suceso.paso} de ${suceso.total} (${suceso.titulo}): ${suceso.detalle}`;
    case 'paso-secuencia': {
      const fmt = FORMATOS_FLOTANTE[suceso.formato];
      const extra =
        suceso.algoritmo === 'kahan'
          ? ` con compensación c = \`${resumenCorto(fmt, suceso.compensacion)}\``
          : '';
      return `Término ${suceso.indice} de ${suceso.total} (${suceso.algoritmo}): al añadir \`${resumenCorto(fmt, suceso.sumando)}\`, el acumulador queda en \`${resumenCorto(fmt, suceso.acumulador)}\`${extra}.`;
    }
    case 'paso-recorrido': {
      const fmt = FORMATOS_FLOTANTE[suceso.formato];
      return `Paso ${suceso.paso} de ${suceso.total}: el patrón \`${hexDePatron(fmt, suceso.patron)}\` vale \`${decimalExacto(fmt, suceso.patron)}\` (ULP = ${ulpDe(fmt, suceso.patron)}).`;
    }
    case 'operacion-completada': {
      const fmt = FORMATOS_FLOTANTE[suceso.formato];
      return `La operación termina en \`${hexDePatron(fmt, suceso.resultado)}\`, cuyo valor exacto es \`${resumenCorto(fmt, suceso.resultado)}\`.`;
    }
    case 'bit-alternado': {
      const fmt = FORMATOS_FLOTANTE[suceso.formato];
      return `Al cambiar el bit ${suceso.posicion} de ${suceso.operando.toUpperCase()}, el patrón pasa a \`${hexDePatron(fmt, suceso.patron)}\` (\`${resumenCorto(fmt, suceso.patron)}\`).`;
    }
    case 'decimal-escrito': {
      const fmt = FORMATOS_FLOTANTE[suceso.formato];
      const err = errorDecimal(fmt, suceso.texto, suceso.patron);
      const notaError =
        err === null ? '' : err === '0' ? ' sin error de representación' : ` (se mueve ${err})`;
      return `En ${suceso.operando.toUpperCase()}, \`${suceso.texto}\` se guarda como \`${hexDePatron(fmt, suceso.patron)}\` (\`${resumenCorto(fmt, suceso.patron)}\`)${notaError}.`;
    }
    case 'redondeo-cambiado':
      return `El modo de redondeo cambia a ${NOMBRES_REDONDEO[suceso.redondeo]} y la operación se reinicia.`;
    case 'formato-cambiado':
      return `La mesa cambia al formato ${FORMATOS_FLOTANTE[suceso.formato].nombre} y vuelve a codificar los operandos.`;
    case 'operacion-cambiada':
      return `La operación cambia a ${NOMBRES_OPERACION[suceso.operacion]}.`;
    case 'subnormales-cambiados':
      return suceso.subnormales
        ? 'Se activan los subnormales (desbordamiento gradual de IEEE 754).'
        : 'Se desactivan los subnormales (volcado a cero: los resultados menores que el mínimo normal pasan a cero).';
    case 'vecino-elegido': {
      const fmt = FORMATOS_FLOTANTE[suceso.formato];
      return `${suceso.operando.toUpperCase()} salta al representable ${suceso.direccion === 1 ? 'siguiente' : 'anterior'}: \`${hexDePatron(fmt, suceso.patron)}\` (\`${resumenCorto(fmt, suceso.patron)}\`).`;
    }
    case 'reiniciado':
      return 'La operación vuelve al paso 0 con los mismos operandos.';
    case 'accion-no-procede':
      return suceso.motivo;
  }
}

function narrar(suceso: SucesoDeFlotante): { readonly texto: string; readonly piezas?: readonly IdPieza[] } {
  const texto = textoDeSuceso(suceso);
  return suceso.piezas === undefined ? { texto } : { texto, piezas: suceso.piezas };
}

function examinarCamposDeFlotante(
  prefijo: 'operando-a' | 'operando-b' | 'resultado',
  etiqueta: string,
  fmt: FormatoFlotante,
  patron: bigint | null,
  textoOriginal: string | null,
  campo?: 'signo' | 'exponente' | 'fraccion',
): PiezaViva {
  if (patron === null) {
    if (campo === undefined) {
      return {
        id: prefijo,
        padre: null,
        nombre: etiqueta,
        valor: 'Pendiente',
        explicacion: 'El resultado aparece cuando concluyen las etapas de la operación.',
        partes: [`${prefijo}/signo`, `${prefijo}/exponente`, `${prefijo}/fraccion`],
        relaciones: [],
      };
    }
    const nombreCampo = campo === 'signo' ? 'Signo' : campo === 'exponente' ? 'Exponente' : 'Fracción';
    return {
      id: `${prefijo}/${campo}`,
      padre: prefijo,
      nombre: `${nombreCampo} de ${etiqueta}`,
      valor: 'Pendiente',
      explicacion: 'Se rellena al empaquetar el resultado final.',
      partes: [],
      relaciones: [],
    };
  }

  const dec = decodificarFlotante(fmt, patron);
  const exacto = decimalExacto(fmt, patron);
  const corto = resumenCorto(fmt, patron);

  if (campo === undefined) {
    const err = textoOriginal === null ? null : errorDecimal(fmt, textoOriginal, patron);
    const notaErr =
      err === null
        ? ''
        : err === '0'
          ? ` Representa exactamente \`${textoOriginal ?? ''}\`.`
          : ` Al guardar \`${textoOriginal ?? ''}\`, se desplaza ${err}.`;
    const notaNan =
      dec.clase === 'nan'
        ? ` Es \`${dec.nanSenalizador ? 'sNaN' : 'qNaN'}\` con carga \`0x${dec.cargaNan.toString(16).toUpperCase()}\`, y \`x == x\` vale falso.`
        : '';
    return {
      id: prefijo,
      padre: null,
      nombre: etiqueta,
      valor: `${corto} (\`${hexDePatron(fmt, patron)}\`)`,
      explicacion: `Patrón de ${fmt.anchura} bits en ${fmt.nombre} (${dec.clase}): valor exacto \`${exacto}\`.${notaErr}${notaNan}`,
      partes: [`${prefijo}/signo`, `${prefijo}/exponente`, `${prefijo}/fraccion`],
      relaciones:
        prefijo === 'resultado'
          ? [
              {
                tipo: 'equivale',
                hacia: 'regla',
                explicacion: 'Sitúa el resultado en su ventana y muestra sus dos vecinos en la regla.',
              },
            ]
          : [
              {
                tipo: 'alimenta',
                hacia: 'unidad-flotante',
                explicacion:
                  'Entrega sus tres campos (signo, exponente y fracción) a la unidad de coma flotante.',
              },
            ],
    };
  }

  if (campo === 'signo') {
    return {
      id: `${prefijo}/signo`,
      padre: prefijo,
      nombre: `Signo de ${etiqueta}`,
      valor: String(dec.signo),
      explicacion:
        dec.signo === 1
          ? 'Bit de signo en 1: número negativo (o −0, −∞ o `NaN` con signo negativo).'
          : 'Bit de signo en 0: número no negativo.',
      partes: [],
      relaciones: [],
    };
  }

  if (campo === 'exponente') {
    const bitsExp = dec.exponenteBruto.toString(2).padStart(fmt.bitsExponente, '0');
    const expTexto =
      dec.clase === 'normal'
        ? `sin sesgo vale ${dec.exponenteBruto} − ${fmt.sesgo} = ${dec.exponenteReal ?? 0} (ventana \`[2^${dec.exponenteReal ?? 0}, 2^${(dec.exponenteReal ?? 0) + 1})\`)`
        : dec.clase === 'subnormal'
          ? `todos ceros con fracción distinta de cero: subnormal con exponente fijo ${fmt.eMin} y bit oculto 0`
          : dec.clase === 'cero'
            ? 'todos ceros con fracción cero: representa ±0'
            : `todos unos (${fmt.expMax}): reservado para ±∞ y \`NaN\``;
    return {
      id: `${prefijo}/exponente`,
      padre: prefijo,
      nombre: `Exponente de ${etiqueta}`,
      valor: `${dec.exponenteBruto} (\`${bitsExp}\`)`,
      explicacion: `Campo de ${fmt.bitsExponente} bits con sesgo ${fmt.sesgo}: ${expTexto}.`,
      partes: [],
      relaciones: [],
    };
  }

  const bitsFrac = binarioAgrupado(dec.fraccion, fmt.bitsFraccion);
  return {
    id: `${prefijo}/fraccion`,
    padre: prefijo,
    nombre: `Fracción de ${etiqueta}`,
    valor: `\`${bitsFrac}\` (bit oculto ${dec.bitOculto})`,
    explicacion: `Campo de ${fmt.bitsFraccion} bits: junto al bit oculto ${dec.bitOculto} forma un significando de ${fmt.precision} bits.`,
    partes: [],
    relaciones: [],
  };
}

function examinar(estado: EstadoDeFlotante, id: IdPieza): PiezaViva | null {
  const fmt = FORMATOS_FLOTANTE[estado.formato];

  if (id === 'operando-a') {
    return examinarCamposDeFlotante('operando-a', 'Operando A', fmt, estado.a, estado.textoOriginalA);
  }
  if (id === 'operando-a/signo') {
    return examinarCamposDeFlotante(
      'operando-a',
      'Operando A',
      fmt,
      estado.a,
      estado.textoOriginalA,
      'signo',
    );
  }
  if (id === 'operando-a/exponente') {
    return examinarCamposDeFlotante(
      'operando-a',
      'Operando A',
      fmt,
      estado.a,
      estado.textoOriginalA,
      'exponente',
    );
  }
  if (id === 'operando-a/fraccion') {
    return examinarCamposDeFlotante(
      'operando-a',
      'Operando A',
      fmt,
      estado.a,
      estado.textoOriginalA,
      'fraccion',
    );
  }

  if (id === 'operando-b') {
    return examinarCamposDeFlotante('operando-b', 'Operando B', fmt, estado.b, estado.textoOriginalB);
  }
  if (id === 'operando-b/signo') {
    return examinarCamposDeFlotante(
      'operando-b',
      'Operando B',
      fmt,
      estado.b,
      estado.textoOriginalB,
      'signo',
    );
  }
  if (id === 'operando-b/exponente') {
    return examinarCamposDeFlotante(
      'operando-b',
      'Operando B',
      fmt,
      estado.b,
      estado.textoOriginalB,
      'exponente',
    );
  }
  if (id === 'operando-b/fraccion') {
    return examinarCamposDeFlotante(
      'operando-b',
      'Operando B',
      fmt,
      estado.b,
      estado.textoOriginalB,
      'fraccion',
    );
  }

  if (id === 'resultado') {
    return examinarCamposDeFlotante('resultado', 'Resultado', fmt, estado.resultado, null);
  }
  if (id === 'resultado/signo') {
    return examinarCamposDeFlotante('resultado', 'Resultado', fmt, estado.resultado, null, 'signo');
  }
  if (id === 'resultado/exponente') {
    return examinarCamposDeFlotante('resultado', 'Resultado', fmt, estado.resultado, null, 'exponente');
  }
  if (id === 'resultado/fraccion') {
    return examinarCamposDeFlotante('resultado', 'Resultado', fmt, estado.resultado, null, 'fraccion');
  }

  if (id === 'regla') {
    const foco = estado.resultado ?? estado.a;
    const dec = decodificarFlotante(fmt, foco);
    const ant = siguienteRepresentable(fmt, foco, -1);
    const sig = siguienteRepresentable(fmt, foco, 1);
    const ulp = ulpDe(fmt, foco);
    const porVentana = decimal(1n << BigInt(fmt.bitsFraccion));
    return {
      id,
      padre: null,
      nombre: 'Regla graduada',
      valor: `ULP = ${ulp.length > 24 ? `${ulp.slice(0, 22)}…` : ulp}`,
      explicacion: `En ${fmt.nombre} cada ventana entre dos potencias de dos consecutivas guarda ${porVentana} números; alrededor de \`${resumenCorto(fmt, foco)}\` (${dec.clase}) los vecinos son \`${resumenCorto(fmt, ant)}\` y \`${resumenCorto(fmt, sig)}\`.`,
      partes: [],
      relaciones: [
        {
          tipo: 'describe',
          hacia: 'unidad-flotante',
          explicacion: 'El hueco entre marcas vecinas decide cuánto se mueve el resultado al redondear.',
        },
      ],
    };
  }

  if (id === 'unidad-flotante') {
    const comp =
      estado.modoOperacion === 'secuencia' && estado.algoritmo === 'kahan'
        ? ` Compensación c = \`${resumenCorto(fmt, estado.compensacion)}\`.`
        : '';
    const subTexto = estado.subnormales ? 'con subnormales' : 'sin subnormales (volcado a cero)';
    return {
      id,
      padre: null,
      nombre: 'Unidad de coma flotante',
      valor: `${fmt.nombre}, ${NOMBRES_REDONDEO[estado.redondeo]}, paso ${estado.pasoActual}/${estado.totalPasos}`,
      explicacion: `Ejecuta ${estado.modoOperacion === 'secuencia' ? `suma en secuencia (${estado.algoritmo})` : estado.modoOperacion === 'recorrer-formato' ? 'recorrido de la regla' : NOMBRES_OPERACION[estado.operacion]} ${subTexto}. ${estado.etapaActual}.${comp}`,
      partes: [],
      relaciones: [
        {
          tipo: 'alimenta',
          hacia: 'resultado',
          explicacion: 'Empaqueta el patrón resultante tras normalizar y redondear.',
        },
      ],
    };
  }

  return null;
}

export const motorDeComaFlotante: Motor<
  ConfiguracionDeFlotante,
  EstadoDeFlotante,
  AccionDeFlotante,
  SucesoDeFlotante
> = {
  id: 'lab01/coma-flotante',
  iniciar: crearEstadoInicial,
  reducir,
  siguiente: (estado) => (estado.terminado ? null : { tipo: 'paso' }),
  describir,
  narrar,
  piezas: () => PIEZAS_RAIZ,
  examinar,
  invariantes: [
    {
      nombre: 'todos los patrones caben en la anchura del formato IEEE 754',
      seCumple: (estado) => {
        const m = mascara(FORMATOS_FLOTANTE[estado.formato].anchura);
        return (
          estado.a >= 0n &&
          estado.a <= m &&
          estado.b >= 0n &&
          estado.b <= m &&
          estado.acumulador >= 0n &&
          estado.acumulador <= m &&
          estado.compensacion >= 0n &&
          estado.compensacion <= m &&
          (estado.resultado === null || (estado.resultado >= 0n && estado.resultado <= m))
        );
      },
    },
    {
      nombre: 'al terminar una operación aritmética, el resultado coincide con el cálculo exacto con BigInt',
      seCumple: (estado) => {
        if (!estado.terminado || estado.modoOperacion !== 'aritmetica') return true;
        const fmt = FORMATOS_FLOTANTE[estado.formato];
        const esperado =
          estado.operacion === 'sumar'
            ? sumarFlotantes(fmt, estado.a, estado.b, estado.redondeo, estado.subnormales)
            : estado.operacion === 'restar'
              ? restarFlotantes(fmt, estado.a, estado.b, estado.redondeo, estado.subnormales)
              : estado.operacion === 'multiplicar'
                ? multiplicarFlotantes(fmt, estado.a, estado.b, estado.redondeo, estado.subnormales)
                : dividirFlotantes(fmt, estado.a, estado.b, estado.redondeo, estado.subnormales);
        return estado.resultado === esperado;
      },
    },
    {
      nombre: 'los positivos finitos crecen en el mismo orden que sus bits sin signo',
      seCumple: (estado) => {
        const fmt = FORMATOS_FLOTANTE[estado.formato];
        const dec = decodificarFlotante(fmt, estado.a);
        if (dec.clase === 'nan' || dec.clase === 'infinito' || dec.signo === 1) return true;
        const sig = siguienteRepresentable(fmt, estado.a, 1);
        return sig > estado.a && compararFlotantes(fmt, estado.a, sig) === 'menor';
      },
    },
  ],
};
