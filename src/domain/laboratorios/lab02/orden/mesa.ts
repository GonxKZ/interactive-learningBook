import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { FichaDeMesa, Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { escenariosDeOrden } from './escenarios.ts';
import { motorDeOrden } from './motor.ts';
import type { AccionDeOrden, ConfiguracionDeOrden, EstadoDeOrden, SucesoDeOrden } from './motor.ts';

const ficha: FichaDeMesa = {
  id: 'lab02/orden',
  titulo: 'Búfer de almacenamiento y modelos de orden de memoria',
  resumen:
    'Permite intercalar hilos y vaciar sus bandejas de salida FIFO para comparar la consistencia secuencial con x86-TSO, el reenvío local, MFENCE, LOCK y la diferencia frente a la coherencia de caché.',
  representa: [
    'La máquina operacional exacta de x86-TSO (Sewell y otros, 2010, §3.1): ejecución en orden por hilo, bandejas de escritura FIFO, reenvío de la escritura más reciente del propio hilo, barrera MFENCE e instrucciones LOCK.',
    'La consistencia secuencial como caso límite sin bandejas de salida.',
    'La capa de cachés coherentes MESI detrás de las bandejas para mostrar que SWMR no implica consistencia secuencial.',
  ],
  omite: [
    'Modelos más débiles que x86-TSO (Armv8 y RISC-V) y los órdenes de memoria del lenguaje C++, que pertenecen al laboratorio 9.',
    'Escrituras no temporales (`MOVNTI`), accesos sin alinear o tamaños mixtos, que quedan fuera del alcance de x86-TSO (Sewell y otros, §1).',
  ],
  fuentes: [
    { recurso: 'sewell-2010-x86tso', lugar: '§3.1 y §3.2, pp. 4-6' },
    { recurso: 'intel-2026-sdm-vol3a', lugar: '§11.2.3.4 y §11.2.3.5, pp. 325-326' },
    { recurso: 'nagarajan-sorin-hill-wood-2020-primer-2ed', lugar: 'caps. 3 y 4, pp. 22-45' },
    {
      recurso: 'ref-adve-gharachorloo-1996-consistency-tutorial',
      lugar: 'tutorial de modelos de consistencia',
    },
  ],
};

export const mesaDeOrden: Mesa<ConfiguracionDeOrden, EstadoDeOrden, AccionDeOrden, SucesoDeOrden> = {
  ficha,
  motor: motorDeOrden,
  escenarios: escenariosDeOrden,
};

export default registrar(mesaDeOrden);
