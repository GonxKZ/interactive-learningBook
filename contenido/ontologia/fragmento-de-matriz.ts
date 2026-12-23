import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'fragmento-de-matriz',
  nombre: 'fragmento',
  ingles: 'fragment',
  variantes: ['fragment'],
  necesidad:
    'Una matriz de 16 × 16 no cabe en los registros de un hilo, y la instrucción que la multiplica la ejecutan 32 hilos juntos. Hay que decir qué parte lleva cada uno.',
  definicion:
    'La matriz pequeña que un warp tiene repartida entre los registros de sus 32 hilos, y también el trozo que le toca a cada hilo.',
  frontera:
    'En `wmma` no se sabe qué número tiene cada hilo, y puede cambiar de una arquitectura a otra. En `mma.sync` está escrito en el manual, y hay que respetarlo.',
  falsosAmigos: [
    {
      palabra: 'fragment',
      idioma: 'en',
      aclaracion:
        'En gráficos, un fragmento es lo que se calcula para cada punto de la pantalla. No tienen nada que ver.',
    },
  ],
  lenguajes: {
    c: {
      noExiste:
        'Es del hardware de NVIDIA. Lo más parecido es un registro vectorial, y ese lo tiene entero un solo hilo.',
    },
    cpp: { noExiste: 'La norma no reparte una variable entre varios hilos.' },
    java: { noExiste: 'La biblioteca estándar no llega a estas unidades.' },
    python: { noExiste: 'Se usan a través de bibliotecas, que lo hacen por dentro.' },
    rust: { noExiste: 'La biblioteca estándar no llega a estas unidades.' },
    cuda: {
      como: 'Es una variable del kernel. Se carga, se multiplica y se guarda con funciones que ejecuta el warp entero.',
      codigo: 'wmma::fragment<wmma::matrix_a, 16, 16, 16, half, wmma::row_major> a;',
    },
  },
  vecinos: [
    {
      termino: 'warp',
      vinculo: 'presupone',
      explicacion:
        'El reparto es entre los 32 carriles de un warp, y las funciones las tienen que llamar todos.',
    },
    {
      termino: 'tesela-de-hilo',
      vinculo: 'se-distingue-de',
      explicacion:
        'Una tesela de hilo la calcula entera un hilo. Los números de un fragmento no le sirven a un hilo si faltan los demás.',
    },
  ],
  citas: [
    { recurso: '17-2026-nvidia-cuda-programming-guide-13-5', lugar: '§5.4.11.1' },
    { recurso: '17-2026-nvidia-ptx-isa-9-5', lugar: '§9.7.16.5.8' },
  ],
});
