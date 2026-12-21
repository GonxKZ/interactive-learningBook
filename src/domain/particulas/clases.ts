/**
 * Extensión opcional de clases y campos fríos sobre el modelo base «P», pensada para el
 * laboratorio 10 (`cinco-arquitecturas`) y el volumen 7.
 *
 * No altera el modelo base: con todas las partículas en clase `chispa` y fuerzas activas, cada
 * operación coincide bit a bit con `modelo.ts` y produce el mismo SHA-256. El campo `frio` nunca
 * se lee durante el paso físico, de modo que ampliarlo cambia la memoria tocada por las
 * arquitecturas AoS sin mover un solo bit del estado.
 */
import {
  calcularFuerzasRejilla,
  CONSTANTES_P,
  crearEstadoInicial,
  huellaCanonico,
  ordenarPorCeldas,
  rebotar,
  volcarCanonico,
  type Particula,
  type Rejilla,
} from './modelo.ts';

const f32 = Math.fround;

export const CLASES_BASE = ['chispa', 'humo', 'metralla'] as const;
export type ClaseBase = (typeof CLASES_BASE)[number];

export const CLASES_EXTENDIDAS = ['chispa', 'humo', 'metralla', 'brasa'] as const;
export type ClaseExtendida = (typeof CLASES_EXTENDIDAS)[number];

export interface ReglaDeClase {
  readonly id: string;
  readonly nombre: string;
  readonly descripcion: string;
  /** Aceleración vertical en binario32 (positiva hacia abajo, negativa hacia arriba). */
  readonly gravedad: number;
  /** Factor multiplicativo sobre la velocidad en cada paso (1 = sin arrastre). */
  readonly arrastre: number;
  /** Factor aplicado a la velocidad al rebotar en una pared (1 = elástico). */
  readonly restitucion: number;
  /** Escala sobre la fuerza de repulsión entre vecinas (inverso de la masa). */
  readonly escalaFuerza: number;
  /** Bytes del estado propio que añade esta clase (útil para calcular tamaños de struct/variant). */
  readonly bytesEstadoPropio: number;
}

/**
 * Constantes diádicas exactas en binario32 para que las cinco arquitecturas en C++ (compiladas
 * con `-ffp-contract=off`) y el motor en TypeScript den la misma huella SHA-256 en cada fotograma.
 */
export const REGLAS_DE_CLASE: Readonly<Record<ClaseExtendida, ReglaDeClase>> = {
  chispa: {
    id: 'chispa',
    nombre: 'Chispa',
    descripcion: 'Ligera y elástica: cae con la gravedad base y rebota sin perder velocidad',
    gravedad: CONSTANTES_P.GRAVEDAD,
    arrastre: 1,
    restitucion: 1,
    escalaFuerza: 1,
    bytesEstadoPropio: 4,
  },
  humo: {
    id: 'humo',
    nombre: 'Humo',
    descripcion: 'Flota hacia arriba, el aire la frena cada paso y rebota despacio en el techo',
    gravedad: -0.5,
    arrastre: 127 / 128,
    restitucion: 0.5,
    escalaFuerza: 1,
    bytesEstadoPropio: 8,
  },
  metralla: {
    id: 'metralla',
    nombre: 'Metralla',
    descripcion:
      'Pesada: cae cuatro veces más deprisa, casi no la desvían otras y pierde un cuarto al rebotar',
    gravedad: 4,
    arrastre: 1,
    restitucion: 0.75,
    escalaFuerza: 0.25,
    bytesEstadoPropio: 16,
  },
  brasa: {
    id: 'brasa',
    nombre: 'Brasa',
    descripcion: 'Cuarta clase extensible: cae despacio con arrastre suave y rebote amortiguado',
    gravedad: 0.25,
    arrastre: 255 / 256,
    restitucion: 0.875,
    escalaFuerza: 0.5,
    bytesEstadoPropio: 12,
  },
};

/** Datos que solo necesita el dibujo o la depuración: el paso físico nunca los lee. */
export interface DatosFrios {
  readonly color: number;
  readonly edad: number;
  readonly bytesExtra: number;
}

export interface ParticulaConClase extends Particula {
  readonly clase: string;
  readonly brillo: number;
  readonly frio: DatosFrios;
}

export interface ConfiguracionConClases {
  readonly cuantas: number;
  readonly semilla: number;
  readonly clasesActivas?: readonly string[];
  readonly reglas?: Readonly<Record<string, ReglaDeClase>>;
  readonly bytesFriosExtra?: number;
  readonly conFuerzas?: boolean;
}

