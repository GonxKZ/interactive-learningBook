/** Entidades a las que se les ponen y se les quitan cosas, guardadas de dos maneras. */
import { registrar } from '../../nucleo/motor.ts';
import type { FichaDeMesa, Mesa } from '../../nucleo/motor.ts';
import { escenas } from './escenas.ts';
import type { Accion, Configuracion, Estado, Suceso } from './estado.ts';
import { motor } from './motor.ts';

const ficha: FichaDeMesa = {
  id: 'lab10/componentes',
  titulo: 'Poner y quitar componentes',
  resumen:
    'Las mismas entidades en un ECS de conjuntos dispersos, como EnTT, y en uno de tablas por combinación, como Flecs. Los mismos cambios y la misma consulta en los dos.',
  representa: [
    'El orden en que queda cada cosa en cada array, el que recorre cada consulta y cómo se reciclan los índices son los de EnTT 4.0.0 y Flecs 4.2.0. Se han dado las mismas órdenes a las dos bibliotecas y se ha comparado después de cada una, también lo que copian.',
    'Los componentes copiados son los que cambian de sitio. El que se escribe por primera vez no cuenta.',
    'Las líneas de caché se cuentan con lo que mide cada elemento, y las que toca una orden varias veces, una sola.',
  ],
  omite: [
    'Los arrays tienen sitio de sobra desde el principio. De verdad crecen, y al crecer las tablas de Flecs copian la columna entera; EnTT guarda los valores en páginas y no tiene que moverlos.',
    'Flecs también puede guardar un componente en un conjunto disperso, y EnTT puede dejar el hueco al quitar en vez de taparlo. Aquí cada una usa su manera de siempre.',
    'La generación es la de EnTT: 12 bits, y uno de sus números no se usa. La de Flecs tiene 16 bits y los usa todos.',
    'Cada array empieza en una línea de caché. De verdad puede empezar a mitad de una, y entonces toca una más.',
    'La consulta lee también qué entidad es cada fila. Un bucle que solo use la posición y la velocidad no lo necesita, y en las tablas se ahorra una columna.',
    'No se cuentan las búsquedas que hace Flecs para saber a qué tabla ir. Guarda el camino de una tabla a otra la primera vez que alguien lo hace.',
    'Contar líneas y copias no dice cuánto tarda. El autor de EnTT, que compara las dos maneras, acaba diciendo que es cuestión de gusto.',
  ],
  fuentes: [
    {
      recurso: '15_gui_2019_caini_ecs_back_and_forth_part2_sparse_sets',
      lugar: '§ Archetypes y § So, archetypes or sparse sets?',
    },
    { recurso: '15_esp_2026_entt_entity_registry_docs', lugar: '§ Full-owning groups' },
    { recurso: '15_esp_2026_flecs_queries', lugar: '§ Caching: what is it?' },
    { recurso: '15_gui_2019_caini_ecs_back_and_forth_part3_groups', lugar: '§ The entity and the version' },
  ],
};

export const mesaDeComponentes: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha,
  motor,
  escenarios: escenas,
};

export default registrar(mesaDeComponentes);
