/** Qué reproduce la mesa `cerrojos`, qué deja fuera y de dónde sale. */
import type { FichaDeMesa } from '../../nucleo/motor.ts';

export const ficha: FichaDeMesa = {
  id: 'lab09/cerrojos',
  titulo: 'De uno en uno',
  resumen:
    'Varios hilos quieren usar lo mismo y solo puede hacerlo uno cada vez. Busca un orden en el que entren dos o en el que no entre nadie, y la mesa te dice si existe y cuál es el más corto.',
  representa: [
    'Los algoritmos de Dekker, Peterson y la panadería de Lamport, los cerrojos giratorios con `exchange` y con turno, el de Mellor-Crummey y Scott, y el `mutex` sobre `futex` de Drepper, con un acceso a la memoria en cada paso.',
    'Todos los órdenes posibles. La mesa los recorre enteros antes de decir que algo no puede pasar.',
    'El búfer de escrituras de x86-64, según x86-TSO. Un `store` que no es `seq_cst` tarda en llegar a los demás.',
    'El interbloqueo, con dos cerrojos y con los filósofos de Dijkstra.',
    'La variable de condición y `futex`, que se duermen y sueltan o comprueban en un solo paso.',
  ],
  omite: [
    'Cada hilo entra una sola vez. Las pruebas comprueban lo mismo dejándolos volver sin fin (en la panadería, unas pocas veces, porque los números crecen), pero aquí la historia no acabaría nunca.',
    'Que el búfer se llene. El de un procesador tiene un tamaño, y el de esta mesa no. Aquí no se nota, porque un hilo que entra una vez escribe poco. En las pruebas, sí: con `release` y `acquire`, un hilo de Dekker o de Peterson puede entrar y salir una y otra vez sin que llegue a la memoria nada de lo que escribe. Cada vuelta sería una situación nueva y la búsqueda no acabaría. Allí caben cuatro escrituras.',
    'Las vueltas de un bucle de espera que no salen. No cambian ningún valor, y solo se cuenta la lectura con la que el hilo sale. Con `exchange`, cada una de esas vueltas también es una escritura, y ese tráfico no se ve aquí.',
    'ARMv8 y los demás órdenes que C++ permite.',
    'Lo que tarda cada cosa y a quién le da procesador el sistema. Un cerrojo giratorio va muy mal si el que lo tiene se queda sin núcleo, y aquí no se nota.',
    'Los despertares sin aviso, que POSIX permite. Por eso hay que volver a mirar la condición al despertar, como hace el bucle.',
    '`futex` no promete a quién despierta. Aquí es siempre al que lleva más tiempo dormido.',
  ],
  fuentes: [
    { recurso: 'dijkstra-1965-ewd123', lugar: '§2.1 y §2.2' },
    { recurso: '03-libro-2023-ostep-28-threads-locks', lugar: '§28.7, recuadro sobre Dekker y Peterson' },
    {
      recurso: '03-libro-2023-ostep-30-threads-cv',
      lugar: '§30.1, consejo sobre avisar con el cerrojo cogido',
    },
    { recurso: '03-libro-2023-ostep-31-threads-sema', lugar: '§31.6, los filósofos' },
    { recurso: 'lamport-1974-bakery', lugar: 'pp. 453 y 454' },
    { recurso: 'mellor-crummey-scott-1991-mcs', lugar: '§2.1 a §2.4' },
    { recurso: '03-paper-2011-drepper-futex-2011', lugar: '§5 y §6' },
    { recurso: 'sewell-2010-x86tso', lugar: '§3' },
  ],
};
