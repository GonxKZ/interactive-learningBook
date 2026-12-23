import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'empaquetado-de-matrices',
  nombre: 'empaquetado de matrices',
  ingles: 'packing',
  variantes: ['empaquetar', 'packing', 'copia de la tesela'],
  necesidad:
    'Las filas de una tesela están separadas en la memoria. Cada una ocupa su página, y pueden caer todas en los mismos conjuntos de la caché.',
  definicion:
    'Copiar una tesela a un array seguido antes de trabajar con ella, con los números ya en el orden en que se van a usar.',
  frontera:
    'La copia cuesta un viaje por todos los datos de la tesela, así que solo compensa si después se usan muchas veces.',
  falsosAmigos: [
    {
      palabra: 'empaquetar',
      idioma: 'es',
      aclaracion:
        'En una `struct` es quitarle el relleno entre los campos, y en un registro vectorial, juntar números pequeños en uno. Aquí es copiar un trozo de matriz.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'teselado',
      vinculo: 'presupone',
      explicacion: 'Lo que se copia es una tesela, y se copia para que quepa de verdad en la caché.',
    },
    {
      termino: 'fallo-de-conflicto',
      vinculo: 'presupone',
      explicacion: 'Al quedar seguida, sus líneas se reparten por todos los conjuntos.',
    },
    {
      termino: 'alcance-de-la-tlb',
      vinculo: 'presupone',
      explicacion: 'Al quedar seguida ocupa las menos páginas posibles.',
    },
  ],
  citas: [{ recurso: 'goto-vandegeijn-2008-gemm', lugar: 'pp. 9 y 10' }],
});
