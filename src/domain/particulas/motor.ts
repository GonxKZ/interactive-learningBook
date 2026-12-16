/**
 * Adaptador del modelo «P» al contrato común `Motor` del libro (`src/domain/laboratorios/nucleo/motor.ts`).
 *
 * Permite inspeccionar la caja, la rejilla, cada celda (con sus bloques de 16 carriles SIMD) y
 * cualquier partícula hasta sus 32 bits IEEE 754, con narraciones en español natural e invariantes
 * comprobables en cada paso.
 */
import type { IdMotor, IdPieza } from '#dominio/compartido/identificadores.ts';
import type {
  Invariante,
  Motor,
  Narracion,
  PiezaViva,
  Transicion,
} from '#dominio/laboratorios/nucleo/motor.ts';
import {
  avanzar,
  avanzarTerceraLey,
  avanzarTodosLosPares,
  celdaDe,
  crearEstadoInicial,
  huellaCanonico,
  partirBitsFloat32,
  simularCarrilesSimd,
  VERSIONES_P,
  type EstadoCaja,
  type IdVersionP,
} from './modelo.ts';

export interface ConfiguracionMotorParticulas {
  readonly cuantas: number;
  readonly semilla: number;
  readonly version: IdVersionP;
  readonly limitePasos?: number;
}

export interface EstadoMotorParticulas {
  readonly configuracion: ConfiguracionMotorParticulas;
  readonly version: IdVersionP;
  readonly caja: EstadoCaja;
  readonly huella: string;
  readonly seleccionada: number | null;
}

export type AccionParticulas =
  | { readonly tipo: 'avanzar' }
  | { readonly tipo: 'reiniciar' }
  | { readonly tipo: 'cambiar-version'; readonly version: IdVersionP }
  | { readonly tipo: 'seleccionar'; readonly idParticula: number | null };

export type SucesoParticulas =
  | {
      readonly tipo: 'paso';
      readonly paso: number;
      readonly version: IdVersionP;
      readonly huella: string;
    }
  | { readonly tipo: 'reinicio'; readonly semilla: number; readonly cuantas: number }
  | { readonly tipo: 'version'; readonly anterior: IdVersionP; readonly nueva: IdVersionP }
  | { readonly tipo: 'seleccion'; readonly idParticula: number | null }
  | { readonly tipo: 'ignorado'; readonly motivo: string };

const etiquetaVersion = (id: IdVersionP): string => {
  const encontrada = VERSIONES_P.find((v) => v.id === id);
  return encontrada === undefined ? id : `${encontrada.id} (${encontrada.nombre})`;
};

function ejecutarPasoPorVersion(caja: EstadoCaja, version: IdVersionP): EstadoCaja {
  switch (version) {
    case 'P0':
      return avanzarTodosLosPares(caja);
    case 'P10':
      return avanzarTerceraLey(caja);
    case 'P1':
    case 'P1p':
    case 'P2':
    case 'P3':
    case 'P4':
    case 'P5':
    case 'P6':
    case 'P7':
    case 'P8':
    case 'P9':
      return avanzar(caja);
  }
}

const INVARIANTES: readonly Invariante<EstadoMotorParticulas>[] = [
  {
    nombre: 'El número de partículas no cambia',
    seCumple: (estado) => estado.caja.particulas.length === estado.caja.cuantas,
  },
  {
    nombre: 'Ninguna partícula sale de la caja [0, L] × [0, L]',
    seCumple: (estado) =>
      estado.caja.particulas.every(
        (p) =>
          Number.isFinite(p.x) &&
          Number.isFinite(p.y) &&
          Number.isFinite(p.vx) &&
          Number.isFinite(p.vy) &&
          p.x >= 0 &&
          p.x <= estado.caja.lado &&
          p.y >= 0 &&
          p.y <= estado.caja.lado,
      ),
  },
  {
    nombre: 'Los identificadores forman una permutación de 0 a N - 1',
    seCumple: (estado) => {
      const vistos = new Set(estado.caja.particulas.map((p) => p.id));
      return vistos.size === estado.caja.cuantas;
    },
  },
  {
    nombre: 'La suma de prefijos de la rejilla coincide con su histograma',
    seCumple: (estado) => {
      const { rejilla } = estado.caja;
      if (rejilla === null) return true;
      return rejilla.histograma.every(
        (cuenta, c) => (rejilla.inicio[c + 1] ?? 0) - (rejilla.inicio[c] ?? 0) === cuenta,
      );
    },
  },
];

