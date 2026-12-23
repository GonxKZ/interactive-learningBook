import type { Lamina } from '#dominio/anatomia/lamina.ts';

const CARDELLI = '05-1985-cardelli-wegner-on-understanding-types-polymorphism';
const CPP23 = '07-spec-2023-wg21-cpp23-n4950';

const lamina: Lamina = {
  id: 'lam-arbol-del-polimorfismo',
  titulo: 'Las cuatro maneras de aceptar varios tipos',
  pregunta: 'Cuando algo vale para más de un tipo, ¿hay un solo código detrás o varios?',
  omite: [
    'El borrado de tipos, que junta la rama paramétrica y la de inclusión.',
    'Los conceptos, los rasgos y las clases de tipos, que ponen condiciones a la rama paramétrica.',
    'Los lenguajes que no comprueban los tipos antes de ejecutar.',
  ],
  fuentes: [{ recurso: CARDELLI, lugar: 'figura 1 y §1.3, págs. 4 y 5' }],
  piezas: [
    {
      id: 'polimorfismo',
      padre: null,
      nombre: 'Polimorfismo',
      categoria: 'ilustracion',
      queEs: 'Un mismo nombre que se puede usar con más de un tipo.',
      porQue: 'Es el tronco. Las ramas se separan por cómo se consigue.',
      termino: 'polimorfismo',
      cita: { recurso: CARDELLI, lugar: '§1.3, pág. 4' },
    },
    {
      id: 'universal',
      padre: null,
      nombre: 'Universal',
      categoria: 'ilustracion',
      queEs: 'Un solo código que vale para una infinidad de tipos.',
      porQue: 'Sirve también para los tipos que se inventen después.',
      cita: { recurso: CARDELLI, lugar: '§1.3, págs. 4 y 5' },
    },
    {
      id: 'universal/parametrico',
      padre: 'universal',
      nombre: 'Paramétrico',
      categoria: 'ilustracion',
      queEs: 'El tipo es un parámetro más.',
      porQue: 'La función hace lo mismo con todos, porque no sabe cuál es.',
      detalle: [
        'En C++, `template <class T> T segundo(T a, T b)`.',
        'En Java, `<T> T segundo(T a, T b)`. En Rust, `fn segundo<T>(a: T, b: T) -> T`.',
      ],
      termino: 'polimorfismo-parametrico',
      cita: { recurso: CARDELLI, lugar: '§1.3, pág. 5' },
    },
    {
      id: 'universal/inclusion',
      padre: 'universal',
      nombre: 'De inclusión',
      categoria: 'ilustracion',
      queEs: 'Un valor pertenece a varios tipos, unos dentro de otros.',
      porQue: 'La función pide el de fuera y acepta todos los de dentro.',
      detalle: [
        'En C++, `dos_veces(Animal const& a)` llamada con un `Perro`.',
        'En Java es lo que ocurre con cualquier variable de un tipo clase.',
      ],
      termino: 'polimorfismo-de-inclusion',
      cita: { recurso: CARDELLI, lugar: '§1.3, pág. 5' },
    },
    {
      id: 'ad-hoc',
      padre: null,
      nombre: 'Ad hoc',
      categoria: 'ilustracion',
      queEs: 'Vale para unos cuantos tipos, y con cada uno puede pasar algo distinto.',
      porQue: 'Por fuera parece una función. Por dentro son varias, o una con una conversión delante.',
      termino: 'polimorfismo-ad-hoc',
      cita: { recurso: CARDELLI, lugar: '§1.3, pág. 5' },
    },
    {
      id: 'ad-hoc/sobrecarga',
      padre: 'ad-hoc',
      nombre: 'Sobrecarga',
      categoria: 'ilustracion',
      queEs: 'Varias funciones con el mismo nombre.',
      porQue:
        'El compilador elige una mirando los argumentos. Con nombres distintos el programa sería el mismo.',
      detalle: [
        'En C++, `nombre(int)` y `nombre(char const*)`.',
        'Rust no la tiene. El mismo operador con varios tipos se consigue con rasgos.',
      ],
      capitulo: 'especializar-y-sobrecargar',
      cita: { recurso: CARDELLI, lugar: '§1.3, pág. 5' },
    },
    {
      id: 'ad-hoc/coercion',
      padre: 'ad-hoc',
      nombre: 'Coerción',
      categoria: 'ilustracion',
      queEs: 'Una función con un solo tipo, y una conversión que nadie ha escrito.',
      porQue: 'El argumento se cambia antes de entrar.',
      detalle: [
        'En C++, `mitad(7)`, donde `mitad` pide un `double`.',
        'En Rust hay que escribir la conversión.',
      ],
      termino: 'coercion',
      cita: { recurso: CARDELLI, lugar: '§1.3, pág. 5' },
    },
    {
      id: 'suma',
      padre: null,
      nombre: '`3 + 4.0`',
      categoria: 'norma',
      queEs: 'Un entero y un `double`, sumados.',
      porQue: 'Por fuera no se sabe si es sobrecarga, coerción o las dos.',
      detalle: ['En C++ son las dos. El 3 pasa a `double` y se usa la suma de `double`.'],
      cita: { recurso: CPP23, lugar: '§7.4, párr. 1' },
    },
  ],
  relaciones: [
    {
      tipo: 'alimenta',
      desde: 'polimorfismo',
      hacia: 'universal',
      explicacion: 'Un código para todos los tipos.',
    },
    { tipo: 'alimenta', desde: 'polimorfismo', hacia: 'ad-hoc', explicacion: 'Un arreglo para cada tipo.' },
    {
      tipo: 'alimenta',
      desde: 'universal',
      hacia: 'universal/parametrico',
      explicacion: 'Los tipos entran como parámetros.',
    },
    {
      tipo: 'alimenta',
      desde: 'universal',
      hacia: 'universal/inclusion',
      explicacion: 'Los tipos están unos dentro de otros.',
    },
    {
      tipo: 'alimenta',
      desde: 'ad-hoc',
      hacia: 'ad-hoc/sobrecarga',
      explicacion: 'Se elige entre varias funciones.',
    },
    {
      tipo: 'alimenta',
      desde: 'ad-hoc',
      hacia: 'ad-hoc/coercion',
      explicacion: 'Se cambia el argumento.',
    },
    { tipo: 'alimenta', desde: 'ad-hoc/sobrecarga', hacia: 'suma', explicacion: 'Hay varias sumas.' },
    { tipo: 'alimenta', desde: 'ad-hoc/coercion', hacia: 'suma', explicacion: 'Y el 3 se convierte.' },
  ],
  recorridos: [
    {
      id: 'cuantos-codigos',
      titulo: 'Contar cuántos códigos hay',
      pasos: [
        { pieza: 'universal/parametrico', texto: 'Uno, escrito una vez, para todos los tipos.' },
        { pieza: 'universal/inclusion', texto: 'Uno, que sirve para el tipo de fuera y los de dentro.' },
        { pieza: 'ad-hoc/sobrecarga', texto: 'Tantos como funciones se hayan escrito.' },
        { pieza: 'ad-hoc/coercion', texto: 'Uno, y solo para un tipo. Lo que cambia es el argumento.' },
      ],
    },
    {
      id: 'una-suma',
      titulo: 'Una línea que está en dos ramas',
      pasos: [
        { pieza: 'suma', texto: 'Un entero más un `double`.' },
        { pieza: 'ad-hoc/sobrecarga', texto: 'El `+` tiene una versión para enteros y otra para `double`.' },
        { pieza: 'ad-hoc/coercion', texto: 'No hay ninguna para uno de cada, así que el 3 pasa a ser 3.0.' },
      ],
    },
  ],
};

export default lamina;
