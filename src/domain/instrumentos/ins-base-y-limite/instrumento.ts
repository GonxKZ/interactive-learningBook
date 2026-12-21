import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { FichaDeMesa, Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { escenas } from './escenas.ts';
import { motor } from './motor.ts';
import type { Accion, Configuracion, Estado, Suceso } from './motor.ts';

const ficha: FichaDeMesa = {
  id: 'ins-base-y-limite',
  titulo: 'Tres maneras de repartir la memoria',
  resumen:
    'Un sistema operativo mete varios programas en la misma RAM, y el procesador traduce cada dirección con una base y un límite, con segmentos o con páginas.',
  representa: [
    'La comparación y la suma que hace el procesador en cada acceso, en su orden y con los mismos números que da un x86 de 32 bits con esa base y ese límite.',
    'Los huecos que quedan al cargar y descargar programas, cada trozo en el primer hueco en el que cabe.',
    'El segmento de la pila, que se mide desde su final porque crece hacia abajo.',
    'Lo que se desperdicia en cada reparto: el hueco de en medio, los restos entre segmentos y lo que sobra en el último marco.',
  ],
  omite: [
    'El tiempo. Un procesador compara y suma en paralelo, y copiar un programa entero cuesta muchísimo más que cualquiera de las dos cosas.',
    'Dónde se guarda la tabla de páginas. Aquí está aparte, y en una máquina real ocupa RAM y hay que leerla en cada traducción.',
    'La paginación por demanda. Aquí un programa se carga entero o no se carga.',
    'Que el montón y la pila crecen mientras el programa corre, algo que con segmentos obliga a veces a mudarlos.',
  ],
  fuentes: [
    { recurso: '03-libro-2023-ostep-15-vm-mechanism', lugar: '§15.3 a §15.5' },
    { recurso: '03-libro-2023-ostep-16-vm-segmentation', lugar: '§16.1 a §16.6' },
    { recurso: '03-libro-2023-ostep-18-vm-paging', lugar: '§18.1' },
  ],
};

export const mesaDeRepartos: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha,
  motor,
  escenarios: escenas,
};

export default registrar(mesaDeRepartos);
