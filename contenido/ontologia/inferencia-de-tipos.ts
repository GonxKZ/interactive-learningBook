import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'inferencia-de-tipos',
  nombre: 'inferencia de tipos',
  ingles: 'type inference',
  variantes: ['deducción de tipos', 'inferir el tipo', 'reconstrucción de tipos', 'type reconstruction'],
  necesidad:
    'Al lado de `x` hay un `+ 1`, y cualquiera que lo lea sabe que `x` es un número. Escribir además su tipo es repetir algo que ya está dicho, y hay que repetirlo en cada variable.',
  definicion:
    'Averiguar el [[tipo]] de cada parte de un programa a partir de cómo se usa, sin que esté escrito. La hace el compilador antes de ejecutar nada.',
  frontera:
    'Que no se escriban los tipos no quiere decir que no los haya. Un programa de ML está tan comprobado como uno en el que se declaran todos. Hasta dónde llega depende del lenguaje. Los hay que miran la función entera, y otros, solo el valor con el que empieza una variable.',
  falsosAmigos: [
    {
      palabra: 'inferencia estadística',
      idioma: 'es',
      aclaracion:
        'Sacar conclusiones de una muestra, con una probabilidad de equivocarse. La de tipos es una deducción y no falla.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Desde C23, `auto` toma el tipo del valor con el que se inicia una variable.',
      codigo: 'auto n = 3;      // int',
    },
    cpp: {
      como: '`auto` toma el tipo del valor inicial, y al llamar a una plantilla se averiguan sus tipos por los argumentos.',
      codigo: 'auto n = 3;           // int\nstd::max(2.5, n * 1.0);  // max<double>',
    },
    java: {
      como: '`var` toma el tipo del valor inicial, solo en variables locales. En los métodos genéricos se deducen los parámetros de tipo.',
      codigo: 'var nombres = List.of("Ada");   // List<String>',
    },
    python: {
      noExiste:
        'El lenguaje no comprueba tipos antes de ejecutar. Lo hacen herramientas aparte, que sí deducen los que no se han escrito.',
    },
    rust: {
      como: 'Mira el cuerpo de la función entera, y el tipo de una variable puede salir de una línea posterior. En la cabecera hay que escribirlos.',
      codigo: 'let mut v = Vec::new();\nv.push(1u8);          // v es Vec<u8>',
    },
    cuda: { como: 'Como en C++.' },
  },
  vecinos: [
    {
      termino: 'unificacion',
      vinculo: 'se-implementa-con',
      explicacion: 'Las pistas se escriben como igualdades entre tipos, y se resuelven así.',
    },
    {
      termino: 'tipado-dinamico',
      vinculo: 'se-distingue-de',
      explicacion: 'Allí tampoco se escriben los tipos, y lo que se hace es mirarlos al ejecutar.',
    },
    {
      termino: 'tipado-estatico',
      vinculo: 'presupone',
      explicacion: 'Solo tiene sentido averiguar antes de ejecutar algo que se comprueba antes de ejecutar.',
    },
  ],
  citas: [
    { recurso: '05-1978-milner-theory-of-type-polymorphism', lugar: '§1, pp. 349 y 350' },
    { recurso: '05-1985-cardelli-wegner-on-understanding-types-polymorphism', lugar: '§1.2, p. 4' },
  ],
});
