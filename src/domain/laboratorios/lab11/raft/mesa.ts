import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { FichaDeMesa, Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import type { AccionDeRaft } from './acciones.ts';
import { escenariosDeRaft } from './escenarios.ts';
import type { ConfiguracionDeRaft, EstadoDeRaft } from './estado.ts';
import { motorDeRaft } from './motor.ts';
import type { SucesoDeRaft } from './sucesos.ts';

const ficha: FichaDeMesa = {
  id: 'lab11/raft',
  titulo: 'Ponerse de acuerdo con Raft',
  resumen:
    'Servidores que copian el mismo registro aunque se apaguen y se corten los cables. Se puede coger cada mensaje, y también quitar una regla y ver la historia que la echa de menos.',
  representa: [
    'Las dos llamadas de Raft, pedir el voto y mandar entradas, con todos sus campos y con las reglas de la figura 2 del artículo.',
    'Las cinco garantías de la figura 3, comprobadas después de cada paso.',
    'Plazos sorteados entre 150 y 300 ms y un latido cada 75, la mitad del plazo más corto, como en las medidas del artículo.',
    'Mensajes que tardan entre 4 y 10 ms, se pierden, se repiten y se adelantan unos a otros. Lo que va por un cable cortado o llega a una máquina apagada se pierde, como en una red: nadie lo guarda para después, y quien lo mandó no se entera.',
    'Lo que queda en el disco al apagarse: el mandato, el voto y el registro.',
  ],
  omite: [
    'Escribir en el disco no tarda. En un servidor de verdad es lo más lento de cada paso, y hasta que no termina no se puede contestar.',
    'El registro no se recorta nunca. Un sistema en marcha guarda cada cierto tiempo una instantánea y tira lo anterior; si no, volver a arrancar costaría cada vez más.',
    'El grupo no cambia: no entra ni sale ningún servidor. Cambiarlo con el grupo en marcha necesita sus propias reglas, en el § 6 del artículo.',
    'Las consultas no aparecen. Un líder aislado podría contestar con datos viejos, y por eso antes de responder tiene que asegurarse de que sigue mandando.',
    'Un líder no puede dar por confirmado lo que apuntaron los anteriores hasta que se confirme algo suyo. En el artículo apunta una entrada vacía nada más ganar (§ 8). Aquí hay que esperar a que un cliente pida algo.',
    'Si un servidor vuelve con el disco vacío, el líder no le manda otra vez lo que ya le había confirmado: Raft cuenta con que los discos no se pierden. Lo recupera cuando gana otro líder.',
    'Un líder que se queda sin mayoría sigue creyéndose líder. Algunas implementaciones lo hacen renunciar pasado un tiempo.',
  ],
  fuentes: [
    {
      recurso: '16_pap_2014_ongaro_ousterhout_raft_consensus',
      lugar: 'figuras 2, 3, 7 y 8; § 5 (p. 4 a 10)',
    },
    {
      recurso: '16_pap_2014_ongaro_ousterhout_raft_consensus',
      lugar: '§ 6, peticiones de voto con un líder en marcha (p. 11); § 8, entrada vacía al ganar (p. 13)',
    },
    { recurso: '16_pap_2014_ongaro_ousterhout_raft_consensus', lugar: '§ 9.3 y figura 16 (p. 15)' },
  ],
};

export const mesaDeRaft: Mesa<ConfiguracionDeRaft, EstadoDeRaft, AccionDeRaft, SucesoDeRaft> = {
  ficha,
  motor: motorDeRaft,
  escenarios: escenariosDeRaft,
};

export default registrar(mesaDeRaft);
