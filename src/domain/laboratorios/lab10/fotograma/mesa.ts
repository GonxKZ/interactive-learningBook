/** Un fotograma como un grafo de pases, y la memoria de la tarjeta a lo largo del tiempo. */
import { registrar } from '../../nucleo/motor.ts';
import type { FichaDeMesa, Mesa } from '../../nucleo/motor.ts';
import { escenas } from './escenas.ts';
import type { Accion, Configuracion, Estado, Suceso } from './estado.ts';
import { motor } from './motor.ts';

const ficha: FichaDeMesa = {
  id: 'lab10/fotograma',
  titulo: 'El grafo del fotograma',
  resumen:
    'Los pases de un fotograma dicen qué leen y qué escriben. Con eso se sabe cuáles sobran, qué recursos pueden compartir memoria y quién tiene que esperar a quién.',
  representa: [
    'Los pases que sobran se buscan contando quién lee cada cosa, como en Frostbite. Se ha comprobado con cientos de grafos al azar que quedan justo los que llegan a la pantalla o al fotograma siguiente.',
    'Las barreras se han comparado con lo que dice el validador de Vulkan de mil fotogramas al azar. No falta ninguna, y todas separan dos pases que se estorban.',
    'Los tamaños son los de esas imágenes a 1920 × 1080, en trozos de 64 KiB.',
    'Hay dos maneras de repartir la memoria: según van llegando los recursos, que es lo que contaba Frostbite en 2017, y conociendo el fotograma entero, que O’Donnell daba por posible. Las dos se han comparado con la mejor posible, probando todos los órdenes, en fotogramas de hasta seis recursos.',
  ],
  omite: [
    'Lo que tarda cada pase es un ejemplo. En una tarjeta de verdad, además, los que coinciden se frenan unos a otros.',
    'No hay una segunda cola que calcule a la vez que se dibuja. Con ella, los recursos tienen que durar más y la memoria sube.',
    'Una barrera de Vulkan dice también qué partes del cauce esperan y cómo queda ordenada la imagen. Aquí solo dice quién espera a quién.',
    'La primera vez no hay fotograma anterior que mezclar. El juego pone la historia en negro antes de empezar, y aquí se da por hecho.',
    'Cada fotograma empieza cuando ha acabado el anterior. Los motores suelen llevar dos o tres a la vez.',
  ],
  fuentes: [
    { recurso: '15_pap_2017_odonnell_framegraph_frostbite_gdc', lugar: 'p. 16, 19, 27, 29, 31, 42, 43 y 50' },
    { recurso: '15_lib_2024_overvoorde_vulkan_tutorial_complete_book', lugar: 'p. 96 y 143' },
  ],
};

export const mesaDelFotograma: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha,
  motor,
  escenarios: escenas,
};

export default registrar(mesaDelFotograma);
