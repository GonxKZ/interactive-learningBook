import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'compresion-xor',
  nombre: 'compresión con XOR',
  ingles: 'XOR compression',
  variantes: ['XOR con el anterior'],
  necesidad:
    'Los números con decimales ocupan ocho bytes, y la resta de dos que se parecen ocupa otros ocho.',
  definicion:
    'Hacer un XOR de los 64 bits de un número con los del anterior y guardar solo el trozo en el que hay unos, con dónde empieza y cuánto mide.',
  frontera:
    'Vale para números que se repiten o que son enteros. Con decimales como 24,6, que no son exactos en binario, casi no ahorra.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'coma-flotante',
      vinculo: 'presupone',
      explicacion:
        'Funciona porque dos números parecidos tienen iguales el signo, el exponente y los primeros bits.',
    },
  ],
  citas: [{ recurso: '16_pap_2015_pelkonen_gorilla_time_series_database_vldb', lugar: '§4.1.2, pp. 5-6' }],
});
