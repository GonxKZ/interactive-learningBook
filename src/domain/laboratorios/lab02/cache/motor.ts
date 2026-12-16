/**
 * Motor de la mesa `lab02/cache`: envuelve el simulador compartido `lab02/comun/cache.ts` en el
 * contrato interactivo de laboratorios (dirección partida en binario, conjuntos, vías, memoria,
 * programa paso a paso, reloj de ciclos, narraciones e invariantes).
 */
import { haCambiado } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Invariante, Motor, Narracion, PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import {
  acceder,
  bitsDe,
  conjuntosDe,
  crearCache,
  defectosDeAcceso,
  partirDireccion,
} from '../comun/cache.ts';
import type {
  Acceso,
  ClaseDeFallo,
  ConfiguracionDeCache,
  DireccionPartida,
  EstadoDeCache,
  EstadoDeNivel,
  Ocurrido,
  Procedencia,
} from '../comun/cache.ts';
import { codigoDelPrograma, pasosDelPrograma } from './programas.ts';
import type { PasoDePrograma, ProgramaDeCache } from './programas.ts';

export interface ConfiguracionDeMesaCache {
  readonly cache: ConfiguracionDeCache;
  readonly programa: ProgramaDeCache;
  /** Bytes visibles en la franja de memoria junto a la caché. */
  readonly tamanoMemoria: number;
  /**
   * Ciclos por nivel de caché más la latencia de memoria principal al final.
   * Por defecto en escenas ilustrativas: L1d 4 ciclos (AMD Zen 4 §2.6.2), memoria 100 ciclos.
   */
  readonly latencias: readonly number[];
}

export interface UltimoAcceso {
  readonly acceso: Acceso;
  readonly etiquetaPrograma: string;
  readonly partida: DireccionPartida;
  readonly fallo: boolean;
  readonly clase: ClaseDeFallo | null;
  readonly procedencia: Procedencia;
  readonly ciclosDelPaso: number;
}

export interface EstadoDeMesaCache {
  readonly pasoPrograma: number;
  readonly totalPrograma: number;
  readonly ciclos: number;
  readonly cache: EstadoDeCache;
  readonly ultimo: UltimoAcceso | null;
  readonly configuracion: ConfiguracionDeMesaCache;
}

export type AccionDeMesaCache =
  | { readonly tipo: 'ejecutar-siguiente' }
  | { readonly tipo: 'acceder'; readonly acceso: Acceso }
  | { readonly tipo: 'vaciar-cache' };

export type SucesoDeMesaCache =
  | {
      readonly tipo: 'acceso';
      readonly acceso: Acceso;
      readonly etiquetaPrograma: string;
      readonly conjunto: number;
      readonly etiqueta: number;
      readonly desplazamiento: number;
      readonly fallo: boolean;
      readonly clase: ClaseDeFallo | null;
      readonly procedencia: Procedencia;
      readonly ciclosDelPaso: number;
      readonly piezas: readonly string[];
    }
  | { readonly tipo: 'programa-terminado' }
  | { readonly tipo: 'acceso-invalido'; readonly motivo: string }
  | {
      readonly tipo: 'cache-vaciada';
      readonly lineasSuciasEscritas: number;
      readonly piezas: readonly string[];
    };

function hex(valor: number): string {
  return `0x${valor.toString(16)}`;
}

function binario(valor: number, bits: number): string {
  if (bits <= 0) return '0';
  return valor.toString(2).padStart(bits, '0');
}

function descripcionClase(clase: ClaseDeFallo): string {
  switch (clase) {
    case 'primera-vez':
      return 'primera vez';
    case 'capacidad':
      return 'capacidad';
    case 'conflicto':
      return 'conflicto';
    case 'inclusion':
      return 'inclusión';
  }
}

function descripcionTipo(tipo: Acceso['tipo']): string {
  switch (tipo) {
    case 'lectura':
      return 'Lectura';
    case 'escritura':
      return 'Escritura';
    case 'modificacion':
      return 'Modificación';
  }
}

function ciclosDeProcedencia(latencias: readonly number[], procedencia: Procedencia): number {
  const ultima = latencias.at(-1) ?? 100;
  return procedencia === 'memoria' ? ultima : (latencias[procedencia] ?? ultima);
}

function ciclosDeOcurrido(latencias: readonly number[], ocurrido: Ocurrido): number {
  let total = 0;
  for (const linea of ocurrido.lineas) {
    total += ciclosDeProcedencia(latencias, linea.desde);
  }
  return total;
}

