/**
 * Las partículas del taller en marcha. Las mueve el programa del lector compilado a WebAssembly; a una de ellas
 * la sigue además el intérprete, que sabe decir cuánto ha valido cada trozo del programa.
 */
import type { ProgramaComprobado } from '#dominio/lenguaje-l/analisis.ts';
import type { Condiciones, Particula, ReglaFallida, Resultado } from '#dominio/lenguaje-l/anfitrion.ts';
import { CONDICIONES } from '#dominio/lenguaje-l/anfitrion.ts';
import { seguirParticula, seguirPrincipal, type Seguimiento } from '#dominio/lenguaje-l/taller/seguir.ts';
import { abrirCaja, type CajaEnMarcha } from '#dominio/lenguaje-l/wasm/ejecutar-wasm.ts';
import { instanciar } from '../instanciar-wasm.ts';
import { LADO, RADIO } from './reparto.ts';

/** El presupuesto es menor que el de L: aquí se ejecuta mientras se escribe, y la página tiene que responder. */
export const CONDICIONES_DEL_TALLER: Condiciones = {
  caja: { radio: RADIO, lado: LADO },
  limites: { ...CONDICIONES.limites, presupuesto: 100_000 },
};
/** Cuánto avanza el tiempo de la caja en cada paso. */
export const DT = 1 / 60;
/** Lo que se puede gastar entre dos imágenes. Un programa pesado va más despacio, pero no detiene la página. */
const TOPE = 3_000_000;

/** Lo que se cuenta de un paso: la partícula que se sigue y lo que ha pasado con las demás. */
export interface Observacion {
  readonly antes: Particula;
  readonly despues: Particula;
  readonly seguimiento: Seguimiento;
  /** Una por regla: cuántas partículas se han quedado quietas y por qué la primera. */
  readonly fallos: readonly { readonly cuantas: number; readonly primero: ReglaFallida }[];
  /** Lo que ha dejado `principal`, si la hay, y lo que se calcula al cargar el programa. */
  readonly principal: Resultado;
  readonly pasos: number;
}

export interface Simulacion {
  readonly caja: CajaEnMarcha;
  readonly pasos: number;
  /** Mueve todas un paso. Si el programa es muy pesado, puede hacer falta llamarla más de una vez. */
  readonly avanzar: () => boolean;
  /** Qué pasaría en el paso siguiente con una de ellas, contado de cerca. */
  readonly observar: (cual: number) => Observacion;
  readonly particulas: () => readonly Particula[];
}

function agrupar(fallos: readonly ReglaFallida[]): Observacion['fallos'] {
  const grupos = new Map<string, { cuantas: number; readonly primero: ReglaFallida }>();
  for (const fallida of fallos) {
    const { clase, sitio } = fallida.fallo;
    const clave = `${fallida.regla} ${clase} ${sitio.linea}:${sitio.columna}`;
    const grupo = grupos.get(clave);
    if (grupo === undefined) grupos.set(clave, { cuantas: 1, primero: fallida });
    else grupo.cuantas += 1;
  }
  return Array.from(grupos.values());
}

export function simular(comprobado: ProgramaComprobado, iniciales: readonly Particula[]): Simulacion {
  // Lo que escriben las reglas se lee al margen del programa, así que aquí no hace falta guardarlo.
  const caja = abrirCaja(instanciar, comprobado, iniciales, CONDICIONES_DEL_TALLER, 0);
  const principal = seguirPrincipal(comprobado, CONDICIONES_DEL_TALLER);
  const seguir = seguirParticula(comprobado, CONDICIONES_DEL_TALLER);
  let pasos = 0;
  let fallos: ReglaFallida[] = [];
  let ultimos: Observacion['fallos'] = [];
  return {
    caja,
    get pasos() {
      return pasos;
    },
    avanzar: () => {
      const avance = caja.avanzar(DT, TOPE);
      for (const fallida of avance.fallos) fallos.push(fallida);
      if (!avance.acabado) return false;
      pasos += 1;
      ultimos = agrupar(fallos);
      fallos = [];
      return true;
    },
    observar: (cual) => {
      const antes = caja.leer(cual);
      const { particulas, valores, pasados } = seguir(antes, DT);
      const [despues = antes] = particulas;
      const seguimiento = {
        valores: new Map([...principal.valores, ...valores]),
        pasados: new Set([...principal.pasados, ...pasados]),
      };
      return { antes, despues, seguimiento, fallos: ultimos, principal, pasos };
    },
    particulas: () => Array.from({ length: caja.cuantas }, (_, cual) => caja.leer(cual)),
  };
}
