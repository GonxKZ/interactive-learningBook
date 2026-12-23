import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { motor } from './motor.ts';
import type { Accion, Configuracion, Estado, Suceso } from './motor.ts';
import type { Metodo } from './mundo.ts';

const azul = (lugar: string) => ({ recurso: '05-1983-goldberg-robson-smalltalk80-blue-book', lugar });

const DE_SALIDA: readonly Metodo[] = [
  'object/nombre',
  'vehiculo/tarifa',
  'vehiculo/recibo',
  'camion/tarifa',
  'frigorifico/tarifa',
];

const RECIBO = [
  '2, la de `Vehiculo`',
  '9, la de `Camion`',
  'Ninguna, porque el camión no sabe hacer recibos',
] as const;
const CON_SELF = [
  'Dan 12 las dos',
  'La primera da 12, y la segunda no acaba',
  'La primera da 12, y la segunda, 5',
] as const;

export const mesaDeLosMensajes: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-mensaje-y-busqueda-de-metodo',
    titulo: 'Quién atiende el mensaje',
    resumen:
      'Manda un mensaje a un coche, a un camión o a un camión frigorífico, y sigue la búsqueda del método por la cadena de clases o por los propios objetos.',
    representa: [
      'Que la búsqueda empieza en la clase del objeto que recibe el mensaje y sube hasta encontrarlo.',
      'Que un mensaje a `self` vuelve a empezar desde abajo, y uno a `super`, encima de la clase donde está escrito.',
      'Que con prototipos se empieza por el propio objeto, que puede tener métodos suyos.',
    ],
    omite: [
      'Una implementación de verdad guarda lo que encontró la vez anterior y casi nunca hace el recorrido entero.',
      'Los métodos de aquí solo dan un número o piden otro mensaje.',
      'En Smalltalk, cuando nadie entiende un mensaje, se le manda otro al objeto para decírselo. Aquí se acaba.',
    ],
    fuentes: [
      azul('pp. 61 a 66 y 88'),
      { recurso: '05-1987-ungar-smith-self-power-of-simplicity', lugar: 'pp. 3 y 4' },
    ],
  },
  motor,
  escenarios: [
    {
      id: 'el-recibo-de-un-camion',
      titulo: 'Un recibo escrito para todos',
      invitacion:
        '`recibo` está escrito en `Vehiculo`, y lo que hace es pedirle la tarifa al objeto. La recibe un camión. Sigue los sitios en los que se mira.',
      configuracion: {
        manera: 'clases',
        receptor: 'camion',
        mensaje: 'recibo',
        escritos: DE_SALIDA,
        pide: 'super',
      },
      horizonte: 12,
      prediccion: {
        segun: 'esta-historia',
        pregunta: '¿Qué tarifa sale en el recibo del camión?',
        opciones: RECIBO,
        correcta: ([{ estado }]) =>
          estado.resultado?.tipo !== 'da' ? 2 : estado.resultado.valor === 2 ? 0 : 1,
        explicacion: ([{ estado }]) =>
          `Sale ${estado.resultado?.tipo === 'da' ? estado.resultado.valor : 'un error'}, después de mirar en ${estado.miradas.length} sitios. El método está en \`Vehiculo\`, pero el objeto sigue siendo un camión, y cada mensaje se busca desde su clase.`,
      },
      fotogramas: [0, 2, 3, 6],
    },
    {
      id: 'self-y-super',
      titulo: 'Pedirle algo al de encima',
      invitacion:
        'La tarifa de un frigorífico es la de cualquier camión y 3 más. A la izquierda se pide con `super`, y a la derecha, con `self`. Fíjate en dónde empieza la segunda búsqueda.',
      configuracion: {
        manera: 'clases',
        receptor: 'frigorifico',
        mensaje: 'tarifa',
        escritos: DE_SALIDA,
        pide: 'super',
      },
      comparar: {
        rotulos: ['Con `super`', 'Con `self`'],
        configuracion: {
          manera: 'clases',
          receptor: 'frigorifico',
          mensaje: 'tarifa',
          escritos: DE_SALIDA,
          pide: 'self',
        },
      },
      horizonte: 20,
      prediccion: {
        segun: 'las-dos-historias',
        pregunta: '¿Qué contesta cada una?',
        opciones: CON_SELF,
        correcta: ([, otra]) => {
          const { resultado } = otra.estado;
          return resultado?.tipo === 'no-acaba'
            ? 1
            : resultado?.tipo === 'da' && resultado.valor === 5
              ? 2
              : 0;
        },
        explicacion: ([una, otra]) =>
          `Con \`super\` sale ${una.estado.resultado?.tipo === 'da' ? una.estado.resultado.valor : 'un error'} después de mirar en ${una.estado.miradas.length} sitios. Con \`self\` la búsqueda vuelve a la clase del objeto y encuentra el mismo método, que vuelve a pedir lo mismo. Aquí se ha cortado después de mirar ${otra.estado.miradas.length} veces.`,
      },
      fotogramas: [0, 1, 2, 5],
    },
    {
      id: 'nadie-lo-entiende',
      titulo: 'Un mensaje que no es para él',
      invitacion:
        'A un camión le llega `vuela`. Nada impide mandarlo, y solo se sabe que no lo entiende después de haber mirado en todas partes.',
      configuracion: {
        manera: 'clases',
        receptor: 'camion',
        mensaje: 'vuela',
        escritos: DE_SALIDA,
        pide: 'super',
      },
      horizonte: 6,
      fotogramas: [0, 1, 2, 3],
    },
    {
      id: 'uno-distinto',
      titulo: 'Un camión que no paga',
      invitacion:
        'Con prototipos, el método se busca primero en el propio objeto. Este camión lleva uno suyo que da 0, y no ha hecho falta escribir una clase para él. Bórralo y vuelve a mandar el mensaje.',
      configuracion: {
        manera: 'prototipos',
        receptor: 'camion',
        mensaje: 'recibo',
        escritos: [...DE_SALIDA, 'propio/tarifa'],
        pide: 'super',
      },
      horizonte: 12,
      fotogramas: [0, 3, 4, 7],
    },
  ],
};

export default registrar(mesaDeLosMensajes);
