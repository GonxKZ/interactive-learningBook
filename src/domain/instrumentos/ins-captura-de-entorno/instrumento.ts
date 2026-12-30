import type { Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import { motor } from './motor.ts';
import type { Accion, Configuracion, Estado, Suceso } from './motor.ts';

/** El contador del capítulo, con una llamada a `suma` antes de que vuelva quien la ha creado. */
const CONTADOR = `estructura Par { suma: fn(), lee: fn() -> Ent }

fn contador() -> Par {
    var n = 0;
    sea suma = fn() { n = n + 1; };
    sea lee = fn() -> Ent { devuelve n; };
    suma();
    devuelve Par { suma: suma, lee: lee };
}

fn principal() {
    sea a = contador();
    a.suma();
    escribe(texto(a.lee()));
}
`;

const escrito = ({ ejecucion }: Estado): string => ejecucion.nucleo.salida.join(' ');

export const mesaDeLaCaptura: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-captura-de-entorno',
    titulo: 'La variable que se va de la pila',
    resumen:
      'Un programa de L que crea funciones, con la pila y los enlaces por los que encuentran sus variables.',
    representa: [
      'Dónde está cada variable: en la ranura de su marco y, si alguien la ha capturado, en su enlace cuando el marco se va.',
      'Que dos funciones que capturan la misma variable llevan el mismo enlace, y que cada llamada tiene el suyo.',
      'La máquina es la de L, y lo que se ve es lo que tiene en su pila en cada momento.',
    ],
    omite: [
      'Las instrucciones de la máquina, que están en el instrumento de su capítulo. Aquí cada paso son varias.',
      'Los valores que pasan por la pila para hacer una cuenta. Solo salen los que llevan algún enlace.',
      'Quién recoge los enlaces que ya no usa nadie, y cuándo.',
    ],
    fuentes: [
      { recurso: '06-2005-ierusalimschy-implementation-of-lua-5-0', lugar: 'pp. 8 y 9' },
      { recurso: '06-2021-nystrom-crafting-interpreters-25-closures', lugar: '§25.2 y §25.4' },
    ],
  },
  motor,
  escenarios: [
    {
      id: 'contador',
      titulo: 'Un contador que sobrevive a quien lo creó',
      invitacion:
        '`contador` crea dos funciones que usan su `n`, y después vuelve. Mira qué le pasa a `n`. Luego escribe tu programa.',
      configuracion: { fuente: CONTADOR },
      horizonte: 24,
      fotogramas: [2, 4, 6, 8, 10],
      prediccion: {
        pregunta: '¿Qué escribe el programa?',
        opciones: ['0', '1', '2'],
        segun: 'esta-historia',
        correcta: ([{ estado }]) => ({ 0: 0, 1: 1, 2: 2 })[escrito(estado)] ?? 0,
        explicacion: ([{ estado }]) =>
          `Escribe ${escrito(estado)}. \`suma\` y \`lee\` llevan el mismo enlace. El primer cambio se hizo en la pila, con \`contador\` en marcha, y el segundo dentro del enlace, y \`lee\` ve los dos. Si cada una se hubiera llevado una copia, saldría un 0.`,
      },
    },
  ],
};

export default registrar(mesaDeLaCaptura);
