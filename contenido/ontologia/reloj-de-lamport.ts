import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'reloj-de-lamport',
  nombre: 'reloj de Lamport',
  ingles: 'Lamport clock',
  variantes: ['relojes de Lamport', 'marca de Lamport', 'marcas de Lamport', 'reloj lógico'],
  necesidad:
    'Los relojes de varias máquinas no coinciden, y ordenar por la hora puede poner una respuesta delante de su pregunta.',
  definicion:
    'Contador que lleva cada máquina, que sube con cada suceso y que viaja en los mensajes. Quien recibe uno adelanta el suyo si hace falta, y así lo que ocurre antes tiene siempre un número menor.',
  frontera:
    'Al revés no vale. Un número menor puede ser de un suceso que no tiene ninguna relación con el otro. Y no mide tiempo, porque si no pasa nada no avanza.',
  falsosAmigos: [
    {
      palabra: 'timestamp',
      idioma: 'en',
      aclaracion: 'En casi todas partes es una fecha con su hora. Aquí es la cuenta que llevaba una máquina.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'reloj-vectorial',
      vinculo: 'se-distingue-de',
      explicacion: 'Con un contador por máquina sí se sabe si dos sucesos están relacionados.',
    },
    {
      termino: 'ocurre-antes',
      vinculo: 'presupone',
      explicacion: 'Es la relación que los números tienen que respetar.',
    },
  ],
  citas: [
    { recurso: 'lamport-1978-time-clocks', lugar: 'pp. 2-3' },
    { recurso: '16_lib_2021_kleppmann_distributed_systems_cambridge_notes', lugar: '§4.1, pp. 36-37' },
  ],
});
