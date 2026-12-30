import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'cabecera-de-objeto',
  nombre: 'cabecera de un objeto',
  ingles: 'object header',
  variantes: ['cabecera del objeto', 'cabeceras de objeto', 'cabecera de objeto', 'object headers'],
  necesidad:
    'La máquina tiene un trozo de memoria y ha de saber qué hay en él. Sin mirar el programa, tiene que averiguar de qué clase es, cuánto mide y si alguien lo está usando en exclusiva.',
  definicion:
    'Los bytes que una máquina virtual pone delante de los campos de cada [[objeto]] para sus propias cuentas. En HotSpot van ahí la clase del objeto, su código *hash* cuando alguien lo ha pedido, su edad y si está cerrado.',
  frontera:
    'La especificación de Java no la menciona. Cuánto mide y qué lleva depende de la máquina, de su versión y de sus opciones, y cada objeto la paga tenga lo que tenga dentro.',
  falsosAmigos: [
    {
      palabra: 'archivo de cabecera',
      idioma: 'es',
      aclaracion:
        'En C y en C++, un archivo con declaraciones que otros incluyen. No está en la memoria del programa.',
    },
  ],
  lenguajes: {
    c: {
      noExiste:
        'Una `struct` son sus miembros y el relleno. Lo que `malloc` apunta delante del bloque es cosa suya, y no dice de qué tipo es.',
    },
    cpp: {
      como: 'Solo las clases con funciones virtuales llevan algo que no se ha escrito, un puntero a la tabla de su clase.',
      codigo:
        'struct A { int n; };                    // 4 bytes\nstruct B { int n; virtual ~B(); };      // 16 bytes en x86-64',
    },
    java: {
      como: 'En HotSpot de 64 bits ocupa 12 bytes, 16 u 8, según las opciones. Los arrays añaden cuatro para la longitud.',
    },
    python: {
      como: 'En CPython son 16 bytes, un contador de referencias y un puntero al tipo.',
    },
    rust: {
      noExiste:
        'Un valor son sus campos. Lo que haría falta para decidir en marcha va en la referencia `&dyn`.',
    },
    cuda: {
      noExiste: 'Como en C++, y sin nada que recorra la memoria preguntando de qué clase es cada cosa.',
    },
  },
  vecinos: [
    {
      termino: 'puntero-comprimido',
      vinculo: 'se-implementa-con',
      explicacion:
        'La clase se guarda en cuatro bytes, y no en ocho, con el mismo truco que las referencias.',
    },
    {
      termino: 'identidad-de-objeto',
      vinculo: 'presupone',
      explicacion: 'Lleva el cerrojo y el hash, que son de un objeto concreto y no de su valor.',
    },
  ],
  citas: [{ recurso: '09-2025-jep-450-compact-object-headers-exp', lugar: '«Current object headers»' }],
});
