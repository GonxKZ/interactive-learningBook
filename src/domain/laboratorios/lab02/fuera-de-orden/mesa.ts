/** La mesa `lab02/fuera-de-orden`: un núcleo que renombra, adelanta trabajo y retira en orden. */
import { registrar } from '../../nucleo/motor.ts';
import type { FichaDeMesa, Mesa } from '../../nucleo/motor.ts';
import { escenas } from './escenarios.ts';
import { motorDeNucleo } from './motor.ts';
import type { AccionDeNucleo, ConfiguracionDeNucleo, EstadoDeNucleo, SucesoDeNucleo } from './tipos.ts';

const ficha: FichaDeMesa = {
  id: 'lab02/fuera-de-orden',
  titulo: 'Un núcleo que no espera',
  resumen:
    'Las instrucciones entran y salen en el orden del programa, y entre medias cada una trabaja en cuanto tiene sus datos.',
  representa: [
    'El camino completo de una instrucción: se busca, se renombra, espera sus datos, pasa por un puerto, deja su resultado y se retira cuando le toca.',
    'El renombrado, con su tabla, sus registros físicos y la lista de los libres. Cuando se tira una instrucción, se deshace de verdad.',
    'Las colas de cargas y almacenamientos: nada se escribe en la memoria antes de retirarse, y una carga puede recibir su dato de la cola.',
    'Los tamaños de cada estructura y lo que pasa cuando una se llena.',
    'La caché, que las instrucciones tiradas también cambian.',
  ],
  omite: [
    'Un almacenamiento no calcula su dirección hasta que tiene también el dato, y las cargas de detrás esperan a que la calcule. Los núcleos reales hacen las dos cosas por separado. Además suelen apostar por que la carga y el almacenamiento no chocan, y repiten la carga si se equivocan.',
    'Las vueltas de función y los demás saltos a un registro no se adivinan. La búsqueda espera a que se ejecute cada `ret`, y las cuentas no lo apuntan como fallo. Un núcleo real tiene una pila de direcciones de vuelta, como la de la mesa `prediccion`.',
    'Zen 4 resuelve al renombrar las copias de un registro a otro y las puestas a cero, sin gastar un puerto. Aquí son una suma más.',
    'En Zen 4 cada grupo de puertos tiene sus propias estaciones. Aquí solo están separadas las de enteros y las de coma flotante, y por eso una instrucción nunca espera en la cola equivocada.',
    'En Zen 4 solo dos de las tres cargas de un ciclo pueden ser de coma flotante, y uno de los dos almacenamientos. Aquí no se distinguen.',
    'Zen 4 reconoce muchas veces que una carga lee lo que se acaba de guardar, y le da el registro sin pasar por la cola. Aquí el dato siempre pasa por ella y tarda unos seis ciclos.',
    'La búsqueda siempre encuentra la instrucción en su caché y reconoce los saltos a la primera. Un programa grande también espera por ahí.',
    'Las operaciones del procesador x86 que hacen dos cosas a la vez, como sumar un dato de la memoria, y las parejas que el núcleo junta en una.',
  ],
  fuentes: [
    { recurso: 'mutlu-eth-2021-lec15b-ooo', lugar: 'págs. 10-30' },
    { recurso: 'tomasulo-1967-multiple-arithmetic-units', lugar: 'págs. 25-33' },
    { recurso: 'amd-2023-sog-zen4-57647', lugar: 'apartados 2.8 a 2.12, págs. 21-39' },
    { recurso: 'kocher-2019-spectre', lugar: 'apartado IV' },
    { recurso: 'riscv-2026-isa-spec', lugar: 'cap. 2, págs. 31-38' },
  ],
};

export const mesaDeNucleo: Mesa<ConfiguracionDeNucleo, EstadoDeNucleo, AccionDeNucleo, SucesoDeNucleo> = {
  ficha,
  motor: motorDeNucleo,
  escenarios: escenas,
};

export default registrar(mesaDeNucleo);