function todasLasPiezasDe(estado: EstadoDeMesaCache): readonly string[] {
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

function piezasCambiadas(antes: EstadoDeMesaCache, despues: EstadoDeMesaCache): readonly string[] {
  return todasLasPiezasDe(despues).filter((id) => haCambiado(examinar(antes, id), examinar(despues, id)));
}

function ejecutarAcceso(
  estado: EstadoDeMesaCache,
  acceso: Acceso,
  etiquetaPrograma: string,
  avanzarPrograma: boolean,
): { readonly estado: EstadoDeMesaCache; readonly sucesos: readonly SucesoDeMesaCache[] } {
  const defectos = defectosDeAcceso(acceso);
  if (defectos.length > 0) {
    return {
      estado,
      sucesos: [{ tipo: 'acceso-invalido', motivo: defectos.join(' ') }],
    };
  }
  const { cache: configCache, latencias } = estado.configuracion;
  const tras = acceder(configCache, estado.cache, acceso);
  const partida = partirDireccion(configCache.niveles[0], acceso.direccion);
  const primeraConsulta = tras.ocurrido.sucesos.find(
    (suceso) => suceso.tipo === 'consulta' && suceso.nivel === 0,
  );
  const clase = primeraConsulta?.tipo === 'consulta' ? primeraConsulta.clase : null;
  const procedencia = tras.ocurrido.lineas[0]?.desde ?? 'memoria';
  const ciclosDelPaso = ciclosDeOcurrido(latencias, tras.ocurrido);
  const ultimo: UltimoAcceso = {
    acceso,
    etiquetaPrograma,
    partida,
    fallo: tras.ocurrido.fallo,
    clase,
    procedencia,
    ciclosDelPaso,
  };
  const siguiente: EstadoDeMesaCache = {
    ...estado,
    cache: tras.estado,
    pasoPrograma: avanzarPrograma ? estado.pasoPrograma + 1 : estado.pasoPrograma,
    ultimo,
    ciclos: estado.ciclos + ciclosDelPaso,
  };
  return {
    estado: siguiente,
    sucesos: [
      {
        tipo: 'acceso',
        acceso,
        etiquetaPrograma,
        conjunto: partida.conjunto,
        etiqueta: partida.etiqueta,
        desplazamiento: partida.desplazamiento,
        fallo: tras.ocurrido.fallo,
        clase,
        procedencia,
        ciclosDelPaso,
        piezas: piezasCambiadas(estado, siguiente),
      },
    ],
  };
}

function vaciarCache(estado: EstadoDeMesaCache): {
  readonly estado: EstadoDeMesaCache;
  readonly sucesos: readonly SucesoDeMesaCache[];
} {
  const { cache: configCache, latencias } = estado.configuracion;
  const suciasDistintas = new Set<number>();
  estado.cache.niveles.forEach((nivelEstado, indice) => {
    const geom = configCache.niveles[indice];
    if (geom === undefined) return;
    const conjuntos = conjuntosDe(geom);
    nivelEstado.conjuntos.forEach((conjunto, numConjunto) => {
      for (const via of conjunto.vias) {
        if (via?.sucia === true) suciasDistintas.add(via.etiqueta * conjuntos + numConjunto);
      }
    });
  });
  const limpia = crearCache(configCache);
  const nivelesVacios = estado.cache.niveles.map((nivelPrevio, indice): EstadoDeNivel => {
    const base = limpia.niveles[indice] ?? limpia.niveles[0];
    return {
      conjuntos: base.conjuntos,
      equivalente: [],
      vistas: nivelPrevio.vistas,
      quitadas: [],
      cuentas: nivelPrevio.cuentas,
    };
  });
  const [primero, ...resto] = nivelesVacios;
  const lineasSuciasEscritas = suciasDistintas.size;
  const coste = lineasSuciasEscritas > 0 ? lineasSuciasEscritas * (latencias.at(-1) ?? 100) : 1;
  const siguiente: EstadoDeMesaCache = {
    ...estado,
    cache: {
      ...estado.cache,
      niveles: [primero ?? limpia.niveles[0], ...resto],
      cuentas: {
        ...estado.cache.cuentas,
        escriturasEnMemoria: estado.cache.cuentas.escriturasEnMemoria + lineasSuciasEscritas,
      },
    },
    ciclos: estado.ciclos + coste,
  };
  return {
    estado: siguiente,
    sucesos: [
      {
        tipo: 'cache-vaciada',
        lineasSuciasEscritas,
        piezas: piezasCambiadas(estado, siguiente),
      },
    ],
  };
}

function pasoActual(estado: EstadoDeMesaCache): PasoDePrograma | null {
  const pasos = pasosDelPrograma(estado.configuracion.programa);
  return pasos[estado.pasoPrograma] ?? null;
}

function examinarPrograma(estado: EstadoDeMesaCache): PiezaViva {
  const lineas = codigoDelPrograma(estado.configuracion.programa);
  const pendiente = pasoActual(estado);
  const valor =
    pendiente === null
      ? `Terminado (${estado.pasoPrograma} de ${estado.totalPrograma})`
      : `Paso ${estado.pasoPrograma + 1} de ${estado.totalPrograma}: ${pendiente.etiqueta}`;
  return {
    id: 'programa',
    padre: null,
    nombre: 'Programa',
    valor,
    explicacion: `Código fuente: \`${lineas.join(' ')}\`.`,
    partes: [],
    relaciones: [
      {
        tipo: 'alimenta',
        hacia: 'direccion',
        explicacion: 'Cada instrucción envía una dirección de memoria a la caché.',
      },
    ],
  };
}

function examinarDireccion(estado: EstadoDeMesaCache, id: string): PiezaViva | null {
  const l1 = estado.configuracion.cache.niveles[0];
  const { desplazamiento: bitsDesp, indice: bitsInd } = bitsDe(l1);
  const ultimo = estado.ultimo;
  const conjuntoObjetivo = ultimo?.partida.conjunto ?? 0;

  if (id === 'direccion') {
    const valor =
      ultimo === null
        ? 'Sin accesos todavía'
        : `${hex(ultimo.acceso.direccion)} (${descripcionTipo(ultimo.acceso.tipo).toLowerCase()}, ${ultimo.acceso.bytes} B)`;
    return {
      id,
      padre: null,
      nombre: 'Dirección',
      valor,
      explicacion:
        ultimo === null
          ? 'Cuando el programa pida un dato, su dirección se partirá en etiqueta, índice y desplazamiento.'
          : `La dirección ${hex(ultimo.acceso.direccion)} se divide en etiqueta ${hex(ultimo.partida.etiqueta)}, índice ${ultimo.partida.conjunto} y desplazamiento ${ultimo.partida.desplazamiento}.`,
      partes: ['direccion/etiqueta', 'direccion/indice', 'direccion/desplazamiento'],
      relaciones: [],
    };
  }
  if (id === 'direccion/etiqueta') {
    const valor =
      ultimo === null
        ? 'Sin etiqueta'
        : `${hex(ultimo.partida.etiqueta)} (${ultimo.partida.etiqueta.toString(2)})`;
    return {
      id,
      padre: 'direccion',
      nombre: 'Etiqueta',
      valor,
      explicacion:
        'Bits altos de la dirección que se comparan en paralelo con las vías del conjunto elegido.',
      partes: [],
      relaciones: [
        {
          tipo: 'compite',
          hacia: `nivel-0/conjunto-${conjuntoObjetivo}`,
          explicacion: 'Se compara contra las etiquetas guardadas en ese conjunto.',
        },
      ],
    };
  }
  if (id === 'direccion/indice') {
    const valor =
      ultimo === null
        ? `${bitsInd} bits`
        : `${ultimo.partida.conjunto} (${binario(ultimo.partida.conjunto, bitsInd)})`;
    return {
      id,
      padre: 'direccion',
      nombre: 'Índice de conjunto',
      valor,
      explicacion:
        bitsInd === 0
          ? 'La caché es totalmente asociativa: solo hay un conjunto y no hace falta índice.'
          : `Estos ${bitsInd} bits eligen en qué conjunto de la caché puede vivir la línea.`,
      partes: [],
      relaciones: [
        {
          tipo: 'controla',
          hacia: `nivel-0/conjunto-${conjuntoObjetivo}`,
          explicacion: 'Selecciona el conjunto que se va a consultar.',
        },
      ],
    };
  }
  if (id === 'direccion/desplazamiento') {
    const valor =
      ultimo === null
        ? `${bitsDesp} bits`
        : `byte ${ultimo.partida.desplazamiento} (${binario(ultimo.partida.desplazamiento, bitsDesp)})`;
    return {
      id,
      padre: 'direccion',
      nombre: 'Desplazamiento',
      valor,
      explicacion: `Estos ${bitsDesp} bits señalan qué byte se lee o escribe dentro de la línea de ${l1.bytesPorLinea} bytes.`,
      partes: [],
      relaciones: [
        {
          tipo: 'apunta',
          hacia: 'memoria',
          explicacion: 'Indica la posición del dato dentro del bloque traído de la memoria.',
        },
      ],
    };
  }
  return null;
}

function examinarNivelOInterno(estado: EstadoDeMesaCache, id: string): PiezaViva | null {
  const niveles = estado.configuracion.cache.niveles;
  const nivelMatch = /^nivel-(\d+)$/u.exec(id);
  if (nivelMatch !== null) {
    const idx = Number(nivelMatch[1]);
    const geom = niveles[idx];
    const nivelEstado = estado.cache.niveles[idx];
    if (geom === undefined || nivelEstado === undefined) return null;
    const numConjuntos = conjuntosDe(geom);
    const partes = Array.from({ length: numConjuntos }, (_, c) => `nivel-${idx}/conjunto-${c}`);
    const relaciones =
      idx > 0
        ? [
            {
              tipo: 'alimenta' as const,
              hacia: `nivel-${idx - 1}`,
              explicacion: `Entrega líneas al nivel ${niveles[idx - 1]?.nombre ?? 'superior'} cuando este falla.`,
            },
          ]
        : [];
    return {
      id,
      padre: null,
      nombre: `Caché ${geom.nombre}`,
      valor: `${geom.bytes} B · ${geom.vias} vías · ${nivelEstado.cuentas.aciertos} aciertos / ${nivelEstado.cuentas.fallos} fallos`,
      explicacion: `Guarda ${numConjuntos} conjuntos de ${geom.vias} vías con líneas de ${geom.bytesPorLinea} bytes, reemplazo ${geom.reemplazo} y escritura ${geom.escritura}.`,
      partes,
      relaciones,
    };
  }

  const conjuntoMatch = /^nivel-(\d+)\/conjunto-(\d+)$/u.exec(id);
  if (conjuntoMatch !== null) {
    const idx = Number(conjuntoMatch[1]);
    const cIdx = Number(conjuntoMatch[2]);
    const geom = niveles[idx];
    const conjunto = estado.cache.niveles[idx]?.conjuntos[cIdx];
    if (geom === undefined || conjunto === undefined) return null;
    const ocupadas = conjunto.vias.filter((via) => via !== null).length;
    return {
      id,
      padre: `nivel-${idx}`,
      nombre: `Conjunto ${cIdx} de ${geom.nombre}`,
      valor: `${ocupadas} de ${geom.vias} vías ocupadas`,
      explicacion: `Estante ${cIdx} de ${geom.nombre}: solo las líneas cuyo módulo de conjuntos es ${cIdx} pueden entrar aquí.`,
      partes: Array.from({ length: geom.vias }, (_, v) => `nivel-${idx}/conjunto-${cIdx}/via-${v}`),
      relaciones: [],
    };
  }

  const viaMatch = /^nivel-(\d+)\/conjunto-(\d+)\/via-(\d+)$/u.exec(id);
  if (viaMatch !== null) {
    const idx = Number(viaMatch[1]);
    const cIdx = Number(viaMatch[2]);
    const vIdx = Number(viaMatch[3]);
    const geom = niveles[idx];
    const conjunto = estado.cache.niveles[idx]?.conjuntos[cIdx];
    if (geom === undefined || conjunto === undefined || vIdx < 0 || vIdx >= conjunto.vias.length) return null;
    const via = conjunto.vias[vIdx];
    if (via === null || via === undefined) {
      return {
        id,
        padre: `nivel-${idx}/conjunto-${cIdx}`,
        nombre: `Vía ${vIdx}`,
        valor: 'Libre',
        explicacion: 'Esta ranura no guarda ninguna línea todavía.',
        partes: [],
        relaciones: [],
      };
    }
    const linea = via.etiqueta * conjuntosDe(geom) + cIdx;
    const estadoSucio = via.sucia ? 'sucia' : 'limpia';
    return {
      id,
      padre: `nivel-${idx}/conjunto-${cIdx}`,
      nombre: `Vía ${vIdx}`,
      valor: `Línea ${linea} (etiqueta ${hex(via.etiqueta)}, ${estadoSucio})`,
      explicacion: via.sucia
        ? `Guarda la línea ${linea} con cambios que aún no han bajado al nivel inferior.`
        : `Guarda una copia limpia de la línea ${linea}.`,
      partes: [],
      relaciones: [
        {
          tipo: 'copia',
          hacia: 'memoria',
          explicacion: `Conserva los ${geom.bytesPorLinea} bytes de la línea ${linea} de memoria.`,
        },
      ],
    };
  }

  return null;
}

function examinar(estado: EstadoDeMesaCache, id: string): PiezaViva | null {
  if (id === 'programa') return examinarPrograma(estado);
  if (id === 'direccion' || id.startsWith('direccion/')) return examinarDireccion(estado, id);
  if (id.startsWith('nivel-')) return examinarNivelOInterno(estado, id);
  if (id === 'memoria') {
    const { lineasDeMemoria, escriturasEnMemoria } = estado.cache.cuentas;
    const ultimoNivel = estado.configuracion.cache.niveles.length - 1;
    const l1 = estado.configuracion.cache.niveles[0];
    const totalLineas = Math.max(1, Math.floor(estado.configuracion.tamanoMemoria / l1.bytesPorLinea));
    return {
      id,
      padre: null,
      nombre: 'Memoria principal',
      valor: `${lineasDeMemoria} lecturas · ${escriturasEnMemoria} escrituras`,
      explicacion: `Espacio de ${estado.configuracion.tamanoMemoria} bytes (${totalLineas} líneas de ${l1.bytesPorLinea} bytes) detrás del último nivel de caché.`,
      partes: [],
      relaciones: [
        {
          tipo: 'alimenta',
          hacia: `nivel-${ultimoNivel}`,
          explicacion: 'Entrega bloques completos cuando fallan todos los niveles de caché.',
        },
      ],
    };
  }
  if (id === 'estadisticas') {
    const { accesos, fallos } = estado.cache.cuentas;
    const aciertos = accesos - fallos;
    const tasa = accesos === 0 ? 0 : Math.round((aciertos / accesos) * 100);
    const clases = estado.cache.niveles[0].cuentas.porClase;
    return {
      id,
      padre: null,
      nombre: 'Contadores',
      valor: `${accesos} accesos · ${aciertos} aciertos (${tasa} %) · ${fallos} fallos`,
      explicacion: `En L1: ${clases['primera-vez']} de primera vez, ${clases.capacidad} de capacidad, ${clases.conflicto} de conflicto y ${clases.inclusion} por inclusión.`,
      partes: [],
      relaciones: [],
    };
  }
  return null;
}

function narrar(suceso: SucesoDeMesaCache): Narracion {
  switch (suceso.tipo) {
    case 'acceso': {
      const verbo = descripcionTipo(suceso.acceso.tipo);
      const donde =
        suceso.procedencia === 'memoria' ? 'la memoria principal' : `el nivel ${suceso.procedencia}`;
      const resultado = suceso.fallo
        ? `falla en L1 (${suceso.clase === null ? 'sin clasificar' : descripcionClase(suceso.clase)}) y trae el dato desde ${donde}`
        : 'acierta en L1';
      return {
        texto: `${verbo} de ${suceso.etiquetaPrograma} en ${hex(suceso.acceso.direccion)} (etiqueta ${hex(suceso.etiqueta)}, conjunto ${suceso.conjunto}, desplazamiento ${suceso.desplazamiento}): ${resultado} en ${suceso.ciclosDelPaso} ciclos.`,
        piezas: suceso.piezas,
      };
    }
    case 'programa-terminado':
      return {
        texto: 'El programa ya ha ejecutado todos sus accesos.',
        piezas: [],
      };
    case 'acceso-invalido':
      return {
        texto: `El acceso no se puede realizar: ${suceso.motivo}`,
        piezas: [],
      };
    case 'cache-vaciada':
      return {
        texto:
          suceso.lineasSuciasEscritas === 0
            ? 'La caché se vacía sin líneas sucias pendientes de bajar a memoria.'
            : `La caché se vacía y escribe ${suceso.lineasSuciasEscritas} líneas sucias en la memoria principal.`,
        piezas: suceso.piezas,
      };
  }
}

function piezasDeNivelSuperior(estado: EstadoDeMesaCache): readonly string[] {
  return [
    'programa',
    'direccion',
    ...estado.configuracion.cache.niveles.map((_, idx) => `nivel-${idx}`),
    'memoria',
    'estadisticas',
  ];
}

function lineasDeNivel(estado: EstadoDeMesaCache, indice: number): readonly number[] {
  const geom = estado.configuracion.cache.niveles[indice];
  const nivel = estado.cache.niveles[indice];
  if (geom === undefined || nivel === undefined) return [];
  const conjuntos = conjuntosDe(geom);
  return nivel.conjuntos.flatMap((conjunto, c) =>
    conjunto.vias.flatMap((via) => (via === null ? [] : [via.etiqueta * conjuntos + c])),
  );
}

const invariantes: readonly Invariante<EstadoDeMesaCache>[] = [
  {
    nombre: 'el paso del programa, los ciclos y las cuentas globales guardan consistencia',
    seCumple: ({ pasoPrograma, totalPrograma, ciclos, cache, configuracion }) =>
      pasoPrograma >= 0 &&
      pasoPrograma <= totalPrograma &&
      ciclos >= 0 &&
      cache.cuentas.fallos >= 0 &&
      cache.cuentas.fallos <= cache.cuentas.accesos &&
      cache.cuentas.accesos >= pasoPrograma &&
      cache.niveles.length === configuracion.cache.niveles.length,
  },
  {
    nombre: 'los aciertos más los fallos de cada nivel igualan sus consultas',
    seCumple: ({ cache }) =>
      cache.niveles.every(({ cuentas }) => cuentas.aciertos + cuentas.fallos === cuentas.consultas),
  },
  {
    nombre: 'cada fallo clasificado pertenece a una sola clase',
    seCumple: ({ configuracion, cache }) =>
      configuracion.cache.clasificar === false ||
      cache.niveles.every(({ cuentas }) => {
        const suma =
          cuentas.porClase['primera-vez'] +
          cuentas.porClase.capacidad +
          cuentas.porClase.conflicto +
          cuentas.porClase.inclusion;
        return suma === cuentas.fallos;
      }),
  },
  {
    nombre: 'ningún conjunto guarda dos veces la misma etiqueta',
    seCumple: ({ cache }) =>
      cache.niveles.every(({ conjuntos }) =>
        conjuntos.every(({ vias }) => {
          const etiquetas = vias.flatMap((via) => (via === null ? [] : [via.etiqueta]));
          return new Set(etiquetas).size === etiquetas.length;
        }),
      ),
  },
  {
    nombre: 'se respetan la inclusión y la exclusividad entre niveles',
    seCumple: (estado) =>
      estado.configuracion.cache.niveles.every((nivel, idx) => {
        if (!('inclusion' in nivel)) return true;
        const propias = new Set(lineasDeNivel(estado, idx));
        if (nivel.inclusion === 'inclusiva') {
          for (let arriba = 0; arriba < idx; arriba += 1) {
            for (const linea of lineasDeNivel(estado, arriba)) {
              if (!propias.has(linea)) return false;
            }
          }
        }
        if (nivel.inclusion === 'exclusiva') {
          for (const linea of lineasDeNivel(estado, idx - 1)) {
            if (propias.has(linea)) return false;
          }
        }
        return true;
      }),
  },
];

export const motorDeCache: Motor<
  ConfiguracionDeMesaCache,
  EstadoDeMesaCache,
  AccionDeMesaCache,
  SucesoDeMesaCache
> = {
  id: 'lab02/cache',
  iniciar: (configuracion) => ({
    pasoPrograma: 0,
    totalPrograma: pasosDelPrograma(configuracion.programa).length,
    ciclos: 0,
    cache: crearCache(configuracion.cache),
    ultimo: null,
    configuracion,
  }),
  reducir: (estado, accion) => {
    switch (accion.tipo) {
      case 'ejecutar-siguiente': {
        const pendiente = pasoActual(estado);
        if (pendiente === null) return { estado, sucesos: [{ tipo: 'programa-terminado' }] };
        return ejecutarAcceso(estado, pendiente.acceso, pendiente.etiqueta, true);
      }
      case 'acceder':
        return ejecutarAcceso(estado, accion.acceso, 'acceso manual', false);
      case 'vaciar-cache':
        return vaciarCache(estado);
    }
  },
  siguiente: (estado) => (estado.pasoPrograma < estado.totalPrograma ? { tipo: 'ejecutar-siguiente' } : null),
  describir: (accion, estado) => {
    switch (accion.tipo) {
      case 'ejecutar-siguiente': {
        const pendiente = pasoActual(estado);
        return pendiente === null
          ? 'El programa ya ha terminado'
          : `Ejecutar ${pendiente.etiqueta} (${hex(pendiente.acceso.direccion)})`;
      }
      case 'acceder':
        return `${descripcionTipo(accion.acceso.tipo)} manual en ${hex(accion.acceso.direccion)}`;
      case 'vaciar-cache':
        return 'Vaciar todas las líneas de la caché';
    }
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
