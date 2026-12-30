import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'analisis-amortizado',
  nombre: 'análisis amortizado',
  ingles: 'amortized analysis',
  variantes: ['coste amortizado', 'tiempo constante amortizado'],
  necesidad:
    'La inserción número 513 de un vector que dobla copia 512 elementos, y las 511 siguientes no copian ninguno. Si a cada una se le apunta el coste de la peor, la cuenta sale cuadrática y no se parece a lo que pasa.',
  definicion:
    'Manera de acotar lo que cuestan muchas operaciones seguidas y repartirlo entre todas. Una operación cuesta T(n) amortizado si `k` cualesquiera cuestan juntas, como mucho, `k` · T(n).',
  frontera:
    'La cota es del total. Una operación suelta puede costar mucho más, y quien tenga que contestar siempre a tiempo necesita otra garantía.',
  falsosAmigos: [
    {
      palabra: 'caso medio',
      idioma: 'es',
      aclaracion:
        'El [[caso-medio|caso medio]] promedia entre entradas posibles y supone que unas son tan probables como otras. Aquí no hay probabilidades, y la cota vale también para la peor serie de operaciones.',
    },
    {
      palabra: 'amortizar',
      idioma: 'es',
      aclaracion:
        'En contabilidad es repartir entre varios años lo que costó una máquina. La idea es la misma, con operaciones en lugar de años.',
    },
  ],
  lenguajes: {
    c: {
      noExiste:
        'La norma de C no habla de costes. Quien hace crecer un trozo con `realloc` decide por cuánto.',
    },
    cpp: {
      como: 'La norma lo exige por escrito. `push_back` en un `std::vector` tiene que costar un tiempo constante amortizado.',
    },
    java: {
      como: 'La documentación de `ArrayList` promete que `add` tarda un tiempo constante amortizado.',
    },
    python: {
      noExiste:
        'La referencia del lenguaje no promete costes. En CPython, `append` crece dejando sitio de más y sale constante amortizado.',
    },
    rust: {
      como: 'La documentación de `Vec` garantiza que `push` cuesta O(1) amortizado, y añade que no promete ninguna estrategia de crecimiento concreta.',
    },
    cuda: {
      noExiste:
        'Un kernel no suele mudar estructuras mientras corre. El reparto se hace al revés, contando primero cuánto necesita cada hilo y pidiéndolo todo de una vez.',
    },
  },
  vecinos: [
    {
      termino: 'caso-medio',
      vinculo: 'se-distingue-de',
      explicacion:
        'El caso medio necesita suponer cómo son las entradas. El coste amortizado no supone nada.',
    },
    {
      termino: 'notacion-asintotica',
      vinculo: 'presupone',
      explicacion: 'El resultado se escribe con ella, como en «Θ(1) amortizado».',
    },
  ],
  citas: [
    { recurso: 'mit-6006-2020-lec02', lugar: 'p. 4' },
    { recurso: 'mit-6046j-2015-lec05', lugar: 'pp. 1 a 4' },
  ],
});
