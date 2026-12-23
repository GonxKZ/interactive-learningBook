import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'cache-de-claves-y-valores',
  nombre: 'caché de claves y valores',
  ingles: 'KV cache',
  variantes: ['caché KV', 'KV cache'],
  necesidad:
    'Al escribir un texto palabra a palabra, cada palabra nueva tiene que mirar a todas las anteriores. Sus claves y sus valores ya se calcularon, y no cambian.',
  definicion:
    'La memoria en la que un modelo guarda las claves y los valores de las posiciones que ya ha procesado, para no repetirlos en cada palabra.',
  frontera:
    'Crece con cada palabra hasta que la petición acaba. Hay una por petición, y dentro, una por cada capa y cada cabeza del modelo.',
  falsosAmigos: [
    {
      palabra: 'caché',
      idioma: 'es',
      aclaracion:
        'Una [[cache|caché]] del procesador puede tirar un dato, porque hay otra copia. Si se tira esta hay que volver a calcularla.',
    },
  ],
  lenguajes: null,
  vecinos: [{ termino: 'atencion', vinculo: 'presupone', explicacion: 'Guarda dos de sus tres entradas.' }],
  citas: [{ recurso: '17-2023-kwon-pagedattention-vllm-sosp', lugar: 'págs. 3 y 4' }],
});
