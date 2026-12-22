import { registrar } from '../../laboratorios/nucleo/motor.ts';
import type { FichaDeMesa, Mesa } from '../../laboratorios/nucleo/motor.ts';
import { escenarios } from './escenas.ts';
import type { Accion, Configuracion, Estado, Suceso } from './maquina.ts';
import { motor } from './motor.ts';

const C23 = '04-especificacion-2024-wg14-c23-n3220';

const ficha: FichaDeMesa = {
  id: 'ins-quien-libera',
  titulo: 'Quién libera cada trozo',
  resumen:
    'Un programa de pocas líneas, unos trozos de memoria pedida y los huecos en los que van los `free`.',
  representa: [
    'Qué trozos quedan sin liberar al acabar el programa, según dónde estén los `free`.',
    'Que copiar un puntero copia la dirección y no el trozo, así que liberar por las dos copias es liberar dos veces.',
    'Que una función puede devolver el trozo que recibe o quedárselo, y que el tipo del parámetro no lo dice.',
  ],
  omite: [
    'Lo que haría un programa real después de liberar algo dos veces o de usarlo ya liberado. El instrumento se detiene, y el programa seguiría de alguna manera que el código no dice.',
    'Que pedir memoria puede fallar. Aquí `crear` siempre la da, y lo que falla en el camino malo es otra cosa.',
    'Que el sistema operativo recupera la memoria de un proceso cuando acaba. Un trozo sin liberar se cuenta como perdido aunque el programa termine un instante después.',
    'Lo que diría un detector de fugas. LeakSanitizer se calla si todavía encuentra en alguna parte la dirección de un trozo sin liberar, y aquí ese trozo se cuenta como perdido.',
  ],
  fuentes: [
    { recurso: C23, lugar: '§7.24.3.3, párr. 2' },
    { recurso: C23, lugar: '§6.2.4, párr. 2' },
  ],
};

export const insQuienLibera: Mesa<Configuracion, Estado, Accion, Suceso> = { ficha, motor, escenarios };

export default registrar(insQuienLibera);
