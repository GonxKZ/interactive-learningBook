import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { FichaDeMesa, Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { escenariosDeOrden } from './escenarios.ts';
import { motorDeOrden } from './motor.ts';
import type { Accion, Configuracion, Estado, Suceso } from './tipos.ts';

const ficha: FichaDeMesa = {
  id: 'lab02/orden',
  titulo: 'Lo que ve cada núcleo, y cuándo',
  resumen:
    'Dos, tres o cuatro núcleos comparten unas variables, y las escrituras de cada uno esperan en un búfer antes de que las vean los demás. El lector decide qué pasa en cada momento y va apuntando en qué puede acabar el programa.',
  representa: [
    'El modelo x86-TSO de Sewell y otros: cada núcleo hace sus instrucciones por orden, sus escrituras salen del búfer por orden, y una lectura toma antes lo que haya en su propio búfer.',
    'La barrera `mfence` y las instrucciones que llevan `lock`, como `xchg`, que no pasan mientras queden escrituras en el búfer.',
    'La consistencia secuencial, que es la misma máquina sin búferes.',
    'Todos los finales a los que se puede llegar. La respuesta a cada pregunta sale de recorrer todas las historias.',
  ],
  omite: [
    'Dice qué puede salir y no cuántas veces. En una máquina de verdad unos finales salen a millones y otros casi nunca.',
    'Los búferes no se llenan. Los de un Zen 4 tienen 64 sitios.',
    'Un procesador adelanta también las lecturas, y vigila que no se note. Aquí se hacen por orden, que es lo que se ve desde fuera en un x86.',
    'Arm y RISC-V dejan que se crucen más accesos, y sus búferes no tienen por qué vaciarse por orden.',
    'Los programas son instrucciones del procesador. Si se escriben en C o en C++, el compilador puede cambiar el orden antes, y lo que está permitido lo dice el lenguaje.',
    'Las escrituras que no pasan por la caché, como `movnti`, y las de copiar cadenas no siguen estas reglas.',
  ],
  fuentes: [
    { recurso: 'sewell-2010-x86tso', lugar: '§2 y §3' },
    { recurso: 'intel-2026-sdm-vol3a', lugar: '§11.2.2, §11.2.3 y §11.2.5' },
    { recurso: 'nagarajan-sorin-hill-wood-2020-primer-2ed', lugar: '§3.4 y §4.1-4.3, pp. 22-46' },
    { recurso: 'amd-2023-sog-zen4-57647', lugar: '§2.12, p. 39' },
  ],
};

export const mesaDeOrden: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha,
  motor: motorDeOrden,
  escenarios: escenariosDeOrden,
};

export default registrar(mesaDeOrden);
