/**
 * Motor de la mesa `lab02/orden`: máquina abstracta de consistencia secuencial (SC) y x86-TSO
 * según Sewell, Sarkar, Owens, Zappa Nardelli y Myreen (CACM 2010, §3.1, pp. 4-5).
 *
 * Cada hilo hardware ejecuta su programa en orden y, bajo x86-TSO, dispone de una bandeja de salida
 * FIFO (búfer de almacenamiento) con reenvío local para sus propias lecturas. `mfence` y las
 * instrucciones con `lock` exigen que la bandeja esté vacía antes de completarse.
 */
import { haCambiado } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Invariante, Motor, Narracion, PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';

export type ModeloDeOrden = 'sc' | 'tso';
export type EstadoCoherente = 'M' | 'E' | 'S' | 'I';

export type InstruccionDeOrden =
  | { readonly tipo: 'escribir'; readonly variable: string; readonly valor: number }
  | { readonly tipo: 'leer'; readonly registro: string; readonly variable: string }
  | { readonly tipo: 'mfence' }
  | {
      readonly tipo: 'lock-xchg';
      readonly registro: string;
      readonly variable: string;
      readonly valor: number;
    }
  | { readonly tipo: 'lock-inc'; readonly variable: string };

export interface ProgramaDeHilo {
  readonly nombre: string;
  readonly instrucciones: readonly InstruccionDeOrden[];
}

export interface ConfiguracionDeOrden {
  readonly modelo: ModeloDeOrden;
  readonly variables: readonly string[];
  readonly hilos: readonly ProgramaDeHilo[];
  /** Si se enseñan las cachés MESI coherentes detrás de las bandejas (escena del mito 18). */
  readonly mostrarCaches: boolean;
}

export interface EntradaDeBufer {
  readonly variable: string;
  readonly valor: number;
}

export interface RegistroDeHilo {
  readonly nombre: string;
  /** `null` mientras la instrucción que escribe este registro no se haya ejecutado. */
  readonly valor: number | null;
}

export interface EstadoDeHilo {
  readonly pc: number;
  readonly bufer: readonly EntradaDeBufer[];
  readonly registros: readonly RegistroDeHilo[];
}

export interface VariableDeMemoria {
  readonly nombre: string;
  readonly valor: number;
}

export interface LineaCoherente {
  readonly variable: string;
  readonly estado: EstadoCoherente;
}

export interface EstadoDeOrden {
  readonly hilos: readonly EstadoDeHilo[];
  readonly memoria: readonly VariableDeMemoria[];
  readonly caches: readonly (readonly LineaCoherente[])[];
  readonly configuracion: ConfiguracionDeOrden;
}

export type AccionDeOrden =
  { readonly tipo: 'ejecutar'; readonly hilo: number } | { readonly tipo: 'vaciar'; readonly hilo: number };

export type SucesoDeOrden =
  | {
      readonly tipo: 'escritura-encolada';
      readonly hilo: number;
      readonly variable: string;
      readonly valor: number;
      readonly piezas: readonly string[];
    }
  | {
      readonly tipo: 'escritura-directa';
      readonly hilo: number;
      readonly variable: string;
      readonly valor: number;
      readonly piezas: readonly string[];
    }
  | {
      readonly tipo: 'lectura';
      readonly hilo: number;
      readonly registro: string;
      readonly variable: string;
      readonly valor: number;
      readonly reenviada: boolean;
      readonly piezas: readonly string[];
    }
  | { readonly tipo: 'barrera'; readonly hilo: number; readonly piezas: readonly string[] }
  | {
      readonly tipo: 'atomica';
      readonly hilo: number;
      readonly variable: string;
      readonly registro: string | null;
      readonly leido: number;
      readonly escrito: number;
      readonly piezas: readonly string[];
    }
  | {
      readonly tipo: 'bufer-vaciado';
      readonly hilo: number;
      readonly variable: string;
      readonly valor: number;
      readonly piezas: readonly string[];
    }
  | { readonly tipo: 'no-procede'; readonly motivo: string };

export function textoInstruccion(inst: InstruccionDeOrden): string {
  switch (inst.tipo) {
    case 'escribir':
      return `MOV [${inst.variable}] <- ${inst.valor}`;
    case 'leer':
      return `MOV ${inst.registro} <- [${inst.variable}]`;
    case 'mfence':
      return 'MFENCE';
    case 'lock-xchg':
      return `LOCK XCHG ${inst.registro}, [${inst.variable}] <- ${inst.valor}`;
    case 'lock-inc':
      return `LOCK INC [${inst.variable}]`;
  }
}