function examinarCelda(estado: EstadoMotorParticulas, indice: number): PiezaViva | null {
  const n = estado.caja.celdasPorLado;
  const total = n * n;
  if (!Number.isInteger(indice) || indice < 0 || indice >= total) return null;
  const cx = indice % n;
  const cy = Math.floor(indice / n);
  const { rejilla } = estado.caja;

  if (rejilla === null) {
    return {
      id: `celda-${indice}`,
      padre: 'rejilla',
      nombre: `Celda (${cx}, ${cy})`,
      valor: 'sin ordenar todavía',
      explicacion: `Celda ${indice} de la rejilla ${n}×${n}. Se rellena al ordenar las partículas en el primer paso.`,
      partes: [],
      relaciones: [],
    };
  }

  const desde = rejilla.inicio[indice] ?? 0;
  const hasta = rejilla.inicio[indice + 1] ?? 0;
  const particulasDeCelda = rejilla.ordenadas.slice(desde, hasta);
  const bloques = simularCarrilesSimd(rejilla.ordenadas, rejilla.inicio, n, indice);
  const ultimoBloque = bloques[bloques.length - 1];
  const carrilesCola = ultimoBloque === undefined ? 0 : ultimoBloque.carrilesValidos;

  return {
    id: `celda-${indice}`,
    padre: 'rejilla',
    nombre: `Celda (${cx}, ${cy})`,
    valor: `${particulasDeCelda.length} partículas (rango [${desde}, ${hasta}))`,
    explicacion: `Aloja las partículas con x en [${cx}, ${cx + 1}) e y en [${cy}, ${cy + 1}). En P6 y P9 necesita ${bloques.length} bloque(s) de 16 carriles.`,
    cifras: [
      { nombre: 'inicio', valor: String(desde), categoria: 'implementacion' },
      { nombre: 'fin', valor: String(hasta), categoria: 'implementacion' },
      { nombre: 'carriles en el último bloque', valor: `${carrilesCola} / 16`, categoria: 'implementacion' },
    ],
    partes: particulasDeCelda.map((p) => `particula-${p.id}`),
    relaciones: [
      {
        tipo: 'alimenta',
        hacia: 'caja',
        explicacion: 'Cada partícula de esta celda lee sus vecinas en el bloque de 3×3 celdas que la rodea.',
      },
    ],
  };
}

function examinarParticula(estado: EstadoMotorParticulas, idNum: number): PiezaViva | null {
  const p = estado.caja.particulas.find((candidata) => candidata.id === idNum);
  if (p === undefined) return null;
  const c = celdaDe(p.x, p.y, estado.caja.celdasPorLado);
  const bx = partirBitsFloat32(p.x);
  const by = partirBitsFloat32(p.y);
  const bvx = partirBitsFloat32(p.vx);
  const bvy = partirBitsFloat32(p.vy);

  return {
    id: `particula-${p.id}`,
    padre: `celda-${c}`,
    nombre: `Partícula ${p.id}`,
    valor: `(${p.x.toFixed(4)}, ${p.y.toFixed(4)}) · v=(${p.vx.toFixed(4)}, ${p.vy.toFixed(4)})`,
    explicacion: `Guarda cuatro valores binario32 de 4 bytes cada uno. En el volcado canónico aparece en la fila ${p.id}.`,
    cifras: [
      { nombre: 'x (bits)', valor: `0x${bx.hex} (s=${bx.signo} e=${bx.exponente})`, categoria: 'norma' },
      { nombre: 'y (bits)', valor: `0x${by.hex} (s=${by.signo} e=${by.exponente})`, categoria: 'norma' },
      { nombre: 'vx (bits)', valor: `0x${bvx.hex}`, categoria: 'norma' },
      { nombre: 'vy (bits)', valor: `0x${bvy.hex}`, categoria: 'norma' },
    ],
    partes: [],
    relaciones: [
      {
        tipo: 'posee',
        hacia: `celda-${c}`,
        explicacion: `Su posición la coloca en la celda ${c} durante el reparto por recuento.`,
      },
    ],
  };
}

