import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'reloj',
  nombre: 'reloj',
  ingles: 'clock',
  variantes: ['señal de reloj', 'clock'],
  necesidad:
    'Las puertas no terminan todas a la vez. Si cada parte del circuito guardara su resultado cuando le pareciera, unas leerían números a medias de otras.',
  definicion:
    'Señal que sube y baja a un ritmo fijo y que llega a todos los biestables de un circuito para que copien a la vez.',
  frontera:
    'Un chip suele tener varios, a ritmos distintos, y cuando un dato pasa de la zona de uno a la de otro ya no hay un «a la vez» que valga. Y hay circuitos que funcionan sin ninguno, avisándose unos a otros cuando terminan.',
  falsosAmigos: [
    {
      palabra: 'reloj',
      idioma: 'es',
      aclaracion:
        'El reloj de un sistema operativo dice la hora o cuenta el tiempo que ha pasado. El de un circuito solo marca un ritmo.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'ciclo-de-reloj',
      vinculo: 'se-distingue-de',
      explicacion: 'El reloj es la señal. El ciclo es el tiempo entre una subida y la siguiente.',
    },
    {
      termino: 'biestable',
      vinculo: 'presupone',
      explicacion: 'Sin circuitos que copien en el flanco, la señal no tendría a quién avisar.',
    },
  ],
  citas: [
    { recurso: 'von-neumann-1945-edvac', lugar: '§6.3, p. 9 y 10' },
    { recurso: 'valvano-2014-ebook-c10-fsm', lugar: '§10.1 y §10.2' },
  ],
});
