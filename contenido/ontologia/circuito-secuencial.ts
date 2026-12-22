import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'circuito-secuencial',
  nombre: 'circuito secuencial',
  ingles: 'sequential circuit',
  variantes: ['circuitos secuenciales', 'lógica secuencial', 'sequential circuit'],
  necesidad:
    'Una tabla de verdad da una salida por cada combinación de entradas. Hay circuitos que, con las mismas entradas, contestan cosas distintas según lo que les haya pasado antes, y esa tabla no los puede describir.',
  definicion:
    'Circuito cuya salida depende de sus entradas y también de lo que guarda, es decir, de su [[estado]].',
  frontera:
    'No tiene por qué llevar reloj. Un [[biestable]] SR hecho con dos NAND es secuencial y cambia en cuanto se tocan sus mandos. Los que solo cambian en los flancos de un [[reloj]] se llaman secuenciales síncronos, y son casi todos los que hay en un procesador.',
  falsosAmigos: [
    {
      palabra: 'secuencial',
      idioma: 'es',
      aclaracion:
        'Un programa secuencial es el que hace una cosa detrás de otra, por oposición a uno concurrente. Un circuito secuencial puede hacer mil cosas a la vez. Lo que lo define es que recuerda.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'realimentacion',
      vinculo: 'presupone',
      explicacion: 'Para guardar algo, alguna de sus salidas tiene que volver a una de sus entradas.',
    },
    {
      termino: 'registro',
      vinculo: 'se-implementa-con',
      explicacion:
        'La forma corriente de construirlo es un registro que guarda el estado y un circuito combinacional que calcula el siguiente.',
    },
  ],
  citas: [
    { recurso: 'lee-seshia-2025-embedded-systems-2ed', lugar: '§3.2, p. 48' },
    { recurso: 'valvano-2014-ebook-c04-digital-logic', lugar: '§4.3' },
  ],
});
