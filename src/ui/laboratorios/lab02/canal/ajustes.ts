/** Lo que se puede cambiar en la mesa libre antes de empezar. */
import type { ConfiguracionDeCanal } from '#dominio/laboratorios/lab02/canal/tipos.ts';
import { ensamblar } from '#dominio/laboratorios/lab02/comun/riscv/ensamblador.ts';
import type { Ajuste } from '#ui/laboratorio/vista.ts';

type SiONo =
  'segmentado' | 'detectaRiesgos' | 'adelantamiento' | 'puertoUnicoDeMemoria' | 'bancoEnDosMitades';

const siONo = (id: SiONo, rotulo: string, ayuda: string): Ajuste<ConfiguracionDeCanal> => ({
  clase: 'activar',
  id,
  rotulo,
  ayuda,
  leer: (configuracion) => configuracion[id],
  poner: (configuracion, valor) => ({ ...configuracion, [id]: valor }),
});

const ETAPA_DEL_SALTO = ['id', 'ex', 'mem'] as const;

export const ajustes: readonly Ajuste<ConfiguracionDeCanal>[] = [
  {
    clase: 'texto',
    id: 'programa',
    rotulo: 'El programa',
    ayuda: 'En ensamblador de RISC-V, una instrucción por renglón. Las etiquetas llevan dos puntos.',
    renglones: 10,
    leer: ({ programa }) => programa,
    poner: (configuracion, programa) => {
      const ensamblado = ensamblar(programa);
      const [error] = ensamblado.correcto ? [] : ensamblado.errores;
      return error === undefined
        ? { ...configuracion, programa }
        : { error: `En la línea ${String(error.linea)}: ${error.mensaje}` };
    },
  },
  siONo(
    'adelantamiento',
    'Los atajos conectados',
    'Llevan un resultado a la ALU sin pasar por el banco de registros.',
  ),
  {
    clase: 'elegir',
    id: 'resolucionDeSalto',
    rotulo: 'El salto se decide en',
    ayuda: 'Cuanto antes se sepa, menos instrucciones de más habrán entrado.',
    opciones: ETAPA_DEL_SALTO.map((etapa) => ({ valor: etapa, rotulo: etapa.toUpperCase() })),
    leer: ({ resolucionDeSalto }) => resolucionDeSalto,
    poner: (configuracion, valor) => ({
      ...configuracion,
      resolucionDeSalto: ETAPA_DEL_SALTO.find((etapa) => etapa === valor) ?? configuracion.resolucionDeSalto,
    }),
  },
  siONo('segmentado', 'Cinco a la vez', 'Si se quita, no entra ninguna hasta que sale la anterior.'),
  siONo('detectaRiesgos', 'Alguien vigila', 'ID detiene a la que lee un registro que aún no está escrito.'),
  siONo(
    'puertoUnicoDeMemoria',
    'Una sola memoria',
    'Las instrucciones y los datos comparten el mismo puerto.',
  ),
  siONo(
    'bancoEnDosMitades',
    'Se lee lo recién escrito',
    'WB escribe en la primera mitad del ciclo e ID lee en la segunda.',
  ),
];
