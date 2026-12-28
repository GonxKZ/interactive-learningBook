import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { motor, proporcion } from './motor.ts';
import type { Accion, Configuracion, Estado, Suceso } from './motor.ts';
import type { Funcion } from './mutantes.ts';

export const BISIESTO: Funcion = {
  nombre: 'bisiesto',
  parametros: 1,
  fuente: `fn bisiesto(a: Ent) -> Bool {
    devuelve a % 4 == 0 y (a % 100 != 0 o a % 400 == 0);
}`,
};

/** Deja una nota entre 0 y 100. Tres de sus mutantes hacen exactamente lo mismo que ella. */
export const NOTA: Funcion = {
  nombre: 'nota',
  parametros: 1,
  fuente: `fn nota(n: Ent) -> Ent {
    si n < 0 { devuelve 0; }
    si n > 100 { devuelve 100; }
    devuelve n;
}`,
};

const vivos = ({ muertos }: Estado): number => muertos.filter((prueba) => prueba === null).length;

export const mesaDeMutantes: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-mutantes-de-l',
    titulo: '¿Lo notarían tus pruebas?',
    resumen:
      'Una función de L y sus mutantes, que son copias con una sola cosa cambiada. Cada prueba llama a la función con un número y se la pasa también a los mutantes. El que da otro resultado muere. Los que quedan vivos son errores que tus pruebas no verían. Escribe tú las pruebas.',
    representa: [
      'Que unas pruebas se pueden medir estropeando el programa a propósito.',
      'Que recorrer todas las líneas no basta para notar un cambio.',
      'Que hay cambios que no cambian nada, y a esos no los mata nadie.',
    ],
    omite: [
      'Los cambios más grandes, como quitar una línea entera o llamar a otra función.',
      'Lo que cuesta. Con un programa grande hay miles de mutantes, y con cada uno se pasan todas las pruebas.',
    ],
    fuentes: [{ recurso: 'mckenney-2026-perfbook', lugar: '§9.5.5.3, p. 192' }],
  },
  motor,
  escenarios: [
    {
      id: 'cuatro-anos',
      titulo: 'Cuatro años',
      invitacion:
        'La función dice si un año es bisiesto. Tiene catorce mutantes. Las dos primeras pruebas son 2023 y 2024, que es lo que escribiría cualquiera. Luego vienen 1900 y 2000. Si tocas un mutante, se ve qué da él.',
      configuracion: { funcion: BISIESTO, pruebas: [['2023'], ['2024'], ['1900'], ['2000']] },
      horizonte: 4,
      prediccion: {
        segun: 'esta-historia',
        pregunta: '¿Cuántos mutantes quedarán vivos después de los cuatro años?',
        opciones: ['Ninguno', 'Uno o dos', 'Más de dos'],
        correcta: ([{ estado }]) => (vivos(estado) === 0 ? 0 : vivos(estado) < 3 ? 1 : 2),
        explicacion: ([{ estado }]) => {
          const primeros = estado.muertos.filter((prueba) => prueba !== null && prueba < 3).length;
          return `Los dos primeros años matan a ${primeros} de ${estado.muertos.length}. A los otros solo los distinguen los años que acaban en dos ceros. Al final ${vivos(estado) === 0 ? 'no queda ninguno' : `quedan ${vivos(estado)}`}.`;
        },
      },
      fotogramas: [0, 1, 2, 3, 4],
    },
    {
      id: 'lejos-o-cerca',
      titulo: 'Lejos del borde o pegadas a él',
      invitacion:
        '`nota` deja un número entre 0 y 100. Las tres pruebas de la izquierda pasan por todas sus líneas. Las de la derecha también, y están pegadas a los números en los que cambia de idea.',
      configuracion: { funcion: NOTA, pruebas: [['-5'], ['50'], ['150']] },
      comparar: {
        rotulos: ['Lejos del borde', 'Pegadas al borde'],
        configuracion: { funcion: NOTA, pruebas: [['-1'], ['50'], ['101']] },
      },
      horizonte: 3,
      prediccion: {
        segun: 'las-dos-historias',
        pregunta: '¿Cuáles matarán más mutantes?',
        opciones: [
          'Las de lejos',
          'Las pegadas al borde',
          'Las dos los mismos, porque pasan por las mismas líneas',
        ],
        correcta: ([{ estado: lejos }, { estado: cerca }]) =>
          vivos(lejos) < vivos(cerca) ? 0 : vivos(lejos) > vivos(cerca) ? 1 : 2,
        explicacion: ([{ estado: lejos }, { estado: cerca }]) =>
          `Las de lejos matan el ${proporcion(lejos)} % y las pegadas, el ${proporcion(cerca)} %. Si alguien escribe 101 donde ponía 100, con 150 no se nota y con 101 sí.`,
      },
      fotogramas: [0, 1, 2, 3],
    },
    {
      id: 'los-que-no-mueren',
      titulo: 'Los que no mueren',
      invitacion:
        'La misma función, con nueve pruebas que cubren todos los bordes y sus alrededores. Cuando se acaben puedes seguir tú.',
      configuracion: {
        funcion: NOTA,
        pruebas: [['-5'], ['-1'], ['0'], ['1'], ['50'], ['99'], ['100'], ['101'], ['150']],
      },
      horizonte: 9,
      prediccion: {
        segun: 'esta-historia',
        pregunta: '¿Conseguirán matarlos a todos?',
        opciones: ['Sí', 'No'],
        correcta: ([{ estado }]) => (vivos(estado) === 0 ? 0 : 1),
        explicacion: ([{ estado }]) =>
          vivos(estado) === 0
            ? 'No queda ninguno.'
            : `Quedan ${vivos(estado)}, y no hay ningún número que los mate. Uno pone \`<=\` donde había \`<\`. Solo podría notarse con el cero, y con el cero devuelve cero, que es lo que salía antes.`,
      },
      fotogramas: [0, 2, 4, 9],
    },
  ],
};

export default registrar(mesaDeMutantes);
