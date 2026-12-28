import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { motor } from './motor.ts';
import type { Accion, Configuracion, Estado, Suceso } from './motor.ts';

export const mesaDelTelar: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-busqueda-hacia-atras',
    titulo: 'Buscar leyendo el patrón al revés',
    resumen:
      'Las columnas F y L de un texto corto. Por cada letra del patrón, las filas que valen saltan de L a F y quedan otra vez seguidas.',
    representa: [
      'Los saltos y los dos extremos salen de las mismas dos cuentas que en el programa del capítulo.',
      'Las letras iguales saltan sin cruzarse, y por eso basta con mover los dos extremos.',
      'La búsqueda se para en cuanto no queda ninguna fila, aunque falten letras por leer.',
    ],
    omite: [
      'Las cuentas se hacen aquí recorriendo la columna. En un índice de verdad están apuntadas cada pocas filas.',
      'Dice cuántas veces está el patrón y no en qué sitios. Para eso hay que guardar además algunos números.',
    ],
    fuentes: [
      { recurso: 'ferragina-manzini-2000-fmindex', lugar: 'p. 3' },
      { recurso: 'jhu-langmead-2015-bwt', lugar: 'pp. 13, 14 y 24' },
    ],
  },
  motor,
  escenarios: [
    {
      id: 'dos-patrones',
      titulo: 'Uno que está y otro que no',
      invitacion:
        'El texto es «patata». Las dos búsquedas tienen cuatro letras y la misma última. Mira cuántas filas quedan después de cada una.',
      configuracion: { texto: 'patata', patron: 'pata' },
      comparar: {
        rotulos: ['Buscar «pata»', 'Buscar «tapa»'],
        configuracion: { texto: 'patata', patron: 'tapa' },
      },
      horizonte: 4,
      fotogramas: [0, 1, 2, 3, 4],
      prediccion: {
        pregunta: '¿Cuántas letras de «tapa» hay que leer para saber que no está?',
        opciones: ['Una', 'Dos', 'Tres', 'Las cuatro'],
        segun: 'las-dos-historias',
        correcta: ([, { estado }]) => estado.leidas - 1,
        explicacion: ([, { estado }]) =>
          `Han hecho falta ${estado.leidas}. «${estado.patron.slice(-estado.leidas)}» no sale en ningún sitio, porque delante de «pa» lo único que hay es el principio del texto. La que queda ya no se mira.`,
      },
    },
    {
      id: 'libre',
      titulo: 'Escribe tú el texto y el patrón',
      invitacion:
        'Con un texto más largo hay más filas, y las letras que se leen siguen siendo las del patrón.',
      configuracion: { texto: 'patata', patron: 'ata' },
      horizonte: 8,
      fotogramas: [0, 3],
    },
  ],
};

export default registrar(mesaDelTelar);
