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
    'La comparación y la suma que hace el procesador en cada acceso, con los mismos números que da un x86 de 32 bits con esa base y ese límite.',
    'Los huecos que quedan al cargar y descargar programas, cada trozo en el primer hueco en el que cabe.',
    'El segmento de la pila, que se mide desde su final porque crece hacia abajo.',
    'Lo que se desperdicia en cada reparto: el hueco de en medio, los restos entre segmentos y lo que sobra en el último marco.',
  ],
  omite: [
    'El tiempo. Aquí la comparación y la suma se cuentan una detrás de otra, y un procesador hace las dos a la vez. Copiar un programa entero cuesta muchísimo más que cualquiera de ellas.',
    'Dónde se guarda la tabla de páginas. Aquí está aparte y es una lista seguida. En una máquina real ocupa RAM, suele ir partida en varios niveles y hay que leerla para traducir.',
    'La paginación por demanda. Aquí un programa se carga entero o no se carga.',
    'Lo que deja escrito un programa al irse. Un sistema operativo borra esa memoria antes de dársela a otro.',
    'Que dos programas pueden compartir un segmento, por ejemplo el del código.',
    'Que el montón y la pila crecen mientras el programa corre, algo que con segmentos obliga a veces a mudarlos.',
  ],
  fuentes: [
    { recurso: '03-libro-2023-ostep-15-vm-mechanism', lugar: '§15.3 a §15.6' },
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
