import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { motor } from './motor.ts';
import type { Accion, Configuracion, Estado, Suceso } from './motor.ts';
import { avanceDe } from './palabras.ts';
import { cuantasAtraviesan } from './trayecto.ts';

/** La bola del *mancubus*, en `info.c`: 12 unidades de ancho y 20 por paso. */
const BOLA: Configuracion = {
  pared: 'dos-caras',
  grosor: 16,
  radio: 6,
  avance: 20,
  remedio: 'ninguno',
  salida: 36,
};

/** Una pelota de 20 cm de ancho contra un suelo de 10. */
const PELOTA: Configuracion = {
  pared: 'maciza',
  grosor: 10,
  radio: 10,
  avance: avanceDe(20),
  remedio: 'ninguno',
  salida: 36,
};

export const mesaDelTunelizado: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-tunelizado',
    titulo: 'Lo que pasa entre dos miradas',
    resumen: 'Algo rápido va contra una pared, y el juego solo comprueba si la toca de vez en cuando.',
    representa: [
      'La comprobación de *DOOM* con sus medidas. Una pared son dos líneas, y la bola las toca si su centro está más cerca que su radio.',
      'Una pelota que aparece metida en un suelo y sale por el lado más corto.',
      'El contacto especulativo, que no deja avanzar más que el hueco.',
      'La misma historia desde cien salidas distintas, calculadas una por una.',
    ],
    omite: [
      'Las otras dos direcciones. Todo va de frente contra la pared, y al choque de refilón le pasa lo mismo con menos velocidad.',
      'La gravedad y el rebote. La velocidad no cambia hasta que hay contacto.',
      'El tiempo de impacto, que busca el instante del choque y lo cuenta el apartado siguiente.',
    ],
    fuentes: [
      { recurso: 'id-software-1997-linuxdoom-1-10', lugar: 'p_mobj.c, P_XYMovement' },
      { recurso: '15_pap_2013_catto_continuous_collision_gdc', lugar: 'pp. 2–10' },
    ],
  },
  motor,
  escenarios: [
    {
      id: 'hacia-el-oeste',
      titulo: 'La misma bola, hacia el oeste y hacia el este',
      invitacion:
        'Las dos salen a la misma distancia. Hacia el este el paso se parte en dos, y se mira el doble de veces.',
      configuracion: BOLA,
      comparar: {
        rotulos: ['Hacia el oeste', 'Hacia el este'],
        configuracion: { ...BOLA, remedio: 'medios-pasos' },
      },
      horizonte: 6,
      fotogramas: [0, 1, 2, 3],
    },
    {
      id: 'mas-gruesa',
      titulo: 'Una pared más gruesa',
      invitacion: 'La pared pasa de 16 unidades a 20. Mira en qué parte de cada hueco cae cada cara.',
      configuracion: { ...BOLA, grosor: 20, salida: 10 },
      comparar: { rotulos: ['20 unidades', '16 unidades'], configuracion: { ...BOLA, salida: 10 } },
      horizonte: 4,
      fotogramas: [0, 1, 2, 3],
      prediccion: {
        segun: 'esta-historia',
        pregunta:
          'Hacia el oeste, la pared de 16 unidades deja pasar una bola de cada cinco. ¿Cuántas pasan si se engorda hasta 20?',
        opciones: ['Ninguna', 'Menos de una de cada cinco', 'Una de cada cinco', 'Dos de cada cinco'],
        correcta: ([{ estado }]) => {
          const pasan = cuantasAtraviesan(estado.configuracion);
          return pasan === 0 ? 0 : [20, 21, Infinity].findIndex((tope) => pasan < tope) + 1;
        },
        explicacion: ([{ estado }]) =>
          `Pasan ${cuantasAtraviesan(estado.configuracion)} de cada 100. Las dos caras están a 20 unidades, lo mismo que avanza la bola en un paso. Si la primera cae en un hueco, la segunda cae en el siguiente, y es como si solo hubiera una.`,
      },
    },
    {
      id: 'suelo-fino',
      titulo: 'Un suelo de 10 centímetros y otro de un metro',
      invitacion:
        'La pelota cae a 20 metros por segundo. Las dos se meten en el suelo, y a cada una se la saca por el lado más corto.',
      configuracion: PELOTA,
      comparar: {
        rotulos: ['10 cm', 'Un metro'],
        configuracion: { ...PELOTA, grosor: 100 },
      },
      horizonte: 4,
      fotogramas: [0, 1, 2, 3],
    },
    {
      id: 'sin-pasar-del-hueco',
      titulo: 'Cuatro trozos, o no avanzar más que el hueco',
      invitacion:
        'A 45 metros por segundo ni partiendo el paso en cuatro se salvan todas. La otra no puede avanzar más que el hueco que tiene debajo.',
      configuracion: { ...PELOTA, avance: avanceDe(45), remedio: 'cuatro-trozos', salida: 27 },
      comparar: {
        rotulos: ['Cuatro trozos', 'Hasta el hueco'],
        configuracion: { ...PELOTA, avance: avanceDe(45), remedio: 'especulativo', salida: 27 },
      },
      horizonte: 10,
      fotogramas: [0, 1, 2, 4],
    },
    {
      id: 'libre',
      titulo: 'Con tus medidas',
      invitacion: 'Cambia el grosor, la velocidad y desde dónde sale, y busca cuándo se cuela.',
      configuracion: BOLA,
      horizonte: 12,
      fotogramas: [0, 1, 2, 3],
    },
  ],
};

export default registrar(mesaDelTunelizado);
