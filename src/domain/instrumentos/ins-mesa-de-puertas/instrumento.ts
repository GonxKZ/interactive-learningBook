/** La mesa donde el lector construye circuitos, del interruptor al sumador. */
import { registrar, type Mesa } from '../../laboratorios/nucleo/motor.ts';
import { escenarios } from './escenas.ts';
import { motor } from './motor.ts';
import type { Accion, Configuracion, Estado, Suceso } from './tipos.ts';

export const mesaDePuertas: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-mesa-de-puertas',
    titulo: 'La mesa de puertas',
    resumen:
      'Interruptores, cables y un cajón de cajas para construir desde un inversor hasta un sumador, y abrirlo todo hasta el transistor.',
    representa: [
      'Un nMOS deja pasar enteros los ceros y recorta los unos en su umbral; un pMOS hace lo contrario.',
      'Un hilo que no está unido ni a la alimentación ni a tierra conserva la carga que tenía.',
      'Si la alimentación y tierra llegan al mismo hilo, pasa corriente sin parar y no se lee ningún bit.',
      'Una caja es el mismo circuito con otro nombre: se simulan siempre sus transistores.',
    ],
    omite: [
      'Todas las puertas tardan lo mismo. En un chip, una puerta tarda más cuantas más entradas alimenta y cuanto más largo es su cable.',
      'La tensión cambia de golpe al final de cada paso, y no poco a poco.',
      'La carga de un hilo suelto no se pierde. En un transistor de verdad se escapa con el tiempo.',
      'Cuando se juntan dos hilos sueltos con cargas distintas, el modelo dice que no se sabe qué queda; en un chip depende de la capacidad de cada uno.',
      'El umbral de 0,7 V es una cifra redonda elegida para este modelo.',
      'Cuando tiran de un hilo hacia los dos lados, no calcula quién gana y dice «en corto». En un inversor de verdad puede más el transistor que está más lejos de su umbral. Con 1,2 V en la entrada, la salida se queda cerca de 3,3 V, y mientras tanto pasa corriente.',
      'Una resistencia pierde del todo contra un transistor que conduce. En un circuito de verdad se reparten la tensión, y la salida se queda un poco por encima de 0 V.',
    ],
    fuentes: [
      {
        recurso: 'valvano-2014-ebook-c04-digital-logic',
        lugar: '§4.1 y §4.2, niveles del TM4C123 y puertas CMOS',
      },
      { recurso: 'shannon-1938-relay-switching', lugar: 'pp. 471-475, contactos en serie y en paralelo' },
      { recurso: 'dive-into-systems-2020-c5-gates', lugar: '§5.3, puertas hechas de transistores' },
    ],
  },
  motor,
  escenarios,
};

export default registrar(mesaDePuertas);
