import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { FichaDeMesa, Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { escenariosDeCoherencia } from './escenarios.ts';
import { motorDeCoherencia } from './motor.ts';
import type { Accion, Configuracion, Estado, Suceso } from './tipos.ts';

const PRIMER = 'nagarajan-sorin-hill-wood-2020-primer-2ed';

const ficha: FichaDeMesa = {
  id: 'lab02/coherencia',
  titulo: 'Varias cachés y una sola memoria',
  resumen:
    'Cada núcleo tiene su caché, y la misma línea puede estar en varias. Se ve cada mensaje que hace falta para que nadie lea un valor viejo, quién contesta y quién pierde su copia.',
  representa: [
    'Lo que hace cada caché con su copia en MSI, MESI y MOESI por un bus, y en MESI con directorio. La tabla que se enseña es la que usa la simulación.',
    'Quién manda la línea en cada caso, y si la memoria se queda atrasada.',
    'La línea de 64 bytes viaja entera, con todas las variables que lleva dentro, aunque solo se use una.',
    'Por qué se pide otra vez una línea que se había tenido: porque ha cambiado lo que se busca o porque ha cambiado otra cosa que cae al lado.',
  ],
  omite: [
    'Cada petición acaba antes de que empiece la siguiente. Una máquina de verdad tiene muchas en marcha, y para que no se estorben sus protocolos llevan docenas de estados de paso.',
    'No hay ciclos ni nanosegundos. Lo que tarda cada mensaje depende del procesador, y aquí solo se cuentan.',
    'Entre el núcleo y su caché no hay cola para las escrituras, y cada una espera a tener la línea. Lo que cambia con esa cola está en la mesa del orden de la memoria.',
    'Las cachés nunca se llenan. Una línea se va si se lo pides a un núcleo.',
    'Por el bus, nadie avisa de que echa una copia en S. La memoria sigue creyendo que está repartida, y a quien la lee después le da S aunque sea el único.',
    'Los estados y los mensajes son los del libro de Nagarajan y otros. Los de un procesador concreto se parecen, y pueden ser más.',
  ],
  fuentes: [
    { recurso: PRIMER, lugar: '§6.4.1, pp. 97-99; §7.2-7.4, pp. 113-132; §8.3, pp. 162-166' },
    {
      recurso: 'ref-papamarcos-patel-1984-illinois-mesi',
      lugar: 'ficha del catálogo',
    },
  ],
};

export const mesaDeCoherencia: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha,
  motor: motorDeCoherencia,
  escenarios: escenariosDeCoherencia,
};

export default registrar(mesaDeCoherencia);
