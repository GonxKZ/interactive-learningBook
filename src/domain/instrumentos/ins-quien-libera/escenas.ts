import type { Escenario } from '../../laboratorios/nucleo/motor.ts';
import type { Accion, Configuracion, Estado, Linea } from './maquina.ts';

const crear = (en: string): Linea => ({ hace: 'crear', en });
const mirar = (cual: string): Linea => ({ hace: 'mirar', cual });
const hueco = (id: string): Linea => ({ hace: 'hueco', id });
const guardarB: Linea = { hace: 'guardar', cual: 'b' };

const programa = (lineas: readonly Linea[]): Configuracion => ({ lineas, falla: false, puestos: [] });

export const escenarios: readonly [
  Escenario<Configuracion, Estado, Accion>,
  ...Escenario<Configuracion, Estado, Accion>[],
] = [
  {
    id: 'prestar-y-ceder',
    titulo: 'Una función que lo devuelve y otra que se lo queda',
    invitacion:
      'Ejecútalo primero tal como está. Después pon los `free` que falten en los huecos y vuelve a ejecutarlo.',
    configuracion: programa([
      crear('a'),
      crear('b'),
      mirar('a'),
      hueco('1'),
      guardarB,
      hueco('2'),
      mirar('a'),
      hueco('3'),
    ]),
    // Seis pasos sin ningún `free`. Al final caben dos papelitos, que son dos pasos, y la segunda vuelta con ellos.
    horizonte: 16,
    fotogramas: [0, 2, 4, 6],
    prediccion: {
      pregunta: '¿Qué se queda sin liberar tal como está, sin ningún `free`?',
      opciones: ['Nada', 'El trozo de `a`', 'El trozo de `b`', 'Los dos'],
      segun: 'esta-historia',
      correcta: ([{ estado }]) => {
        const perdidos = estado.fin?.como === 'fuga' ? estado.fin.trozos : [];
        if (perdidos.length > 1) return 3;
        return perdidos.includes('a') ? 1 : perdidos.includes('b') ? 2 : 0;
      },
      explicacion: ([{ estado }]) =>
        estado.trozos
          .map(({ nombre, liberado }) =>
            liberado
              ? `El trozo de \`${nombre}\` lo ha liberado la función que se quedó con él.`
              : `El de \`${nombre}\` solo se ha prestado, y sigue siendo de \`main\`.`,
          )
          .join(' '),
    },
  },
  {
    id: 'el-minimo',
    titulo: 'Los `free` justos por los dos caminos',
    invitacion:
      'Ejecuta los dos caminos, el bueno y el malo, y apunta qué se pierde en cada uno. Después coloca los `free`.',
    configuracion: programa([
      crear('a'),
      crear('b'),
      { hace: 'si-falla', dentro: [hueco('1'), { hace: 'salir' }] },
      { hace: 'copiar', en: 'c', de: 'a' },
      mirar('c'),
      hueco('2'),
      guardarB,
      hueco('3'),
    ]),
    // Siete pasos sin ningún `free`. Al final caben tres papelitos y la segunda vuelta, que gasta uno por el camino bueno.
    horizonte: 18,
    fotogramas: [0, 3, 5, 7],
  },
];
