import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'cadena-compacta',
  nombre: 'cadena compacta',
  ingles: 'compact string',
  variantes: ['cadenas compactas', 'texto compacto', 'compact strings'],
  necesidad: 'Si cada letra se guarda en dos bytes, un texto en español gasta la mitad del sitio en ceros.',
  definicion:
    'La manera en que HotSpot guarda un [[cadena|texto]] desde Java 9. Las letras van en un array de bytes, una por byte si todas están en Latin-1 y dos por unidad si hay alguna que no, y un campo dice cuál de las dos es.',
  frontera:
    'No comprime nada, en el sentido en que lo hace un compresor de archivos. Un texto de mil letras de Latin-1 ocupa mil bytes diga lo que diga. Y va por textos enteros, así que un solo carácter de fuera los pasa todos a dos bytes.',
  falsosAmigos: [
    {
      palabra: 'compact object headers',
      idioma: 'en',
      aclaracion: 'Es otro ahorro de HotSpot, que encoge la cabecera de todos los objetos.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'utf-8',
      vinculo: 'alternativa-a',
      explicacion:
        'También gasta un byte en las letras corrientes, pero cada carácter ocupa lo suyo y no se puede ir directo al número cien.',
    },
    {
      termino: 'par-subrogado',
      vinculo: 'se-distingue-de',
      explicacion: 'Los pares son parte de lo que promete el lenguaje. Esto es cómo lo guarda una máquina.',
    },
  ],
  citas: [{ recurso: '09-2017-jep-254-compact-strings', lugar: '«Description»' }],
});
