import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'meltdown',
  nombre: 'Meltdown',
  ingles: 'Meltdown',
  variantes: ['ataque Meltdown'],
  necesidad:
    'Al fallar una instrucción, algunos procesadores habían dejado que las siguientes usaran un dato que no les estaba permitido.',
  definicion:
    'Ataque que lee memoria del núcleo del sistema operativo desde un programa sin privilegios, con las instrucciones que se ejecutan fuera de orden detrás de una lectura prohibida.',
  frontera:
    'Depende de cómo esté hecho el procesador. Hace falta que entregue el dato antes de rechazar la lectura, y los de AMD y muchos de Arm no lo hacen. No usa la predicción de saltos. Se corrige quitando de las tablas de páginas del programa las del sistema operativo.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'ejecucion-fuera-de-orden',
      vinculo: 'presupone',
      explicacion: 'La carrera se da entre la lectura prohibida y las que van detrás.',
    },
    {
      termino: 'excepcion-precisa',
      vinculo: 'presupone',
      explicacion: 'El fallo se atiende al retirarse la instrucción, y ese rato es el que se aprovecha.',
    },
  ],
  citas: [
    { recurso: 'lipp-2018-meltdown', lugar: '§1, pág. 2' },
    { recurso: 'lipp-2018-meltdown', lugar: '§6.3, pág. 13' },
  ],
});
