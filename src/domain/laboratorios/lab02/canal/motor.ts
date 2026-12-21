/**
 * Motor de la mesa `canal`: un cauce de cinco etapas que ejecuta RISC-V de verdad. Cada paso es un ciclo
 * de reloj. La transición está en `cauce.ts`; las piezas, en `piezas.ts`, y las palabras, en `relato.ts`.
 */
import { haCambiado } from '../../nucleo/motor.ts';
import type { Invariante, Motor, Transicion } from '../../nucleo/motor.ts';
import { ensamblar } from '../comun/riscv/ensamblador.ts';
import type { Programa } from '../comun/riscv/ensamblador.ts';
import { claseDe, destinoDe, fuentesDe } from '../comun/riscv/instrucciones.ts';
import type { Registro } from '../comun/riscv/instrucciones.ts';
import { crearMaquina, ejecutar } from '../comun/riscv/maquina.ts';
import type { OpcionesDeMaquina } from '../comun/riscv/maquina.ts';
import { DIRECCION_DE_LOS_DATOS } from '../comun/riscv/memoria.ts';
import { avanzarCiclo, codigoDe, enLaEtapa, idDeRegistro } from './cauce.ts';
import { PIEZAS, examinar } from './piezas.ts';
import { describir, narrar } from './relato.ts';
import type { AccionDeCanal, ConfiguracionDeCanal, EstadoDeCanal, SucesoDeCanal } from './tipos.ts';

const PROGRAMA_VACIO: Programa = { instrucciones: [], etiquetas: [] };
const PALABRAS_AL_EMPEZAR = 8;
const CICLOS_DE_UN_LOTE = 400;

const opcionesDe = ({ bytesDeDatos, datos, registros }: ConfiguracionDeCanal): OpcionesDeMaquina => ({
  ...(bytesDeDatos === undefined ? {} : { bytesDeDatos }),
  ...(datos === undefined ? {} : { datos }),
  ...(registros === undefined ? {} : { registros }),
});

/** Los registros que nombra el programa, en orden, para que la lista no cambie mientras se ejecuta. */
function registrosDe(
  { instrucciones }: Programa,
  { registros = [] }: ConfiguracionDeCanal,
): readonly Registro[] {
  const nombrados = new Map<string, Registro>();
  const usados = instrucciones.flatMap(({ instruccion }) => {
    const destino = destinoDe(instruccion);
    return destino === null ? fuentesDe(instruccion) : [destino, ...fuentesDe(instruccion)];
  });
  for (const { banco, numero } of [...registros, ...usados])
    if (banco === 'f' || numero !== 0) nombrados.set(idDeRegistro({ banco, numero }), { banco, numero });
  return [...nombrados.values()].toSorted((a, b) =>
    a.banco === b.banco ? a.numero - b.numero : a.banco === 'x' ? -1 : 1,
  );
}

function iniciar(configuracion: ConfiguracionDeCanal): EstadoDeCanal {
  const ensamblado = ensamblar(configuracion.programa);
  const programa = ensamblado.correcto ? ensamblado.programa : PROGRAMA_VACIO;
  const { pc, x, f, memoria, parada } = crearMaquina(programa, opcionesDe(configuracion));
  const conDatos = Math.min(configuracion.datos?.length ?? 0, PALABRAS_AL_EMPEZAR, memoria.bytes / 4);
  return {
    configuracion,
    programa,
    errores: ensamblado.correcto ? [] : ensamblado.errores,
    ciclo: 0,
    pc,
    entradas: 0,
    etapas: { if: null, id: null, ex: null, mem: null, wb: null },
    x,
    f,
    memoria,
    parada,
    cuentas: {
      retiradas: 0,
      arranque: 0,
      perdidos: { datos: 0, 'carga-y-uso': 0, control: 0, estructural: 0, 'sin-segmentar': 0 },
      burbujas: 0,
      atajos: 0,
      anuladas: 0,
    },
    burbujas: [],
    filas: [],
    registros: registrosDe(programa, configuracion),
    palabras: Array.from({ length: conDatos }, (_, indice) => DIRECCION_DE_LOS_DATOS + 4 * indice),
  };
}

/** Deja en cada suceso solo las piezas que han cambiado: las demás no tienen nada que contar. */
function conSusPiezas(
  antes: EstadoDeCanal,
  { estado, sucesos }: Transicion<EstadoDeCanal, SucesoDeCanal>,
): Transicion<EstadoDeCanal, SucesoDeCanal> {
  const cambia = (pieza: string): boolean => haCambiado(examinar(antes, pieza), examinar(estado, pieza));
  return {
    estado,
    sucesos: sucesos.map((suceso) => ({ ...suceso, piezas: suceso.piezas.filter(cambia) })),
  };
}

