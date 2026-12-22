import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'tabla-de-vectores',
  nombre: 'tabla de vectores',
  ingles: 'vector table',
  variantes: ['tabla de vectores de interrupción'],
  necesidad:
    'Cuando se enciende el chip, hay un fallo o un circuito pide atención, el procesador tiene que ponerse a ejecutar una función concreta. Alguien le tiene que haber dicho antes cuál, y en un sitio que él sepa encontrar.',
  definicion:
    'Lista de direcciones, en un sitio que el procesador conoce, con la función que debe ejecutar en cada situación: al salir del reinicio, con cada clase de fallo y con cada interrupción.',
  frontera:
    'En un Cortex-M, la primera palabra no es la dirección de ninguna función. Es el sitio donde empieza la pila. Las demás son direcciones, no instrucciones, y llevan a 1 el bit más bajo porque las funciones son de Thumb. En otros procesadores la tabla guarda instrucciones de salto, o sirve para otra cosa.',
  falsosAmigos: [
    {
      palabra: 'vector',
      idioma: 'es',
      aclaracion:
        'Aquí un vector es la dirección de una función. No tiene que ver con `std::vector` ni con los registros con los que se hacen varias cuentas a la vez.',
    },
    {
      palabra: 'excepción',
      idioma: 'es',
      aclaracion:
        'Arm llama excepciones a todo lo que tiene un vector, y encender el chip es una. No son las que se lanzan con `throw`.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'manejador-de-reinicio',
      vinculo: 'se-implementa-con',
      explicacion: 'La segunda palabra de la tabla lleva a él.',
    },
    {
      termino: 'interrupcion',
      vinculo: 'se-distingue-de',
      explicacion:
        'La interrupción es el aviso. La tabla dice qué función se ocupa de cada uno, y está escrita de antemano.',
    },
  ],
  citas: [{ recurso: 'arm-2010-cortex-m4-dgug', lugar: '§2.3.4, pp. 2-23 y 2-24' }],
});
