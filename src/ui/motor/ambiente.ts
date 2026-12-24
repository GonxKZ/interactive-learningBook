/**
 * La luz con la que se lee y la tabla de materiales, en claro y en oscuro.
 *
 * Papel, tinta y acento salen de los tokens de la página. Los colores de los materiales son los únicos que el motor
 * pone por su cuenta: el cobre es el mismo cobre en los ocho volúmenes, y cada uno lleva su rayado para cuando no hay
 * color.
 */
import { TINTAS } from '#dominio/grabado/rayado.ts';
import { limitar } from '#dominio/montaje/algebra.ts';
import { MATERIALES } from '#dominio/montaje/montaje.ts';
import type { Material, V3 } from '#dominio/montaje/montaje.ts';
import { desdeOklch, enGamaSrgb } from '#ui/estilo/contraste.ts';

export interface Ambiente {
  readonly oscuro: boolean;
  readonly solLuz: V3;
  readonly cielo: V3;
  readonly rebote: V3;
  readonly seccion: V3;
  /** Como se ven en pantalla, de 0 a 1. */
  readonly papel: V3;
  readonly tinta: V3;
  readonly acento: V3;
  /** La letra que va encima del acento. */
  readonly sobre: V3;
  /** El dato, en luz lineal para la materia. */
  readonly dato: V3;
  readonly sombra: V3;
  readonly fuerzaDeSombra: number;
  readonly materiales: Float32Array<ArrayBuffer>;
}

interface Acabado {
  readonly color: V3;
  readonly metal?: number;
  readonly rugosidad: number;
  /** Rayado de su sección: 1 y 2, diagonales; 3, cruzado; 5, horizontal; 6, puntos; 0, macizo. */
  readonly rayado: number;
  readonly irisa?: number;
  /** Cuánto se acerca su sección al color del papel. */
  readonly palidez?: number;
}

const ACABADOS: Readonly<Record<Material, Acabado>> = {
  papel: { color: [0.86, 0.845, 0.8], rugosidad: 0.9, rayado: 0, palidez: 0 },
  carton: { color: [0.56, 0.47, 0.35], rugosidad: 0.9, rayado: 5, palidez: 0.1 },
  resina: { color: [0.0165, 0.0165, 0.018], rugosidad: 0.56, rayado: 3, palidez: 0.3 },
  laca: { color: [0.012, 0.062, 0.04], rugosidad: 0.24, rayado: 1, palidez: 0.35 },
  cobre: { color: [0.93, 0.46, 0.27], metal: 1, rugosidad: 0.32, rayado: 0, palidez: 0.05 },
  oro: { color: [1, 0.68, 0.27], metal: 1, rugosidad: 0.25, rayado: 0, palidez: 0.05 },
  estaño: { color: [0.8, 0.81, 0.83], metal: 1, rugosidad: 0.34, rayado: 2, palidez: 0.1 },
  silicio: {
    color: [0.2, 0.225, 0.27],
    metal: 0.75,
    rugosidad: 0.2,
    rayado: 2,
    irisa: 0.85,
    palidez: 0.42,
  },
  oxido: { color: [0.62, 0.66, 0.68], rugosidad: 0.6, rayado: 6, palidez: 0.45 },
  tungsteno: { color: [0.42, 0.44, 0.5], metal: 1, rugosidad: 0.36, rayado: 0, palidez: 0.05 },
  electrodo: { color: [0.92, 0.7, 0.44], metal: 0.55, rugosidad: 0.38, rayado: 0, palidez: 0 },
  aluminio: { color: [0.62, 0.635, 0.65], metal: 0.9, rugosidad: 0.4, rayado: 1, palidez: 0.12 },
  plastico: { color: [0.05, 0.052, 0.06], rugosidad: 0.5, rayado: 2, palidez: 0.25 },
  ceramica: { color: [0.55, 0.47, 0.36], rugosidad: 0.5, rayado: 1, palidez: 0.2 },
  vidrio: { color: [0.03, 0.034, 0.042], rugosidad: 0.1, rayado: 5, palidez: 0.2 },
  dato: { color: [0, 0, 0], rugosidad: 0.42, rayado: 0, palidez: 0 },
};

const TRAZOS = { liso: 0, 'de-pie': 1, apenas: 2 } as const;

