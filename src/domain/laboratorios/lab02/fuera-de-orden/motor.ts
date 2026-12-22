/**
 * Motor de la mesa `fuera-de-orden`: un núcleo que renombra, adelanta trabajo y retira en orden. Cada paso
 * es un ciclo de reloj. La transición está en `nucleo.ts`; las piezas, en `piezas.ts`, y las palabras, en
 * `relato.ts`.
 */
import { haCambiado } from '../../nucleo/motor.ts';
import type { Motor, Transicion } from '../../nucleo/motor.ts';
import { crearCache } from '../comun/cache.ts';
import { ensamblar } from '../comun/riscv/ensamblador.ts';
import type { Programa } from '../comun/riscv/ensamblador.ts';
import { crearMaquina } from '../comun/riscv/maquina.ts';
import { primerasPalabras } from '../comun/riscv/memoria.ts';
import { registrosNombrados } from '../comun/riscv/nombrados.ts';
import { invariantes } from './invariantes.ts';
import { avanzarCiclo } from './nucleo.ts';
import { examinar, raices } from './piezas.ts';
import { describir, narrar } from './relato.ts';
import type {
  AccionDeNucleo,
  ConfiguracionDeNucleo,
  EstadoDeNucleo,
  Fisico,
  SucesoDeNucleo,
} from './tipos.ts';

const PROGRAMA_VACIO: Programa = { instrucciones: [], etiquetas: [] };
const NOMBRES = 32;
const CICLOS_DE_UN_LOTE = 400;

const contarHasta = (cuantos: number): readonly number[] => Array.from({ length: cuantos }, (_, n) => n);

function iniciar(configuracion: ConfiguracionDeNucleo): EstadoDeNucleo {
  const ensamblado = ensamblar(configuracion.programa);
  const programa = ensamblado.correcto ? ensamblado.programa : PROGRAMA_VACIO;
  const maquina = crearMaquina(programa, configuracion);
  const cuantos = (banco: 'x' | 'f'): number => Math.max(configuracion.fisicos[banco], NOMBRES + 1);
  const llenar = (banco: 'x' | 'f'): readonly Fisico[] =>
    contarHasta(cuantos(banco)).map((fisico) => ({ valor: maquina[banco][fisico] ?? 0, listo: true }));
  const nombres = contarHasta(NOMBRES);
  const mapa = { x: nombres, f: nombres };
  return {
    configuracion,
    programa,
    errores: ensamblado.correcto ? [] : ensamblado.errores,
    guia: configuracion.prevision === 'acierta-siempre' ? maquina : null,
    ciclo: 0,
    pc: maquina.pc,
    entradas: 0,
    enVuelo: [],
    fisicos: { x: llenar('x'), f: llenar('f') },
    mapa,
    mapaRetirado: mapa,
    libres: { x: contarHasta(cuantos('x')).slice(NOMBRES), f: contarHasta(cuantos('f')).slice(NOMBRES) },
    ocupados: configuracion.puertos.map(() => 0),
    memoria: maquina.memoria,
    cache: configuracion.cache === null ? null : crearCache(configuracion.cache),
    pedidas: [],
    huellas: [],
    costumbres: [],
    atasco: null,
    parada: maquina.parada,
    cuentas: {
      retiradas: 0,
      tiradas: 0,
      fallos: 0,
      adelantos: 0,
      reenvios: 0,
      fallosDeCache: 0,
      masEnVuelo: 0,
      atascos: { bufer: 0, estaciones: 0, cargas: 0, almacenamientos: 0, fisicos: 0, 'nombre-ocupado': 0 },
    },
    salidas: [],
    registros: registrosNombrados(programa, configuracion.registros),
    palabras: primerasPalabras(maquina.memoria, configuracion.datos),
  };
}

type Avance = Transicion<EstadoDeNucleo, SucesoDeNucleo>;

/** Deja en cada suceso solo las piezas que han cambiado: las demás no tienen nada que contar. */
function conSusPiezas(antes: EstadoDeNucleo, { estado, sucesos }: Avance): Avance {
  const cambia = (pieza: string): boolean => haCambiado(examinar(antes, pieza), examinar(estado, pieza));
  return {
    estado,
    sucesos: sucesos.map((suceso) => ({
      ...suceso,
      piezas: [...new Set(suceso.piezas)].filter(cambia),
    })),
  };
}

/** Avanza un ciclo, o los que hagan falta hasta que pase algo que contar. */
function unCiclo(antes: EstadoDeNucleo, saltar: boolean): Avance {
  let estado = antes;
  let vuelta;
  do {
    vuelta = avanzarCiclo(estado);
    ({ estado } = vuelta);
  } while (
    saltar &&
    vuelta.sucesos.length === 0 &&
    vuelta.entran.length === 0 &&
    estado.ciclo - antes.ciclo < CICLOS_DE_UN_LOTE
  );
  return {
    estado,
    sucesos: [
      {
        tipo: 'ciclo',
        ciclo: estado.ciclo,
        esperados: estado.ciclo - antes.ciclo - 1,
        entran: vuelta.entran,
        enVuelo: estado.enVuelo.length,
        piezas: ['frente', 'cuentas'],
      },
      ...vuelta.sucesos,
    ],
  };
}

function avanzarHasta(antes: EstadoDeNucleo, basta: (estado: EstadoDeNucleo) => boolean): Avance {
  let estado = antes;
  do ({ estado } = avanzarCiclo(estado));
  while (!basta(estado) && estado.parada === null && estado.ciclo - antes.ciclo < CICLOS_DE_UN_LOTE);
  return {
    estado,
    sucesos: [
      {
        tipo: 'lote',
        ciclos: estado.ciclo - antes.ciclo,
        ciclo: estado.ciclo,
        retiradas: estado.cuentas.retiradas - antes.cuentas.retiradas,
        parada: estado.parada,
        piezas: ['frente', 'bufer', 'cuentas', 'salida'],
      },
    ],
  };
}

function reducir(estado: EstadoDeNucleo, accion: AccionDeNucleo): Avance {
  const [error] = estado.errores;
  if (error !== undefined) {
    const { linea, mensaje } = error;
    return { estado, sucesos: [{ tipo: 'con-errores', linea, mensaje, piezas: [] }] };
  }
  if (estado.parada !== null)
    return { estado, sucesos: [{ tipo: 'ya-termino', ciclo: estado.ciclo, piezas: [] }] };
  const { retiradas } = estado.cuentas;
  switch (accion.tipo) {
    case 'ciclo':
    case 'hasta-que-pase-algo':
      return conSusPiezas(estado, unCiclo(estado, accion.tipo === 'hasta-que-pase-algo'));
    case 'retirar-una':
      return conSusPiezas(
        estado,
        avanzarHasta(estado, ({ cuentas }) => cuentas.retiradas > retiradas),
      );
    case 'ejecutar-todo':
      return conSusPiezas(
        estado,
        avanzarHasta(estado, () => false),
      );
  }
}

export const motorDeNucleo: Motor<ConfiguracionDeNucleo, EstadoDeNucleo, AccionDeNucleo, SucesoDeNucleo> = {
  id: 'lab02/fuera-de-orden',
  iniciar,
  reducir,
  siguiente: ({ errores, parada, configuracion: { saltarEsperas = false } }) =>
    errores.length > 0 || parada !== null ? null : { tipo: saltarEsperas ? 'hasta-que-pase-algo' : 'ciclo' },
  describir,
  reloj: { momento: ({ ciclo }) => ciclo, describir: (ciclo) => `ciclo ${String(ciclo)}` },
  narrar,
  piezas: raices,
  examinar,
  invariantes,
};
