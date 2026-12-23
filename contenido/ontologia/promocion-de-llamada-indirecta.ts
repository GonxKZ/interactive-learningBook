import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'promocion-de-llamada-indirecta',
  nombre: 'promoción de llamada indirecta',
  ingles: 'indirect call promotion',
  variantes: ['promover una llamada indirecta', 'indirect call promotion', 'ICP'],
  necesidad:
    'Una llamada virtual o por un puntero a función no se puede insertar, porque no se sabe a dónde va. Muchas veces va casi siempre al mismo sitio.',
  definicion:
    'Poner delante de una llamada indirecta una comparación con la función más probable. Si es esa, se la llama directamente o se ejecuta su cuerpo ya insertado. Si no lo es, se hace la llamada de siempre.',
  frontera:
    'No se fía de la apuesta, porque la comprueba cada vez, y el resultado es el mismo aunque falle. Si las llamadas se reparten entre muchas funciones, no sirve de mucho.',
  falsosAmigos: [
    {
      palabra: 'promoción entera',
      idioma: 'es',
      aclaracion:
        'Es la conversión de un tipo pequeño a `int` antes de operar con él. No tiene nada que ver.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'optimizacion-guiada-por-perfil',
      vinculo: 'presupone',
      explicacion:
        'La función más probable suele salir del perfil. GCC también apuesta sin él cuando ve muy pocas candidatas.',
    },
    {
      termino: 'puntero-a-funcion',
      vinculo: 'presupone',
      explicacion: 'Es por donde va la llamada que se quiere evitar.',
    },
  ],
  citas: [
    { recurso: 'johnson-2017-thinlto', lugar: '§5.3, pág. 115' },
    {
      recurso: '04-especificacion-2025-gcc-optimize-strict-aliasing',
      lugar: '«-fdevirtualize-speculatively»',
    },
  ],
});
