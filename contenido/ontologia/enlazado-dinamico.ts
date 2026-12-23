import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'enlazado-dinamico',
  nombre: 'enlazado dinámico',
  ingles: 'dynamic linking',
  variantes: ['enlazador dinámico', 'dynamic linker', 'enlaza dinámicamente'],
  necesidad:
    'Si el código de una biblioteca no está dentro del ejecutable, las direcciones de sus funciones no se conocen hasta que las dos cosas están en la memoria.',
  definicion:
    'Dejar para el arranque, o para más tarde, la unión entre un programa y sus [[biblioteca-compartida|bibliotecas compartidas]]. Lo hace un programa aparte, el enlazador dinámico, dentro del propio proceso.',
  frontera:
    'No es todo o nada. El [[enlazador]] ya ha juntado los objetos propios, ha comprobado que cada nombre está en alguna biblioteca y ha dejado preparadas las tablas. Al arrancar solo se rellenan.',
  falsosAmigos: [
    {
      palabra: 'carga dinámica',
      idioma: 'es',
      aclaracion:
        'Es que el propio programa pida una biblioteca mientras corre, con `dlopen`. Utiliza el mismo enlazador dinámico.',
    },
  ],
  lenguajes: null,
  vecinos: [
    { termino: 'biblioteca-compartida', vinculo: 'presupone', explicacion: 'Son lo que se une al programa.' },
    {
      termino: 'got',
      vinculo: 'se-implementa-con',
      explicacion: 'Las direcciones que se averiguan se escriben ahí.',
    },
    {
      termino: 'cargador',
      vinculo: 'parte-de',
      explicacion: 'Es la segunda mitad de la carga de un programa en Linux.',
    },
  ],
  citas: [
    { recurso: '06-2007-taylor-linkers-complete-20-parts', lugar: 'partes 2 y 4' },
    { recurso: '03-especificacion-2011-drepper-dsohowto', lugar: '§1.5' },
  ],
});
