import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'tabla-de-excepciones',
  nombre: 'tabla de excepciones',
  ingles: 'exception table',
  variantes: ['tablas de excepciones', 'exception table', 'LSDA'],
  necesidad:
    'Si una llamada lanza hay que saber a dónde ir, y apuntarlo mientras el programa corre costaría tiempo aunque nunca fallara nada.',
  definicion:
    'Tabla que escribe el compilador para cada función y que dice, para cada llamada, en qué parte del código se sigue si lanza y con qué tipos.',
  frontera: 'Nadie la lee hasta que se lanza algo. Ocupa sitio en el archivo desde el principio.',
  falsosAmigos: [
    {
      palabra: 'tabla de vectores',
      idioma: 'es',
      aclaracion:
        'La de un procesador, con la dirección de lo que atiende cada interrupción o cada fallo del hardware.',
    },
  ],
  lenguajes: null,
  vecinos: [
    { termino: 'rutina-de-personalidad', vinculo: 'presupone', explicacion: 'La única que la lee.' },
    {
      termino: 'desenrollado-de-pila',
      vinculo: 'parte-de',
      explicacion: 'Dice qué hay que limpiar en cada función.',
    },
  ],
  citas: [
    { recurso: '06-2026-itanium-cxx-abi-exception-handling', lugar: '§1.1' },
    { recurso: '07-spec-2006-iso-tr18015', lugar: '§5.4.1.2, pp. 39 y 40' },
  ],
});