export function claveDeFinal(estado: EstadoDeOrden): string {
  return estado.hilos
    .flatMap((hilo) => hilo.registros.map((reg) => `${reg.nombre}=${reg.valor ?? '?'}`))
    .join(',');
}

export function claveDeFinalConMemoria(estado: EstadoDeOrden): string {
  const regs = claveDeFinal(estado);
  const mem = estado.memoria.map(({ nombre, valor }) => `${nombre}=${valor}`).join(',');
  return regs === '' ? mem : `${regs}|${mem}`;
}

function registrosIniciales(programa: ProgramaDeHilo): readonly RegistroDeHilo[] {
  const nombres: string[] = [];
  for (const inst of programa.instrucciones) {
    if ((inst.tipo === 'leer' || inst.tipo === 'lock-xchg') && !nombres.includes(inst.registro)) {
      nombres.push(inst.registro);
    }
  }
  return nombres.map((nombre) => ({ nombre, valor: null }));
}

function valorEnMemoria(memoria: readonly VariableDeMemoria[], variable: string): number {
  return memoria.find((v) => v.nombre === variable)?.valor ?? 0;
}

function escribirEnMemoria(
  memoria: readonly VariableDeMemoria[],
  variable: string,
  valor: number,
): readonly VariableDeMemoria[] {
  return memoria.map((entrada) => (entrada.nombre === variable ? { ...entrada, valor } : entrada));
}

function actualizarCachesLectura(
  caches: readonly (readonly LineaCoherente[])[],
  hilo: number,
  variable: string,
): readonly (readonly LineaCoherente[])[] {
  if (caches.length === 0) return caches;
  const hayOtroValido = caches.some(
    (fila, idx) => idx !== hilo && fila.some((l) => l.variable === variable && l.estado !== 'I'),
  );
  return caches.map((fila, idx) =>
    fila.map((linea) => {
      if (linea.variable !== variable) return linea;
      if (idx === hilo) {
        if (linea.estado !== 'I') return linea;
        return { ...linea, estado: hayOtroValido ? 'S' : 'E' };
      }
      if (linea.estado === 'M' || linea.estado === 'E') return { ...linea, estado: 'S' };
      return linea;
    }),
  );
}

function actualizarCachesEscritura(
  caches: readonly (readonly LineaCoherente[])[],
  hilo: number,
  variable: string,
): readonly (readonly LineaCoherente[])[] {
  if (caches.length === 0) return caches;
  return caches.map((fila, idx) =>
    fila.map((linea) => {
      if (linea.variable !== variable) return linea;
      return { ...linea, estado: idx === hilo ? 'M' : 'I' };
    }),
  );
}

function buscarEnBufer(bufer: readonly EntradaDeBufer[], variable: string): number | null {
  for (let i = bufer.length - 1; i >= 0; i -= 1) {
    const entrada = bufer[i];
    if (entrada?.variable === variable) return entrada.valor;
  }
  return null;
}

function actualizarRegistro(
  registros: readonly RegistroDeHilo[],
  nombre: string,
  valor: number,
): readonly RegistroDeHilo[] {
  return registros.map((reg) => (reg.nombre === nombre ? { ...reg, valor } : reg));
}

function requiereBuferVacio(inst: InstruccionDeOrden): boolean {
  return inst.tipo === 'mfence' || inst.tipo === 'lock-xchg' || inst.tipo === 'lock-inc';
}

function alternativas(estado: EstadoDeOrden): readonly AccionDeOrden[] {
  const resultado: AccionDeOrden[] = [];
  estado.hilos.forEach((hilo, idx) => {
    const programa = estado.configuracion.hilos[idx];
    const inst = programa?.instrucciones[hilo.pc];
    if (inst !== undefined) {
      const bloqueado =
        estado.configuracion.modelo === 'tso' && requiereBuferVacio(inst) && hilo.bufer.length > 0;
      if (!bloqueado) resultado.push({ tipo: 'ejecutar', hilo: idx });
    }
    if (estado.configuracion.modelo === 'tso' && hilo.bufer.length > 0) {
      resultado.push({ tipo: 'vaciar', hilo: idx });
    }
  });
  return resultado;
}

function piezasDeNivelSuperior(estado: EstadoDeOrden): readonly string[] {
  return [
    ...estado.configuracion.hilos.map((_, idx) => `hilo-${idx}`),
    ...(estado.configuracion.mostrarCaches ? ['caches'] : []),
    'memoria',
    'final',
  ];
}

