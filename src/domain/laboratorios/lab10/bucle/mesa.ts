/** El bucle de un juego: qué se hace con el tiempo que pasa entre dos fotogramas. */
import { registrar } from '../../nucleo/motor.ts';
import type { FichaDeMesa, Mesa } from '../../nucleo/motor.ts';
import { escenas } from './escenas.ts';
import type { Accion, Configuracion, Estado, Suceso } from './estado.ts';
import { motor } from './motor.ts';

const ficha: FichaDeMesa = {
  id: 'lab10/bucle',
  titulo: 'El bucle del juego',
  resumen:
    'Un personaje que corre y salta, y cinco maneras de repartir el tiempo entre fotogramas. En algunas, el mismo salto llega o no llega según la pantalla.',
  representa: [
    'El bucle con acumulador, el tope y la interpolación son los del artículo de Fiedler, con sus operaciones y en su orden.',
    'Las cuentas son de `double`. El mismo bucle y la misma física, compilados en C++, dan los mismos pasos y los mismos bits en mil partidas al azar.',
    'La pantalla cambia de imagen a intervalos iguales, y un fotograma que no llega a tiempo espera a la siguiente.',
  ],
  omite: [
    'La máquina es de mentira: dar un paso y dibujar cuestan siempre lo mismo. En una de verdad varía de un fotograma a otro, y por eso cuesta tanto encontrar estos fallos.',
    'Se calcula y se dibuja por turnos. Muchos juegos dejan el dibujo a la tarjeta gráfica y empiezan otro fotograma mientras tanto; así van más fluidos y responden un poco más tarde.',
    'La física es la más pequeña que enseña el problema. Con muelles o cuerpos apilados, un paso largo hace algo peor que perder un salto: la velocidad crece sin parar.',
    'No hay red. Las teclas llegan sin retraso y no hay otra máquina con la que ponerse de acuerdo.',
  ],
  fuentes: [
    {
      recurso: '15_gui_2004_fiedler_fix_your_timestep',
      lugar: '§ Variable delta time, § Semi-fixed timestep, § Free the physics y § The final touch',
    },
    { recurso: '15_lib_2014_nystrom_gpp_game_loop', lugar: '§ The Pattern y § Seconds per second' },
    { recurso: '15_esp_1997_id_software_doom_source_readme', lugar: 'l. 63' },
  ],
};

export const mesaDelBucle: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha,
  motor,
  escenarios: escenas,
};

export default registrar(mesaDelBucle);
