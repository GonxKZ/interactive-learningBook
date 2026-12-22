import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { motor } from './motor.ts';
import type { Accion, Configuracion, Estado, Suceso } from './motor.ts';

const INSERCION: Configuracion = {
  algoritmo: 'insercion',
  entrada: 'al-azar',
  desde: 125,
  hasta: 2000,
  avance: 'doblar',
  semilla: 2026,
};

const FIBONACCI: Configuracion = {
  algoritmo: 'fib-recursiva',
  entrada: 'en-orden',
  desde: 10,
  hasta: 25,
  avance: 'sumar-uno',
  semilla: 2026,
};

const BUSCAR: Configuracion = {
  algoritmo: 'uno-a-uno',
  entrada: 'en-orden',
  desde: 1,
  hasta: 1024,
  avance: 'doblar',
  semilla: 2026,
};

/** Los pasos de la última fila, entre los de la penúltima. */
const ultimoSalto = ({ filas }: Estado): number => (filas.at(-1)?.pasos ?? 0) / (filas.at(-2)?.pasos ?? 1);

export const mesaDelContador: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-contador-de-pasos',
    titulo: 'Contador de pasos',
    resumen: 'Un algoritmo se ejecuta entero una y otra vez con más datos, y un contador apunta los pasos.',
    representa: [
      'Los algoritmos del capítulo, ejecutados de verdad en tu navegador con la misma cuenta que llevan los programas en C.',
      'Cuántas veces más trabajo hay cada vez que crecen los datos.',
    ],
    omite: [
      'El tiempo. Dos comparaciones cuentan igual aunque una espere a la memoria y la otra no.',
      'El resto de operaciones. Se cuenta solo la que más se repite, y las demás van con ella.',
      'Las listas del programa en C. Aquí se barajan de otra manera, y las cuentas al azar se parecen a las suyas sin ser iguales.',
    ],
    fuentes: [{ recurso: 'shaffer-2013-dsa-cpp-3ed', lugar: '§3.1 a §3.4' }],
  },
  motor,
  escenarios: [
    {
      id: 'insercion-contra-mezcla',
      titulo: 'Inserción contra mezcla',
      invitacion:
        'Las dos ordenan la misma lista barajada. Mira por cuánto se multiplica cada una al doblar `n`.',
      configuracion: INSERCION,
      comparar: {
        rotulos: ['Inserción', 'Mezcla'],
        configuracion: { ...INSERCION, algoritmo: 'mezcla' },
      },
      horizonte: 5,
      fotogramas: [0, 1, 2, 5],
    },
    {
      id: 'en-orden-o-al-reves',
      titulo: 'La misma inserción, con la lista en orden y al revés',
      invitacion: 'El algoritmo no cambia. Lo único distinto es cómo viene la lista.',
      configuracion: { ...INSERCION, entrada: 'en-orden' },
      comparar: {
        rotulos: ['En orden', 'Al revés'],
        configuracion: { ...INSERCION, entrada: 'al-reves' },
      },
      horizonte: 5,
      fotogramas: [0, 1, 5],
    },
    {
      id: 'fib-uno-a-uno',
      titulo: 'Un número de Fibonacci más',
      invitacion: 'Aquí `n` sube de uno en uno. Mira cuántas llamadas más hacen falta cada vez.',
      configuracion: FIBONACCI,
      comparar: {
        rotulos: ['Con la definición', 'Con una tabla'],
        configuracion: { ...FIBONACCI, algoritmo: 'fib-con-tabla' },
      },
      horizonte: 16,
      fotogramas: [0, 1, 8, 16],
      prediccion: {
        segun: 'esta-historia',
        pregunta: '¿Cuántas llamadas hace cada `n` comparado con el anterior, usando la definición?',
        opciones: [
          'Una más',
          'Unas 1,6 veces las del anterior',
          'El doble justo',
          'Cuatro veces las del anterior',
        ],
        correcta: ([{ estado }]) =>
          [Infinity, 1.7, 2.1].findIndex((hasta) => ultimoSalto(estado) < hasta) + 1,
        explicacion: ([{ estado }]) =>
          `Unas ${ultimoSalto(estado).toFixed(1).replace('.', ',')} veces las del anterior. Las llamadas de un número son las de los dos anteriores juntas y una más, y por eso no llegan a doblarse.`,
      },
    },
    {
      id: 'buscar-doblando',
      titulo: 'Buscar en una lista que se dobla',
      invitacion:
        'Se busca un número que no está, primero en una lista de uno y después en otra el doble de larga.',
      configuracion: BUSCAR,
      comparar: {
        rotulos: ['De uno en uno', 'Por mitades'],
        configuracion: { ...BUSCAR, algoritmo: 'por-mitades' },
      },
      horizonte: 11,
      fotogramas: [0, 1, 5, 11],
    },
  ],
};

export default registrar(mesaDelContador);