export interface EstadoConClases {
  readonly cuantas: number;
  readonly lado: number;
  readonly celdasPorLado: number;
  readonly semilla: number;
  readonly paso: number;
  readonly conFuerzas: boolean;
  readonly clasesActivas: readonly string[];
  readonly reglas: Readonly<Record<string, ReglaDeClase>>;
  readonly particulas: readonly ParticulaConClase[];
  readonly rejilla: Rejilla | null;
}

function resolverRegla(reglas: Readonly<Record<string, ReglaDeClase>>, id: string): ReglaDeClase {
  const regla = reglas[id];
  if (regla === undefined) {
    throw new RangeError(`Clase de partícula desconocida: «${id}»`);
  }
  return regla;
}

function rebotarConRestitucion(
  x: number,
  v: number,
  lado: number,
  restitucion: number,
): { readonly x: number; readonly v: number; readonly reboto: boolean } {
  if (restitucion === 1) return rebotar(x, v, lado);
  let pos = f32(x);
  let vel = f32(v);
  let reboto = false;
  if (pos < 0) {
    pos = f32(-pos);
    vel = f32(f32(-vel) * restitucion);
    reboto = true;
  }
  if (pos > lado) {
    pos = f32(f32(lado + lado) - pos);
    vel = f32(f32(-vel) * restitucion);
    reboto = true;
  }
  return { x: pos, v: vel, reboto };
}

function integrarUna(
  p: ParticulaConClase,
  fx: number,
  fy: number,
  lado: number,
  regla: ReglaDeClase,
): ParticulaConClase {
  const fxEf = regla.escalaFuerza === 1 ? fx : f32(fx * regla.escalaFuerza);
  const fyEf = regla.escalaFuerza === 1 ? fy : f32(fy * regla.escalaFuerza);
  let vx = f32(p.vx + f32(fxEf * CONSTANTES_P.DT));
  let vy = f32(p.vy + f32(f32(fyEf - regla.gravedad) * CONSTANTES_P.DT));
  if (regla.arrastre !== 1) {
    vx = f32(vx * regla.arrastre);
    vy = f32(vy * regla.arrastre);
  }
  const xNueva = f32(p.x + f32(vx * CONSTANTES_P.DT));
  const yNueva = f32(p.y + f32(vy * CONSTANTES_P.DT));
  const rx = rebotarConRestitucion(xNueva, vx, lado, regla.restitucion);
  const ry = rebotarConRestitucion(yNueva, vy, lado, regla.restitucion);
  const brillo = rx.reboto || ry.reboto ? 1 : f32(p.brillo * (127 / 128));
  // `p.frio` no se lee ni se modifica durante el paso físico.
  return { id: p.id, x: rx.x, y: ry.x, vx: rx.v, vy: ry.v, clase: p.clase, brillo, frio: p.frio };
}

/** Crea el estado inicial con clases repartidas en rotación por identificador y campos fríos. */
export function crearEstadoConClases(config: ConfiguracionConClases): EstadoConClases {
  const clasesActivas = config.clasesActivas ?? [...CLASES_BASE];
  const reglas = config.reglas ?? REGLAS_DE_CLASE;
  const bytesFriosExtra = config.bytesFriosExtra ?? 0;
  const conFuerzas = config.conFuerzas ?? true;

  if (clasesActivas.length === 0) {
    throw new RangeError('Debe haber al menos una clase activa de partícula');
  }
  for (const id of clasesActivas) resolverRegla(reglas, id);
  if (!Number.isInteger(bytesFriosExtra) || bytesFriosExtra < 0) {
    throw new RangeError(`bytesFriosExtra debe ser un entero no negativo (recibido ${bytesFriosExtra})`);
  }

  const base = crearEstadoInicial(config.cuantas, config.semilla);
  const particulas: ParticulaConClase[] = base.particulas.map((p, indice) => {
    const clase = clasesActivas[indice % clasesActivas.length] ?? 'chispa';
    return {
      ...p,
      clase,
      brillo: 1,
      frio: { color: (p.id * 2654435761) >>> 0, edad: 0, bytesExtra: bytesFriosExtra },
    };
  });

  return {
    cuantas: base.cuantas,
    lado: base.lado,
    celdasPorLado: base.celdasPorLado,
    semilla: base.semilla,
    paso: 0,
    conFuerzas,
    clasesActivas: [...clasesActivas],
    reglas,
    particulas,
    rejilla: null,
  };
}

