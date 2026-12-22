import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { FichaDeMesa, Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { escenariosDeAnillo } from './escenarios.ts';
import type { ConfiguracionDeAnillo, EstadoDeAnillo } from './estado.ts';
import { motorDeAnillo } from './motor.ts';
import type { AccionDeAnillo, SucesoDeAnillo } from './motor.ts';

const ficha: FichaDeMesa = {
  id: 'lab11/anillo',
  titulo: 'Repartir fotos entre servidores',
  resumen:
    'Doscientas fotos repartidas en un círculo, y al lado el reparto con el resto de una división. Entran, se van y se caen servidores, y se ve qué fotos tienen que viajar.',
  representa: [
    'La idea de Karger y otros, con el círculo y la regla de Chord: cada foto es del primer punto que hay en su posición o después. Karger los ponía en un segmento y daba cada cosa al punto más cercano, por cualquiera de los dos lados.',
    'Las posiciones, como las calcula libmemcached 1.1.4: los cuatro primeros bytes del MD5 de «servidor-k», leídos del último al primero.',
    'El reparto por el resto de la división, con la misma posición para cada foto.',
    'Las copias en los servidores distintos que vienen a continuación, como la lista de preferencia de Dynamo.',
    'El peso de cada servidor, que es el número de puntos que pone en el círculo.',
  ],
  omite: [
    'Mientras un servidor entra o se retira no puede entrar ni retirarse otro. Solo una caída puede llegar encima, salvo la del último que quedaría en pie. En un grupo de verdad, cada máquina se entera de las altas y las bajas en un momento distinto, y durante un rato dos de ellas pueden mandar la misma foto a sitios diferentes.',
    'Las fotos son iguales y se piden igual. Una foto muy pedida carga a su servidor por muchos puntos que tenga el círculo.',
    'Mover una foto no tarda. Mientras se copia, un sistema real la sigue sirviendo desde donde estaba o la vuelve a pedir al origen.',
    'Guarda 200 fotos para que se vean todas. Con tan pocas, a la desigualdad de los tramos se suma la suerte de cada foto; con millones quedaría solo la de los tramos.',
  ],
  fuentes: [
    {
      recurso: '16_pap_1997_karger_consistent_hashing_random_trees_stoc',
      lugar: '§ 4.1 a § 4.3, teorema 4.1 (p. 6 y 7)',
    },
    { recurso: '16_pap_2001_stoica_morris_karger_chord_sigcomm', lugar: '§ 4.2, teorema 1 (p. 3 y 4)' },
    { recurso: '16_pap_2007_decandia_dynamo_amazon_sosp', lugar: '§ 4.2 y § 4.3 (p. 5 y 6)' },
  ],
};

export const mesaDeAnillo: Mesa<ConfiguracionDeAnillo, EstadoDeAnillo, AccionDeAnillo, SucesoDeAnillo> = {
  ficha,
  motor: motorDeAnillo,
  escenarios: escenariosDeAnillo,
};

export default registrar(mesaDeAnillo);
