import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'vector-dinamico',
  nombre: 'vector dinámico',
  ingles: 'dynamic array',
  variantes: ['vectores dinámicos', 'array dinámico'],
  necesidad:
    'Al empezar a leer un archivo no se sabe cuántas líneas tiene. Un array pide el número antes de crearse, y mudarse a uno nuevo con cada línea que llega acaba copiando muchísimo más de lo que se lee.',
  definicion:
    'Array con más casillas de las que usa, que lleva la cuenta de cuántas están ocupadas y se muda a otro mayor cuando se llena. Si cada vez multiplica su capacidad por el mismo número, añadir al final cuesta Θ(1) amortizado.',
  frontera:
    'La mudanza cambia la dirección de todos los elementos y copia todos en una sola operación. Meter o quitar al principio o en medio sigue costando lo que en un array.',
  falsosAmigos: [
    {
      palabra: 'vector',
      idioma: 'es',
      aclaracion:
        'El vector de las matemáticas tiene un número fijo de componentes y se puede sumar. El registro vectorial de un procesador es otra cosa más, varios números que se operan con una sola instrucción.',
    },
    {
      palabra: 'dinámico',
      idioma: 'es',
      aclaracion:
        'Dice que el tamaño cambia mientras el programa funciona. Un trozo de tamaño fijo pedido con `malloc` también es memoria dinámica, y no crece.',
    },
  ],
  lenguajes: {
    c: {
      como: 'No lo trae el lenguaje. Se hace con un puntero, dos contadores y `realloc`.',
      codigo: 'struct caja {\n    long *datos;\n    size_t n, cabe;\n};',
    },
    cpp: {
      como: '`std::vector`. La norma pide que añadir al final cueste un tiempo constante amortizado y no dice por cuánto se multiplica. libstdc++ dobla.',
      codigo: 'std::vector<long> v;\nv.reserve(1000);\nv.push_back(42);',
    },
    java: {
      como: '`ArrayList`, que guarda referencias a objetos. Para tener los números seguidos hay que usar un array de `long` y mudarlo a mano.',
    },
    python: {
      como: 'Es el tipo `list`, un array de referencias que crece al hacer `append`.',
      codigo: 'v = []\nv.append(42)',
    },
    rust: {
      como: '`Vec<T>`. El compilador no deja guardar una referencia a un elemento y después hacer `push`, así que una mudanza no puede dejar a nadie con una dirección vieja.',
      codigo: 'let mut v = Vec::with_capacity(1000);\nv.push(42);',
    },
    cuda: {
      como: 'Thrust trae `thrust::device_vector`, que vive en la memoria de la GPU y se agranda desde la CPU. Un kernel no puede hacerlo crecer.',
    },
  },
  vecinos: [
    {
      termino: 'array',
      vinculo: 'se-implementa-con',
      explicacion: 'Dentro hay un array corriente. Lo demás son dos cuentas y la mudanza.',
    },
    {
      termino: 'invalidacion-de-iteradores',
      vinculo: 'se-distingue-de',
      explicacion: 'Es lo que les pasa a las direcciones guardadas cada vez que el vector se muda.',
    },
    {
      termino: 'analisis-amortizado',
      vinculo: 'presupone',
      explicacion:
        'Mirando las operaciones de una en una parece carísimo. Hace falta repartir la mudanza entre todas para ver que no lo es.',
    },
  ],
  citas: [
    { recurso: 'mit-6006-2020-lec02', lugar: 'p. 3' },
    { recurso: '07-spec-2026-wg21-cpp26-n5050', lugar: '§23.3.13' },
    { recurso: 'morin-ods-2015', lugar: '§2.1' },
  ],
});