function calcularFuerzasConClases(estado: EstadoConClases): {
  readonly ordenadas: readonly ParticulaConClase[];
  readonly fx: readonly number[];
  readonly fy: readonly number[];
  readonly rejilla: Rejilla | null;
} {
  if (!estado.conFuerzas) {
    const ceros = Array.from({ length: estado.particulas.length }, () => 0);
    return { ordenadas: estado.particulas, fx: ceros, fy: ceros, rejilla: null };
  }
  const rejilla = ordenarPorCeldas(estado.particulas, estado.celdasPorLado);
  const mapa = new Map(estado.particulas.map((p) => [p.id, p]));
  const ordenadas: ParticulaConClase[] = [];
  for (const p of rejilla.ordenadas) {
    const completa = mapa.get(p.id);
    if (completa !== undefined) ordenadas.push(completa);
  }
  const { fx, fy } = calcularFuerzasRejilla(rejilla.ordenadas, rejilla.inicio, estado.celdasPorLado);
  return { ordenadas, fx, fy, rejilla };
}

/** Avanza un paso despachando partícula a partícula según su clase (modelo de referencia para OOP/vtable/variant). */
export function avanzarConClases(estado: EstadoConClases): EstadoConClases {
  const { ordenadas, fx, fy, rejilla } = calcularFuerzasConClases(estado);
  const fxVista = new DataView(new ArrayBuffer(fx.length * 4));
  const fyVista = new DataView(new ArrayBuffer(fy.length * 4));
  for (const [i, v] of fx.entries()) fxVista.setFloat32(i * 4, v, true);
  for (const [i, v] of fy.entries()) fyVista.setFloat32(i * 4, v, true);

  const siguientes = ordenadas.map((p, i) =>
    integrarUna(
      p,
      fxVista.getFloat32(i * 4, true),
      fyVista.getFloat32(i * 4, true),
      estado.lado,
      resolverRegla(estado.reglas, p.clase),
    ),
  );

  return { ...estado, paso: estado.paso + 1, particulas: siguientes, rejilla };
}

/**
 * Avanza un paso agrupando por clase antes de integrar (modelo de referencia para SoA por clase y ECS).
 * Produce la misma huella SHA-256 que `avanzarConClases`.
 */
export function avanzarConClasesPorClase(estado: EstadoConClases): EstadoConClases {
  const { ordenadas, fx, fy, rejilla } = calcularFuerzasConClases(estado);
  const fxVista = new DataView(new ArrayBuffer(fx.length * 4));
  const fyVista = new DataView(new ArrayBuffer(fy.length * 4));
  for (const [i, v] of fx.entries()) fxVista.setFloat32(i * 4, v, true);
  for (const [i, v] of fy.entries()) fyVista.setFloat32(i * 4, v, true);

  const grupos = new Map<string, { readonly p: ParticulaConClase; readonly i: number }[]>();
  for (const clase of estado.clasesActivas) grupos.set(clase, []);
  for (const [i, p] of ordenadas.entries()) {
    const lista = grupos.get(p.clase);
    if (lista !== undefined) lista.push({ p, i });
  }

  const siguientes: ParticulaConClase[] = [];
  for (const [clase, elementos] of grupos) {
    const regla = resolverRegla(estado.reglas, clase);
    for (const { p, i } of elementos) {
      siguientes.push(
        integrarUna(p, fxVista.getFloat32(i * 4, true), fyVista.getFloat32(i * 4, true), estado.lado, regla),
      );
    }
  }

  return { ...estado, paso: estado.paso + 1, particulas: siguientes, rejilla };
}

/** Avanza `pasos` pasos consecutivos con clases. */
export function avanzarConClasesPasos(estado: EstadoConClases, pasos: number): EstadoConClases {
  if (!Number.isInteger(pasos) || pasos < 0) {
    throw new RangeError(`El número de pasos debe ser un entero no negativo (recibido ${pasos})`);
  }
  let actual = estado;
  for (let k = 0; k < pasos; k += 1) actual = avanzarConClases(actual);
  return actual;
}

/** Volcado canónico (ordenado por identificador, bits de x, y, vx y vy), idéntico al modelo base. */
export function volcarCanonicoConClases(particulas: readonly ParticulaConClase[]): string {
  return volcarCanonico(particulas);
}

/** Huella SHA-256 del volcado canónico: invariante común entre las cinco arquitecturas de lab10. */
export function huellaConClases(particulas: readonly ParticulaConClase[]): string {
  return huellaCanonico(particulas);
}