const aLineal = (x: number): number => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4);
const lineal = ([r, g, b]: V3): V3 => [aLineal(r), aLineal(g), aLineal(b)];

/**
 * La tinta del volumen, encendida. Si ese croma no cabe en la pantalla se baja hasta que quepa: recortar cada canal por
 * su cuenta cambia el tono, y el azul de 255 grados saldría a 240.
 */
export function encendido(l: number, cromaDeseado: number, tono: number): V3 {
  const con = (c: number): V3 => {
    const [r, g, b] = desdeOklch({ l, c, h: Number.isFinite(tono) ? tono : 0 });
    return [r, g, b];
  };
  let [cabe, noCabe] = [0, cromaDeseado];
  if (enGamaSrgb(con(cromaDeseado))) cabe = cromaDeseado;
  else
    for (let i = 0; i < 20; i += 1) {
      const medio = (cabe + noCabe) / 2;
      if (enGamaSrgb(con(medio))) cabe = medio;
      else noCabe = medio;
    }
  const [r, g, b] = con(cabe);
  return [limitar(r), limitar(g), limitar(b)];
}

/** Los colores de la página tal como los ve el lector ahora, de 0 a 1. */
function leer(donde: Element, ...colores: readonly string[]): V3[] {
  const sonda = document.createElement('span');
  sonda.hidden = true;
  donde.append(sonda);
  const lienzo = document.createElement('canvas');
  lienzo.width = 1;
  lienzo.height = 1;
  const pincel = lienzo.getContext('2d', { willReadFrequently: true });
  const salida = colores.map((color): V3 => {
    sonda.style.color = color;
    if (pincel === null) return [0, 0, 0];
    pincel.fillStyle = getComputedStyle(sonda).color;
    pincel.fillRect(0, 0, 1, 1);
    const [r = 0, g = 0, b = 0] = pincel.getImageData(0, 0, 1, 1).data;
    return [r / 255, g / 255, b / 255];
  });
  sonda.remove();
  return salida;
}

export function crearAmbiente(donde: Element): Ambiente {
  const cero: V3 = [0, 0, 0];
  const [papel = cero, tinta = cero, acento = cero, sobre = cero] = leer(
    donde,
    'var(--papel)',
    'var(--tinta)',
    'var(--acento)',
    'var(--sobre-acento, var(--papel))',
  );
  const oscuro = papel[0] + papel[1] + papel[2] < 1.5;
  const tono = Number.parseFloat(getComputedStyle(donde).getPropertyValue('--tono'));
  const dato = lineal(encendido(oscuro ? 0.82 : 0.7, 0.17, tono));
  const materiales = new Float32Array(MATERIALES.length * 12);
  MATERIALES.forEach((material, i) => {
    const { color, metal = 0, rugosidad, rayado, irisa = 0, palidez = 0.2 } = ACABADOS[material];
    const { oscuridad, trazo } = TINTAS[material];
    const suyo = material === 'dato' ? dato : color;
    materiales.set(
      [...suyo, metal, rugosidad, rayado, irisa, palidez, oscuridad, TRAZOS[trazo ?? 'liso'], 0, 0],
      i * 12,
    );
  });
  const comun = { oscuro, papel, tinta, acento, sobre, dato, materiales };
  return oscuro
    ? {
        ...comun,
        solLuz: [2.3, 2.02, 1.66],
        cielo: [0.2, 0.245, 0.33],
        rebote: [0.07, 0.07, 0.08],
        seccion: [0.2, 0.21, 0.235],
        sombra: [0, 0, 0],
        fuerzaDeSombra: 0.62,
      }
    : {
        ...comun,
        solLuz: [2.15, 1.94, 1.62],
        cielo: [0.34, 0.39, 0.47],
        rebote: [0.2, 0.19, 0.175],
        seccion: [0.74, 0.735, 0.71],
        sombra: [0.1, 0.09, 0.13],
        fuerzaDeSombra: 0.26,
      };
}

/** Avisa cuando cambia el tema, lo pida el sistema o el lector, hasta que se apague `mientras`. */
export function alCambiarDeTema(hacer: () => void, mientras: AbortSignal): void {
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', hacer, { signal: mientras });
  const vigia = new MutationObserver(hacer);
  vigia.observe(document.documentElement, { attributeFilter: ['data-tema'] });
  mientras.addEventListener('abort', () => {
    vigia.disconnect();
  });
}