/** Construye el motor de partículas «P» conforme al contrato `Motor`. */
export function crearMotorParticulas(
  id: IdMotor = 'ins-particulas-versiones',
): Motor<ConfiguracionMotorParticulas, EstadoMotorParticulas, AccionParticulas, SucesoParticulas> {
  return {
    id,
    iniciar: (configuracion) => {
      const caja = crearEstadoInicial(configuracion.cuantas, configuracion.semilla);
      return {
        configuracion,
        version: configuracion.version,
        caja,
        huella: huellaCanonico(caja.particulas),
        seleccionada: null,
      };
    },
    reducir: (estado, accion): Transicion<EstadoMotorParticulas, SucesoParticulas> => {
      switch (accion.tipo) {
        case 'avanzar': {
          const caja = ejecutarPasoPorVersion(estado.caja, estado.version);
          const huella = huellaCanonico(caja.particulas);
          return {
            estado: { ...estado, caja, huella },
            sucesos: [{ tipo: 'paso', paso: caja.paso, version: estado.version, huella }],
          };
        }
        case 'reiniciar': {
          const caja = crearEstadoInicial(estado.configuracion.cuantas, estado.configuracion.semilla);
          return {
            estado: { ...estado, caja, huella: huellaCanonico(caja.particulas) },
            sucesos: [{ tipo: 'reinicio', semilla: caja.semilla, cuantas: caja.cuantas }],
          };
        }
        case 'cambiar-version':
          return {
            estado: { ...estado, version: accion.version },
            sucesos: [{ tipo: 'version', anterior: estado.version, nueva: accion.version }],
          };
        case 'seleccionar': {
          if (
            accion.idParticula !== null &&
            !estado.caja.particulas.some((p) => p.id === accion.idParticula)
          ) {
            return {
              estado,
              sucesos: [{ tipo: 'ignorado', motivo: `No existe la partícula ${accion.idParticula}.` }],
            };
          }
          return {
            estado: { ...estado, seleccionada: accion.idParticula },
            sucesos: [{ tipo: 'seleccion', idParticula: accion.idParticula }],
          };
        }
      }
    },
    siguiente: (estado) => {
      const limite = estado.configuracion.limitePasos;
      if (limite !== undefined && estado.caja.paso >= limite) return null;
      return { tipo: 'avanzar' };
    },
    momento: (estado) => estado.caja.paso,
    narrar: (suceso): Narracion => {
      switch (suceso.tipo) {
        case 'paso':
          return {
            texto: `Paso ${suceso.paso} con ${etiquetaVersion(suceso.version)}. Huella SHA-256: ${suceso.huella.slice(0, 16)}.`,
            categoria: 'implementacion',
          };
        case 'reinicio':
          return {
            texto: `Caja reiniciada con ${suceso.cuantas} partículas y semilla ${suceso.semilla}.`,
          };
        case 'version':
          return {
            texto: `Versión cambiada de ${etiquetaVersion(suceso.anterior)} a ${etiquetaVersion(suceso.nueva)}.`,
          };
        case 'seleccion':
          return {
            texto:
              suceso.idParticula === null
                ? 'Se ha quitado la selección de partícula.'
                : `Siguiendo la partícula ${suceso.idParticula} hasta su celda y sus bits.`,
          };
        case 'ignorado':
          return { texto: suceso.motivo };
      }
    },
    piezas: (): readonly IdPieza[] => ['caja', 'rejilla'],
    examinar: (estado, pieza): PiezaViva | null => {
      if (pieza === 'caja') {
        return {
          id: 'caja',
          padre: null,
          nombre: 'Caja de partículas',
          valor: `paso ${estado.caja.paso} · SHA-256 ${estado.huella.slice(0, 12)}`,
          explicacion: `Caja cuadrada de lado ${estado.caja.lado.toFixed(3)} con ${estado.caja.cuantas} partículas en ${etiquetaVersion(estado.version)}.`,
          cifras: [
            { nombre: 'lado L', valor: estado.caja.lado.toFixed(4), categoria: 'implementacion' },
            { nombre: 'partículas', valor: String(estado.caja.cuantas), categoria: 'implementacion' },
            { nombre: 'SHA-256', valor: estado.huella.slice(0, 16), categoria: 'observacion' },
          ],
          partes: ['rejilla'],
          relaciones: [],
        };
      }
      if (pieza === 'rejilla') {
        const n = estado.caja.celdasPorLado;
        const total = n * n;
        const ocupadas =
          estado.caja.rejilla === null
            ? 0
            : estado.caja.rejilla.histograma.filter((cuenta) => cuenta > 0).length;
        return {
          id: 'rejilla',
          padre: 'caja',
          nombre: `Rejilla uniforme ${n}×${n}`,
          valor: `${ocupadas} de ${total} celdas con partículas`,
          explicacion:
            'Divide la caja en celdas de lado al menos 1 para buscar vecinas solo en el bloque de 3×3.',
          partes: Array.from({ length: total }, (_, c) => `celda-${c}`),
          relaciones: [
            {
              tipo: 'alimenta',
              hacia: 'caja',
              explicacion: 'Su suma de prefijos marca dónde empieza y termina cada celda en memoria.',
            },
          ],
        };
      }
      if (pieza.startsWith('celda-')) {
        const indice = Number(pieza.slice('celda-'.length));
        return examinarCelda(estado, indice);
      }
      if (pieza.startsWith('particula-')) {
        const idNum = Number(pieza.slice('particula-'.length));
        return examinarParticula(estado, idNum);
      }
      return null;
    },
    invariantes: INVARIANTES,
  };
}
