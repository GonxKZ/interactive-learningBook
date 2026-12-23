import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'espacio-de-estado',
  nombre: 'espacio de estado',
  ingles: 'state space',
  variantes: ['state space'],
  necesidad:
    'Una dirección no dice en qué memoria está el dato, y la GPU usa una instrucción distinta para cada una.',
  definicion:
    'En PTX, la zona de almacenamiento a la que pertenece una variable. Dice quién la ve, si se puede escribir y si tiene dirección.',
  frontera:
    'Es una clasificación del lenguaje, y no un mapa del chip. Dos espacios distintos pueden estar en la misma memoria física, como `.global` y `.local`, y el paso de PTX a SASS puede cambiar de sitio una variable.',
  falsosAmigos: [
    {
      palabra: 'estado',
      idioma: 'es',
      aclaracion:
        'No tiene que ver con los estados por los que pasa un programa. Aquí el estado es lo que hay guardado.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'ptx',
      vinculo: 'parte-de',
      explicacion: 'Es la manera que tiene PTX de nombrar las memorias.',
    },
    {
      termino: 'memoria-local-cuda',
      vinculo: 'se-distingue-de',
      explicacion: 'La local es uno de los espacios.',
    },
  ],
  citas: [{ recurso: '17-2026-nvidia-ptx-isa-9-5', lugar: '§5.1' }],
});
