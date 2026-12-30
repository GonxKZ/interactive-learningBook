import type { Mesa } from '../../laboratorios/nucleo/motor.ts';
import { registrar } from '../../laboratorios/nucleo/motor.ts';
import { guardar } from './guardar.ts';
import type { Lenguaje } from './guardar.ts';
import { motor } from './motor.ts';
import type { Accion, Configuracion, Estado, Suceso } from './motor.ts';

/** Si al llegar la última letra ha habido que cambiar los bytes de las de delante. */
const cambia = (lenguaje: Lenguaje, { puntos }: Estado): boolean =>
  guardar(lenguaje, puntos.slice(0, -1)).ancho !== guardar(lenguaje, puntos).ancho;

export const mesaDeLasUnidades: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-unidades-de-codigo',
    titulo: 'Un texto en tres lenguajes',
    resumen:
      'Los bytes con los que Java, CPython y Rust guardan el texto que escribas, y lo que hace cada uno al cortarlo.',
    representa: [
      'Los bytes de cada letra: Latin-1 o UTF-16 en Java, uno, dos o cuatro por letra en CPython, y UTF-8 en Rust.',
      'Lo que contestan `length()`, `len` y `len()`, y lo que ocupa el texto con todo lo que lleva alrededor.',
      'Qué queda al pedir las primeras posiciones con `substring`, con un corte de Python o con un intervalo de Rust.',
    ],
    omite: [
      'Cómo se juntan en la pantalla varios puntos de código. Una astronauta son aquí tres letras.',
      'La versión en UTF-8 que CPython añade a algunos textos cuando alguien se la pide.',
      'El sitio de sobra que tiene un `String` de Rust al que se le han ido añadiendo letras.',
    ],
    fuentes: [
      { recurso: '09-2017-jep-254-compact-strings', lugar: '«Description»' },
      { recurso: '09-2010-pep-0393-flexible-string-repr', lugar: '«Specification»' },
      {
        recurso: '10-2026-the-rust-programming-language-print',
        lugar: '«Storing UTF-8 Encoded Text with Strings»',
      },
      { recurso: 'yergeau-2003-rfc3629-utf8', lugar: '§3' },
    ],
  },
  motor,
  escenarios: [
    {
      id: 'una-entrada',
      titulo: 'Una entrada para el concierto',
      invitacion:
        'Mira qué hace cada lenguaje cuando llegan la eñe, el euro y la clave de sol. Al final, prueba a cortar por otro sitio, y después escribe tu texto.',
      configuracion: { texto: 'niño 5€ 𝄞' },
      horizonte: 12,
      fotogramas: [6, 7, 9, 10],
      prediccion: {
        pregunta: '¿Quién tiene que cambiar los bytes de las demás letras cuando llega la clave de sol?',
        opciones: ['Java y Python', 'Solo Java', 'Solo Python', 'Ninguno'],
        segun: 'esta-historia',
        correcta: ([{ estado }]) =>
          cambia('java', estado) ? (cambia('python', estado) ? 0 : 1) : cambia('python', estado) ? 2 : 3,
        explicacion: ([{ estado }]) =>
          `Java ya iba a dos bytes por culpa del euro, y a la clave le da dos posiciones. Python pasa las demás de dos bytes a cuatro. Al final las letras ocupan ${guardar('java', estado.puntos).bytes} bytes en Java, ${guardar('python', estado.puntos).bytes} en Python y ${guardar('rust', estado.puntos).bytes} en Rust.`,
      },
    },
  ],
};

export default registrar(mesaDeLasUnidades);
