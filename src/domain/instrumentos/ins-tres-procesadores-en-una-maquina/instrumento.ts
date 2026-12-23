import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { HILOS, distanciasDe, motor } from './motor.ts';
import type { Accion, Configuracion, Estado, Suceso } from './motor.ts';

const RTX: Configuracion = { ancho: 32, pregunta: false };
const RADEON: Configuracion = { ancho: 64, pregunta: false };
const CPU: Configuracion = { ancho: 4, pregunta: false };

const NORMA = '17-2026-w3c-wgsl-spec';

const SIRVEN = ['Las cinco', 'Tres', 'Dos', 'Ninguna'] as const;
const VUELTAS = ['5, como antes', '6', '32', '64'] as const;

/** Las vueltas en las que alguien ha recibido algo. */
const utiles = ({ configuracion }: Estado): number =>
  distanciasDe(configuracion).filter((distancia) => distancia < configuracion.ancho).length;

export const mesaDeLosSubgrupos: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-tres-procesadores-en-una-maquina',
    titulo: 'La misma suma con otros subgrupos',
    resumen:
      'Sesenta y cuatro hilos suman por parejas dentro de su subgrupo. El bucle está pensado para 32, y el subgrupo mide lo que diga cada procesador.',
    representa: [
      'Qué números lleva sumados cada hilo después de cada vuelta.',
      'Qué hilos no tienen a quién pedirle el suyo, porque su subgrupo es más pequeño que la distancia.',
      'Qué números llegan al total, que solo lo tocan los primeros de cada subgrupo.',
    ],
    omite: [
      'Los otros hilos del bloque. En la página web del capítulo hay 256, y a cada grupo de 64 le pasa lo mismo.',
      'Que al pedir el dato de un hilo que no existe se recibe un valor cualquiera. Aquí es un cero, que es lo que parece haber dado SwiftShader.',
      'Los subgrupos a medio llenar. La norma los permite, y en ellos el bucle fallaría aunque preguntara cuántos son.',
      'El tiempo. Los hilos de un subgrupo van a la vez, y cada vuelta cuesta lo mismo tenga los hilos que tenga.',
    ],
    fuentes: [
      { recurso: NORMA, lugar: '§15.5 y §17.12.12.3' },
    ],
  },
  motor,
  escenarios: [
    {
      id: 'dos-gpu',
      titulo: 'La RTX 4070 y la Radeon',
      invitacion:
        'El mismo kernel en las dos, con el bucle de 16 a 1. En la RTX los subgrupos son de 32, y en la Radeon, de 64.',
      configuracion: RTX,
      comparar: { rotulos: ['RTX 4070', 'Radeon 780M'], configuracion: RADEON },
      horizonte: 10,
      prediccion: {
        segun: 'las-dos-historias',
        pregunta: '¿En qué vuelta empiezan a llevar números distintos los hilos de una y de otra?',
        opciones: ['En la primera', 'En la última', 'En ninguna, y la diferencia sale al sumar el total'],
        correcta: ([rtx, radeon]) =>
          JSON.stringify(rtx.estado.hilos) === JSON.stringify(radeon.estado.hilos) ? 2 : 0,
        explicacion: ([rtx, radeon]) =>
          `Los 64 hilos acaban con lo mismo en las dos. Lo que cambia es a quién deja pasar el \`if\`. En la RTX son los hilos 0 y 32, y el total es ${String(rtx.estado.total?.length ?? 0)}. En la Radeon el 32 ya no es el primero de nadie, y el total se queda en ${String(radeon.estado.total?.length ?? 0)}.`,
      },
      fotogramas: [0, 3, 6],
    },
    {
      id: 'en-la-cpu',
      titulo: 'En la CPU, con subgrupos de 4',
      invitacion:
        'Chrome también sabe ejecutar el kernel en la CPU, y allí los subgrupos son de 4. El bucle sigue yendo de 16 a 1.',
      configuracion: CPU,
      horizonte: 10,
      prediccion: {
        segun: 'esta-historia',
        pregunta: '¿Cuántas de las cinco vueltas sirven para algo?',
        opciones: SIRVEN,
        correcta: ([{ estado }]) =>
          SIRVEN.indexOf(utiles(estado) === 2 ? 'Dos' : utiles(estado) === 3 ? 'Tres' : 'Las cinco'),
        explicacion: ([{ estado }]) =>
          `Las ${String(utiles(estado))} últimas. En las otras, cada hilo pide lo que lleva uno que no existe. El total sale bien, ${String(estado.total?.length ?? 0)} de ${String(HILOS)}, porque lo que han recibido era un cero. La norma no lo promete.`,
      },
      fotogramas: [0, 3, 6],
    },
    {
      id: 'preguntando',
      titulo: 'Preguntar cuántos son',
      invitacion:
        'Otra vez la Radeon, con subgrupos de 64. Ahora el bucle pregunta de cuántos son y empieza en la mitad.',
      configuracion: { ancho: 64, pregunta: true },
      horizonte: 10,
      prediccion: {
        segun: 'esta-historia',
        pregunta: '¿Cuántas vueltas da ahora el bucle?',
        opciones: VUELTAS,
        correcta: ([{ estado }]) => VUELTAS.findIndex((v) => v === String(estado.vueltas)),
        explicacion: ([{ estado }]) =>
          `Da ${String(estado.vueltas)}, una más. La primera, con distancia 32, es la que le hace llegar al hilo 0 lo que llevaba la otra mitad.`,
      },
      fotogramas: [0, 1, 7],
    },
    {
      id: 'libre',
      titulo: 'A tu manera',
      invitacion: 'Cambia el tamaño del subgrupo y mira cuántos números llegan al total.',
      configuracion: { ancho: 16, pregunta: false },
      horizonte: 10,
      fotogramas: [0, 3, 6],
    },
  ],
};

export default registrar(mesaDeLosSubgrupos);
