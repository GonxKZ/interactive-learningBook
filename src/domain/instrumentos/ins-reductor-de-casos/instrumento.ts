import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { motor } from './motor.ts';
import type { Accion, Configuracion, Estado, Suceso } from './motor.ts';

/** Un pedido que no tiene nada que ver con el fallo, y tres líneas que sí. */
export const PEDIDO: readonly string[] = [
  'fn principal() {',
  '    escribe("Pedido 117");',
  '    sea precio = 250;',
  '    sea unidades = 4;',
  '    sea total = precio * unidades;',
  '    si total > 900 {',
  '        escribe("con descuento");',
  '    }',
  '    escribe(texto(total));',
  '    sea bultos = total / 300;',
  '    escribe(texto(bultos));',
  '    escribe("Gracias");',
  '    var visitas = 9223372036854775807;',
  '    visitas = visitas + 1;',
  '    escribe(texto(visitas));',
  '}',
];

/** Se desborda en el bucle. Sin el bucle, `cajas` se queda en cero y falla la división. */
export const CAJAS: readonly string[] = [
  'fn principal() {',
  '    var pasos = 9223372036854775800;',
  '    var cajas = 0;',
  '    para i en 0..20 {',
  '        pasos = pasos + 1;',
  '        cajas = cajas + 1;',
  '    }',
  '    si cajas > 10 {',
  '        escribe("hay de sobra");',
  '    }',
  '    escribe(texto(pasos));',
  '    escribe(texto(120 / cajas));',
  '}',
];

const cual = (una: number, otra: number): number => (una < otra ? 0 : una > otra ? 1 : 2);

export const mesaDelReductor: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-reductor-de-casos',
    titulo: 'Quitar hasta que no sobre nada',
    resumen:
      'Un programa de L que falla, y un reductor que le va quitando líneas. Después de cada prueba ejecuta lo que queda. Si sigue fallando, las líneas no vuelven. Si no, se ponen otra vez. También puedes elegir tú las que quitas.',
    representa: [
      'El algoritmo `ddmin`, que empieza con trozos grandes y los parte cuando ya no puede quitar ninguno.',
      'Que lo que se exige en cada prueba decide a qué programa se llega.',
      'Que al acabar no sobra ninguna línea suelta, y puede sobrar un grupo.',
    ],
    omite: [
      'Los reductores para C, que además de borrar cambian el programa. Meten una función dentro de otra o quitan un parámetro.',
      'Lo que cuesta cada prueba. Aquí es ejecutar un programa de L de unas pocas líneas, y con un compilador de verdad es compilar.',
    ],
    fuentes: [
      {
        recurso: '06-2012-regehr-et-al-test-case-reduction-c-compiler-bugs-creduce',
        lugar: '§3 y §4, p. 3',
      },
    ],
  },
  motor,
  escenarios: [
    {
      id: 'a-trozos',
      titulo: 'A trozos o de una en una',
      invitacion:
        'Un programa de dieciséis líneas se desborda. A un lado se quitan trozos, primero grandes y luego más pequeños. Al otro, las líneas de una en una.',
      configuracion: { programa: PEDIDO, criterio: 'mismo-fallo', estrategia: 'a-trozos' },
      comparar: {
        rotulos: ['A trozos', 'De una en una'],
        configuracion: { programa: PEDIDO, criterio: 'mismo-fallo', estrategia: 'de-una-en-una' },
      },
      horizonte: 70,
      prediccion: {
        segun: 'las-dos-historias',
        pregunta: '¿Cuál de los dos dejará el programa más corto?',
        opciones: ['El que quita trozos', 'El que quita de una en una', 'Los dos llegan al mismo'],
        correcta: ([{ estado: trozos }, { estado: sueltas }]) =>
          cual(trozos.quedan.length, sueltas.quedan.length),
        explicacion: ([{ estado: trozos }, { estado: sueltas }]) =>
          `A trozos quedan ${trozos.quedan.length} líneas después de ${trozos.pruebas.length} pruebas, y de una en una, ${sueltas.quedan.length} después de ${sueltas.pruebas.length}. La declaración de \`total\` no se puede quitar mientras otra línea la use, y la primera línea de un \`si\` no se va sin su llave.`,
      },
      fotogramas: [0, 1, 2, 4, 8, 24],
    },
    {
      id: 'otro-fallo',
      titulo: 'Que falle, por lo que sea',
      invitacion:
        'Este programa se desborda dentro de un bucle. A un lado vale cualquier programa más corto que falle. Al otro, solo los que se desbordan.',
      configuracion: { programa: CAJAS, criterio: 'cualquier-fallo', estrategia: 'a-trozos' },
      comparar: {
        rotulos: ['Que falle', 'Que falle por lo mismo'],
        configuracion: { programa: CAJAS, criterio: 'mismo-fallo', estrategia: 'a-trozos' },
      },
      horizonte: 70,
      prediccion: {
        segun: 'las-dos-historias',
        pregunta: '¿Acabarán los dos en el mismo programa?',
        opciones: ['Sí', 'No'],
        correcta: ([{ estado: una }, { estado: otra }]) =>
          una.quedan.join(' ') === otra.quedan.join(' ') ? 0 : 1,
        explicacion: ([{ estado: una }, { estado: otra }]) =>
          una.fallo === otra.fallo
            ? 'Los dos acaban fallando por lo mismo.'
            : `El primero ha llegado a ${una.quedan.length} líneas que ya no hablan del desbordamiento. Al quitar el bucle, \`cajas\` se quedó en cero y la división empezó a fallar. Eso también era fallar, y lo dio por bueno.`,
      },
      fotogramas: [0, 1, 3, 6, 21],
    },
    {
      id: 'a-mano',
      titulo: 'Termínalo tú',
      invitacion:
        'De una en una, el reductor se para antes de tiempo. Déjalo llegar al final. Después toca las líneas que te sobren y prueba sin ellas.',
      configuracion: { programa: PEDIDO, criterio: 'mismo-fallo', estrategia: 'de-una-en-una' },
      horizonte: 70,
      prediccion: {
        segun: 'esta-historia',
        pregunta: '¿Se podrá quitar alguna línea sola del programa que deje?',
        opciones: ['Sí', 'No'],
        correcta: ([{ estado }]) => (estado.acabado ? 1 : 0),
        explicacion: ([{ estado }]) =>
          `Quedan ${estado.quedan.length} líneas, y se ha probado sin cada una. Varias de ellas sobran si se quitan juntas.`,
      },
      fotogramas: [0, 5, 20, 55],
    },
  ],
};

export default registrar(mesaDelReductor);