function todasLasPiezasDe(estado: EstadoDeOrden): readonly string[] {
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

function piezasCambiadas(antes: EstadoDeOrden, despues: EstadoDeOrden): readonly string[] {
  return todasLasPiezasDe(despues).filter((id) => haCambiado(examinar(antes, id), examinar(despues, id)));
}

function examinar(estado: EstadoDeOrden, id: string): PiezaViva | null {
  const { configuracion } = estado;
  if (id === 'memoria') {
    const resumen = estado.memoria.map(({ nombre, valor }) => `${nombre} = ${valor}`).join(', ');
    return {
      id,
      padre: null,
      nombre: 'Memoria compartida',
      valor: resumen,
      explicacion:
        'Memoria compartida visible para todos los hilos una vez que las escrituras salen de las bandejas.',
      partes: estado.memoria.map(({ nombre }) => `memoria/${nombre}`),
      relaciones: [],
    };
  }
  if (id.startsWith('memoria/')) {
    const nombre = id.slice('memoria/'.length);
    const entrada = estado.memoria.find((v) => v.nombre === nombre);
    if (entrada === undefined) return null;
    return {
      id,
      padre: 'memoria',
      nombre: `Variable ${entrada.nombre}`,
      valor: String(entrada.valor),
      explicacion: `Valor comprometido en memoria compartida para \`${entrada.nombre}\`.`,
      partes: [],
      relaciones: [],
    };
  }
  if (id === 'caches' && configuracion.mostrarCaches) {
    const resumen = estado.caches
      .map((fila, idx) => `H${idx}: ${fila.map((l) => `${l.variable}=${l.estado}`).join(' ')}`)
      .join(' · ');
    return {
      id,
      padre: null,
      nombre: 'Cachés coherentes MESI',
      valor: resumen,
      explicacion:
        'Subsistema de cachés coherentes detrás de las bandejas: cumple SWMR en cada paso aunque el orden global de memoria se relaje.',
      partes: [],
      relaciones: [
        {
          tipo: 'copia',
          hacia: 'memoria',
          explicacion: 'Mantiene copias coherentes de cada línea de memoria.',
        },
      ],
    };
  }
  if (id === 'final') {
    const terminado = alternativas(estado).length === 0;
    const firma = claveDeFinal(estado);
    return {
      id,
      padre: null,
      nombre: 'Resultado de registros',
      valor: terminado ? `Final alcanzado: ${firma}` : `En curso: ${firma}`,
      explicacion: terminado
        ? `Todos los hilos han terminado y han vaciado sus bandejas con el resultado ${firma}.`
        : 'Muestra los valores leídos hasta ahora por los registros de todos los hilos.',
      partes: [],
      relaciones: [],
    };
  }

  const hiloMatch = /^hilo-(\d+)$/u.exec(id);
  if (hiloMatch !== null) {
    const idx = Number(hiloMatch[1]);
    const hilo = estado.hilos[idx];
    const prog = configuracion.hilos[idx];
    if (hilo === undefined || prog === undefined) return null;
    const proxima = prog.instrucciones[hilo.pc];
    return {
      id,
      padre: null,
      nombre: prog.nombre,
      valor:
        proxima === undefined
          ? hilo.bufer.length === 0
            ? 'Terminado'
            : `Programa acabado (${hilo.bufer.length} en bandeja)`
          : `Siguiente: \`${textoInstruccion(proxima)}\``,
      explicacion: `Ejecuta ${prog.instrucciones.length} instrucciones en orden bajo ${configuracion.modelo === 'tso' ? 'x86-TSO' : 'consistencia secuencial'}.`,
      partes: [`hilo-${idx}/bufer`, ...hilo.registros.map((r) => `hilo-${idx}/reg-${r.nombre}`)],
      relaciones: [
        {
          tipo: 'alimenta',
          hacia: 'memoria',
          explicacion: 'Lee y compromete escrituras sobre la memoria compartida.',
        },
      ],
    };
  }

  const bufMatch = /^hilo-(\d+)\/bufer$/u.exec(id);
  if (bufMatch !== null) {
    const idx = Number(bufMatch[1]);
    const hilo = estado.hilos[idx];
    if (hilo === undefined) return null;
    const contenido =
      hilo.bufer.length === 0 ? 'Vacía' : hilo.bufer.map((e) => `${e.variable} <- ${e.valor}`).join(', ');
    return {
      id,
      padre: `hilo-${idx}`,
      nombre: `Bandeja de salida del hilo ${idx}`,
      valor: contenido,
      explicacion:
        configuracion.modelo === 'sc'
          ? 'En consistencia secuencial no hay bandeja de salida: cada escritura llega en el acto a la memoria.'
          : 'Cola FIFO de escrituras pendientes de llegar a la memoria compartida; el propio hilo puede leer desde aquí por reenvío.',
      partes: [],
      relaciones: [
        {
          tipo: 'espera',
          hacia: 'memoria',
          explicacion: 'Sus escrituras esperan aquí antes de volcarse en orden FIFO a memoria.',
        },
      ],
    };
  }

  const regMatch = /^hilo-(\d+)\/reg-([a-z0-9]+)$/u.exec(id);
  if (regMatch !== null) {
    const idx = Number(regMatch[1]);
    const nombre = regMatch[2];
    const reg = estado.hilos[idx]?.registros.find((r) => r.nombre === nombre);
    if (reg === undefined) return null;
    return {
      id,
      padre: `hilo-${idx}`,
      nombre: `Registro ${reg.nombre}`,
      valor: reg.valor === null ? 'Sin leer' : String(reg.valor),
      explicacion: `Registro privado \`${reg.nombre}\` del hilo ${idx}.`,
      partes: [],
      relaciones: [],
    };
  }

  return null;
}

function narrar(suceso: SucesoDeOrden): Narracion {
  switch (suceso.tipo) {
    case 'escritura-encolada':
      return {
        texto: `El hilo ${suceso.hilo} anota \`${suceso.variable} = ${suceso.valor}\` en su bandeja de salida; los demás hilos aún no la ven.`,
        piezas: suceso.piezas,
      };
    case 'escritura-directa':
      return {
        texto: `El hilo ${suceso.hilo} escribe \`${suceso.variable} = ${suceso.valor}\` directamente en la memoria compartida.`,
        piezas: suceso.piezas,
      };
    case 'lectura':
      return {
        texto: suceso.reenviada
          ? `El hilo ${suceso.hilo} lee \`${suceso.variable}\` en \`${suceso.registro}\` y obtiene ${suceso.valor} por reenvío desde su propia bandeja.`
          : `El hilo ${suceso.hilo} lee \`${suceso.variable}\` en \`${suceso.registro}\` y obtiene ${suceso.valor} desde la memoria compartida.`,
        piezas: suceso.piezas,
      };
    case 'barrera':
      return {
        texto: `El hilo ${suceso.hilo} supera \`MFENCE\` con su bandeja de salida ya vacía.`,
        piezas: suceso.piezas,
      };
    case 'atomica':
      return {
        texto:
          suceso.registro === null
            ? `El hilo ${suceso.hilo} ejecuta \`LOCK INC\` sobre \`${suceso.variable}\` y lo sube de ${suceso.leido} a ${suceso.escrito} directamente en memoria.`
            : `El hilo ${suceso.hilo} ejecuta \`LOCK XCHG\` sobre \`${suceso.variable}\`: guarda ${suceso.leido} en \`${suceso.registro}\` y escribe ${suceso.escrito} en memoria.`,
        piezas: suceso.piezas,
      };
    case 'bufer-vaciado':
      return {
        texto: `La bandeja del hilo ${suceso.hilo} vuelca \`${suceso.variable} = ${suceso.valor}\` a la memoria compartida y ahora la ven todos.`,
        piezas: suceso.piezas,
      };
    case 'no-procede':
      return { texto: suceso.motivo, piezas: [] };
  }
}

export function cachesCumplenSWMR(estado: EstadoDeOrden): boolean {
  if (!estado.configuracion.mostrarCaches) return true;
  for (const variable of estado.configuracion.variables) {
    let escritores = 0;
    let validos = 0;
    for (const fila of estado.caches) {
      const linea = fila.find((l) => l.variable === variable);
      if (linea === undefined) return false;
      if (linea.estado === 'M' || linea.estado === 'E') escritores += 1;
      if (linea.estado !== 'I') validos += 1;
    }
    if (escritores > 1 || (escritores === 1 && validos > 1)) return false;
  }
  return true;
}

const invariantes: readonly Invariante<EstadoDeOrden>[] = [
  {
    nombre: 'cada hilo mantiene su contador de programa dentro de su código',
    seCumple: ({ hilos, configuracion, memoria }) =>
      hilos.length === configuracion.hilos.length &&
      memoria.length === configuracion.variables.length &&
      hilos.every((hilo, idx) => {
        const len = configuracion.hilos[idx]?.instrucciones.length ?? 0;
        return hilo.pc >= 0 && hilo.pc <= len;
      }),
  },
  {
    nombre: 'en consistencia secuencial todas las bandejas de salida están vacías',
    seCumple: ({ hilos, configuracion }) =>
      configuracion.modelo === 'tso' || hilos.every((hilo) => hilo.bufer.length === 0),
  },
  {
    nombre: 'las cachés detrás de las bandejas respetan el invariante SWMR',
    seCumple: cachesCumplenSWMR,
  },
];

export const motorDeOrden: Motor<ConfiguracionDeOrden, EstadoDeOrden, AccionDeOrden, SucesoDeOrden> = {
  id: 'lab02/orden',
  iniciar: (configuracion) => ({
    hilos: configuracion.hilos.map((prog) => ({
      pc: 0,
      bufer: [],
      registros: registrosIniciales(prog),
    })),
    memoria: configuracion.variables.map((nombre) => ({ nombre, valor: 0 })),
    caches: configuracion.mostrarCaches
      ? configuracion.hilos.map(() =>
          configuracion.variables.map((variable) => ({ variable, estado: 'I' as const })),
        )
      : [],
    configuracion,
  }),
  reducir: (estado, accion) => {
    const hilo = estado.hilos[accion.hilo];
    const prog = estado.configuracion.hilos[accion.hilo];
    if (hilo === undefined || prog === undefined) {
      return {
        estado,
        sucesos: [{ tipo: 'no-procede', motivo: `No existe el hilo ${accion.hilo} en esta escena.` }],
      };
    }

    if (accion.tipo === 'vaciar') {
      const primera = hilo.bufer[0];
      if (estado.configuracion.modelo !== 'tso' || primera === undefined) {
        return {
          estado,
          sucesos: [
            {
              tipo: 'no-procede',
              motivo: `La bandeja de salida del hilo ${accion.hilo} ya está vacía.`,
            },
          ],
        };
      }
      const memoria = escribirEnMemoria(estado.memoria, primera.variable, primera.valor);
      const caches = actualizarCachesEscritura(estado.caches, accion.hilo, primera.variable);
      const hilos = estado.hilos.map((h, i) => (i === accion.hilo ? { ...h, bufer: h.bufer.slice(1) } : h));
      const siguiente: EstadoDeOrden = { ...estado, hilos, memoria, caches };
      return {
        estado: siguiente,
        sucesos: [
          {
            tipo: 'bufer-vaciado',
            hilo: accion.hilo,
            variable: primera.variable,
            valor: primera.valor,
            piezas: piezasCambiadas(estado, siguiente),
          },
        ],
      };
    }

    const inst = prog.instrucciones[hilo.pc];
    if (inst === undefined) {
      return {
        estado,
        sucesos: [{ tipo: 'no-procede', motivo: `El hilo ${accion.hilo} ya ha ejecutado su programa.` }],
      };
    }

    if (estado.configuracion.modelo === 'tso' && requiereBuferVacio(inst) && hilo.bufer.length > 0) {
      return {
        estado,
        sucesos: [
          {
            tipo: 'no-procede',
            motivo: `El hilo ${accion.hilo} debe vaciar primero su bandeja de salida antes de completar \`${textoInstruccion(inst)}\`.`,
          },
        ],
      };
    }

    switch (inst.tipo) {
      case 'escribir': {
        if (estado.configuracion.modelo === 'tso') {
          const hilos = estado.hilos.map((h, i) =>
            i === accion.hilo
              ? { ...h, pc: h.pc + 1, bufer: [...h.bufer, { variable: inst.variable, valor: inst.valor }] }
              : h,
          );
          const siguiente: EstadoDeOrden = { ...estado, hilos };
          return {
            estado: siguiente,
            sucesos: [
              {
                tipo: 'escritura-encolada',
                hilo: accion.hilo,
                variable: inst.variable,
                valor: inst.valor,
                piezas: piezasCambiadas(estado, siguiente),
              },
            ],
          };
        }
        const memoria = escribirEnMemoria(estado.memoria, inst.variable, inst.valor);
        const caches = actualizarCachesEscritura(estado.caches, accion.hilo, inst.variable);
        const hilos = estado.hilos.map((h, i) => (i === accion.hilo ? { ...h, pc: h.pc + 1 } : h));
        const siguiente: EstadoDeOrden = { ...estado, hilos, memoria, caches };
        return {
          estado: siguiente,
          sucesos: [
            {
              tipo: 'escritura-directa',
              hilo: accion.hilo,
              variable: inst.variable,
              valor: inst.valor,
              piezas: piezasCambiadas(estado, siguiente),
            },
          ],
        };
      }
      case 'leer': {
        const reenviado =
          estado.configuracion.modelo === 'tso' ? buscarEnBufer(hilo.bufer, inst.variable) : null;
        const valor = reenviado ?? valorEnMemoria(estado.memoria, inst.variable);
        const caches =
          reenviado === null
            ? actualizarCachesLectura(estado.caches, accion.hilo, inst.variable)
            : estado.caches;
        const hilos = estado.hilos.map((h, i) =>
          i === accion.hilo
            ? { ...h, pc: h.pc + 1, registros: actualizarRegistro(h.registros, inst.registro, valor) }
            : h,
        );
        const siguiente: EstadoDeOrden = { ...estado, hilos, caches };
        return {
          estado: siguiente,
          sucesos: [
            {
              tipo: 'lectura',
              hilo: accion.hilo,
              registro: inst.registro,
              variable: inst.variable,
              valor,
              reenviada: reenviado !== null,
              piezas: piezasCambiadas(estado, siguiente),
            },
          ],
        };
      }
      case 'mfence': {
        const hilos = estado.hilos.map((h, i) => (i === accion.hilo ? { ...h, pc: h.pc + 1 } : h));
        const siguiente: EstadoDeOrden = { ...estado, hilos };
        return {
          estado: siguiente,
          sucesos: [{ tipo: 'barrera', hilo: accion.hilo, piezas: piezasCambiadas(estado, siguiente) }],
        };
      }
      case 'lock-xchg': {
        const leido = valorEnMemoria(estado.memoria, inst.variable);
        const memoria = escribirEnMemoria(estado.memoria, inst.variable, inst.valor);
        const caches = actualizarCachesEscritura(estado.caches, accion.hilo, inst.variable);
        const hilos = estado.hilos.map((h, i) =>
          i === accion.hilo
            ? { ...h, pc: h.pc + 1, registros: actualizarRegistro(h.registros, inst.registro, leido) }
            : h,
        );
        const siguiente: EstadoDeOrden = { ...estado, hilos, memoria, caches };
        return {
          estado: siguiente,
          sucesos: [
            {
              tipo: 'atomica',
              hilo: accion.hilo,
              variable: inst.variable,
              registro: inst.registro,
              leido,
              escrito: inst.valor,
              piezas: piezasCambiadas(estado, siguiente),
            },
          ],
        };
      }
      case 'lock-inc': {
        const leido = valorEnMemoria(estado.memoria, inst.variable);
        const escrito = leido + 1;
        const memoria = escribirEnMemoria(estado.memoria, inst.variable, escrito);
        const caches = actualizarCachesEscritura(estado.caches, accion.hilo, inst.variable);
        const hilos = estado.hilos.map((h, i) => (i === accion.hilo ? { ...h, pc: h.pc + 1 } : h));
        const siguiente: EstadoDeOrden = { ...estado, hilos, memoria, caches };
        return {
          estado: siguiente,
          sucesos: [
            {
              tipo: 'atomica',
              hilo: accion.hilo,
              variable: inst.variable,
              registro: null,
              leido,
              escrito,
              piezas: piezasCambiadas(estado, siguiente),
            },
          ],
        };
      }
    }
  },
  siguiente: (estado) => alternativas(estado)[0] ?? null,
  alternativas,
  describir: (accion, estado) => {
    const hilo = estado.hilos[accion.hilo];
    const prog = estado.configuracion.hilos[accion.hilo];
    if (hilo === undefined || prog === undefined) return `Acción sobre el hilo ${accion.hilo}`;
    if (accion.tipo === 'vaciar') {
      const primera = hilo.bufer[0];
      return primera === undefined
        ? `${prog.nombre} vacía su bandeja`
        : `${prog.nombre} vuelca \`${primera.variable} = ${primera.valor}\` a memoria`;
    }
    const inst = prog.instrucciones[hilo.pc];
    return inst === undefined
      ? `${prog.nombre} ya ha terminado`
      : `${prog.nombre} ejecuta \`${textoInstruccion(inst)}\``;
  },
  narrar,
  piezas: piezasDeNivelSuperior,
  examinar,
  invariantes,
};
