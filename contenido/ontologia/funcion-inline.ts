import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'funcion-inline',
  nombre: 'función `inline`',
  ingles: 'inline function',
  variantes: ['funciones inline', 'inline'],
  necesidad:
    'Una función de dos líneas va en una cabecera, y la incluyen veinte archivos. Cada uno la compila, y al enlazar aparecen veinte definiciones de lo mismo.',
  definicion:
    'Una función que se puede definir en varios archivos del mismo programa si todas las definiciones son iguales. El programa se comporta como si hubiera una.',
  frontera:
    'No garantiza que la llamada se sustituya por el cuerpo. Eso lo decide el optimizador, que lo hace también con las que no llevan la palabra. Si las definiciones no son iguales, nadie está obligado a avisar.',
  falsosAmigos: [
    {
      palabra: 'inline',
      idioma: 'en',
      aclaracion:
        '«Hacer *inline* una llamada» es poner el cuerpo en su lugar. En español se dice expandirla. Es una optimización, y la palabra clave es una regla sobre definiciones.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Parecida, con otra regla. La definición `inline` no crea la función, y hay que pedirla en un archivo con `extern inline`.',
      codigo: 'inline int doble(int n) { return 2 * n; }',
    },
    cpp: {
      como: 'Lo son sin escribirlo las definidas dentro de una clase y las `constexpr`. Desde C++17 hay también variables `inline`.',
      codigo: 'inline int doble(int n) { return 2 * n; }',
    },
    java: {
      noExiste:
        'Cada método está en un solo sitio, el archivo de su clase. Expandir llamadas es cosa de la máquina virtual.',
    },
    python: { noExiste: 'Una función se define al ejecutar su archivo, una vez por módulo.' },
    rust: {
      como: 'El atributo `#[inline]` pide que se pueda expandir desde otra biblioteca. Las definiciones repetidas no hacen falta.',
      codigo: '#[inline]\nfn doble(n: i32) -> i32 { 2 * n }',
    },
    cuda: { como: 'Como en C++.' },
  },
  vecinos: [
    {
      termino: 'funcion',
      vinculo: 'es-un',
      explicacion: 'Se declara, se llama y tiene una sola dirección, como las demás.',
    },
  ],
  citas: [{ recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§9.2.8, párrs. 2 a 6' }],
});