function avanzarHasta(
  antes: EstadoDeCanal,
  basta: (estado: EstadoDeCanal) => boolean,
): Transicion<EstadoDeCanal, SucesoDeCanal> {
  let estado = antes;
  do estado = avanzarCiclo(estado).estado;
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
        piezas: ['cauce', 'cuentas', 'salida', 'burbujas'],
      },
    ],
  };
}

function reducir(estado: EstadoDeCanal, accion: AccionDeCanal): Transicion<EstadoDeCanal, SucesoDeCanal> {
  const [error] = estado.errores;
  if (error !== undefined) {
    const { linea, mensaje } = error;
    return { estado, sucesos: [{ tipo: 'programa-con-errores', linea, mensaje, piezas: [] }] };
  }
  if (estado.parada !== null)
    return { estado, sucesos: [{ tipo: 'ya-termino', ciclo: estado.ciclo, piezas: [] }] };
  switch (accion.tipo) {
    case 'ciclo':
      return conSusPiezas(estado, avanzarCiclo(estado));
    case 'retirar-una': {
      const { retiradas } = estado.cuentas;
      return conSusPiezas(
        estado,
        avanzarHasta(estado, ({ cuentas }) => cuentas.retiradas > retiradas),
      );
    }
    case 'ejecutar-todo':
      return conSusPiezas(
        estado,
        avanzarHasta(estado, () => false),
      );
  }
}

const suma = (cuentas: Readonly<Record<string, number>>): number =>
  Object.values(cuentas).reduce((total, cuantos) => total + cuantos, 0);

/** Los registros y la memoria son los de una máquina que ejecuta las instrucciones de una en una. */
function comoEnOrden(estado: EstadoDeCanal): boolean {
  const { programa, configuracion, cuentas, parada, x, f, memoria } = estado;
  const referencia = ejecutar(programa, crearMaquina(programa, opcionesDe(configuracion)), cuentas.retiradas);
  // Un almacenamiento escribe en MEM, un ciclo antes de terminar en WB.
  const enMem = enLaEtapa(estado.etapas, 'mem');
  const yaEscrito = enMem !== null && claseDe(codigoDe(estado, enMem.indice).operacion) === 'almacenamiento';
  const conMemoria = yaEscrito ? ejecutar(programa, referencia, 1) : referencia;
  const final = parada === null ? null : ejecutar(programa, referencia, 1).parada;
  return (
    referencia.retiradas === cuentas.retiradas &&
    JSON.stringify([referencia.x, referencia.f, conMemoria.memoria]) === JSON.stringify([x, f, memoria]) &&
    JSON.stringify(final) === JSON.stringify(parada)
  );
}

const invariantes: readonly Invariante<EstadoDeCanal>[] = [
  {
    nombre: 'los registros y la memoria quedan como si se hubiera ejecutado de una en una',
    seCumple: comoEnOrden,
    exigible: ({ configuracion }) => configuracion.detectaRiesgos,
  },
  {
    nombre: 'ninguna instrucción adelanta a otra dentro del cauce',
    seCumple: ({ etapas }) => {
      const dentro = (['wb', 'mem', 'ex', 'id', 'if'] as const).flatMap((etapa) => {
        const instruccion = enLaEtapa(etapas, etapa);
        return instruccion === null ? [] : [instruccion.id];
      });
      return dentro.every((id, posicion) => id > (dentro[posicion - 1] ?? 0));
    },
  },
  {
    nombre: 'cada ciclo se explica: termina una instrucción, pasa un hueco o el cauce se está llenando',
    seCumple: ({ ciclo, cuentas: { retiradas, arranque, perdidos }, parada }) => {
      const detenida = parada !== null && parada.causa !== 'fin' && parada.causa !== 'fuera-del-codigo';
      return ciclo === retiradas + arranque + suma(perdidos) + (detenida ? 1 : 0);
    },
  },
];

export const motorDeCanal: Motor<ConfiguracionDeCanal, EstadoDeCanal, AccionDeCanal, SucesoDeCanal> = {
  id: 'lab02/canal',
  iniciar,
  reducir,
  siguiente: ({ errores, parada }) => (errores.length > 0 || parada !== null ? null : { tipo: 'ciclo' }),
  describir,
  reloj: { momento: ({ ciclo }) => ciclo, describir: (ciclo) => `ciclo ${String(ciclo)}` },
  narrar,
  piezas: () => PIEZAS,
  examinar,
  invariantes,
};
