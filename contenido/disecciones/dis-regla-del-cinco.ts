import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const CPP23 = '07-spec-2023-wg21-cpp23-n4950';
const GUIA = '07-guide-2026-isocpp-core-guidelines';

const texto = `~Estela();
Estela(const Estela& otra);
Estela& operator=(const Estela& otra);
Estela(Estela&& otra) noexcept;
Estela& operator=(Estela&& otra) noexcept;
`;

const diseccion: Diseccion = {
  id: 'dis-regla-del-cinco',
  titulo: 'Las cinco declaraciones',
  pregunta: '¿Qué dice cada símbolo de estas cinco líneas y qué pasa si falta?',
  gramatica: 'cpp',
  texto,
  seLee:
    'El destructor, el constructor de copia, la asignación de copia, el constructor de movimiento y la asignación de movimiento.',
  tramos: {
    destructor: [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 11 }],
    'constructor-de-copia': [{ linea: 2, columna: 1, lineaFinal: 2, columnaFinal: 28 }],
    'constructor-de-copia/mirar': [{ linea: 2, columna: 8, lineaFinal: 2, columnaFinal: 21 }],
    'asignacion-de-copia': [{ linea: 3, columna: 1, lineaFinal: 3, columnaFinal: 39 }],
    'asignacion-de-copia/devuelve': [{ linea: 3, columna: 1, lineaFinal: 3, columnaFinal: 9 }],
    'asignacion-de-copia/nombre': [{ linea: 3, columna: 9, lineaFinal: 3, columnaFinal: 18 }],
    'constructor-de-movimiento': [{ linea: 4, columna: 1, lineaFinal: 4, columnaFinal: 32 }],
    'constructor-de-movimiento/llevarse': [{ linea: 4, columna: 8, lineaFinal: 4, columnaFinal: 16 }],
    'constructor-de-movimiento/no-lanza': [{ linea: 4, columna: 23, lineaFinal: 4, columnaFinal: 31 }],
    'asignacion-de-movimiento': [{ linea: 5, columna: 1, lineaFinal: 5, columnaFinal: 43 }],
  },
  piezas: [
    {
      id: 'destructor',
      padre: null,
      nombre: 'El destructor',
      ingles: 'destructor',
      categoria: 'norma',
      queEs: 'Se ejecuta cuando la estela muere. Devuelve la memoria de las alturas.',
      porQue: 'Es la que se escribe primero, y la que avisa de que hacen falta las otras cuatro.',
      sinElla: 'Cada estela dejaría sus alturas sin devolver.',
      detalle: ['Declararlo hace que el compilador deje de poner los dos movimientos.'],
      cita: { recurso: CPP23, lugar: '§11.4.5.3, párr. 8' },
      termino: 'destructor',
    },
    {
      id: 'constructor-de-copia',
      padre: null,
      nombre: 'El constructor de copia',
      ingles: 'copy constructor',
      categoria: 'norma',
      queEs: 'Hace una estela nueva igual que otra.',
      porQue: 'Se ejecuta en `Estela b = a;`, al pasar una estela por valor y al meterla en un contenedor.',
      sinElla:
        '`Estela b = a;` no compilaría. Con los movimientos declarados, el compilador elimina la copia que falte. Si tampoco estuvieran ellos, pondría la suya, con el puntero compartido.',
    },
    {
      id: 'constructor-de-copia/mirar',
      padre: 'constructor-de-copia',
      nombre: '`const Estela&`',
      categoria: 'norma',
      queEs: 'Una referencia por la que solo se mira.',
      porQue: 'Copiar no debe cambiar el original.',
      sinElla: 'Sin el `const` no se podría copiar una estela constante.',
      cita: { recurso: CPP23, lugar: '§11.4.5.3, párr. 4' },
    },
    {
      id: 'asignacion-de-copia',
      padre: null,
      nombre: 'La asignación de copia',
      ingles: 'copy assignment operator',
      categoria: 'norma',
      queEs: 'Da a una estela que ya existe el valor de otra.',
      porQue: 'Tiene que ocuparse de las alturas que había, y por eso no vale el constructor.',
      sinElla:
        '`b = a;` no compilaría, por lo mismo. Sin los movimientos se usaría la del compilador, que no devuelve las alturas viejas y devolvería dos veces las nuevas.',
    },
    {
      id: 'asignacion-de-copia/devuelve',
      padre: 'asignacion-de-copia',
      nombre: 'Lo que devuelve',
      categoria: 'norma',
      queEs: 'Una referencia al objeto de la izquierda.',
      porQue: 'Es lo que hacen los tipos del lenguaje, y así se puede escribir `a = b = c`.',
      cita: { recurso: GUIA, lugar: 'C.60' },
    },
    {
      id: 'asignacion-de-copia/nombre',
      padre: 'asignacion-de-copia',
      nombre: '`operator=`',
      categoria: 'norma',
      queEs: 'El nombre de la función que se ejecuta con `b = a`.',
      porQue: 'El compilador traduce el signo a una llamada a `b.operator=(a)`.',
      capitulo: 'operadores',
    },
    {
      id: 'constructor-de-movimiento',
      padre: null,
      nombre: 'El constructor de movimiento',
      ingles: 'move constructor',
      categoria: 'norma',
      queEs: 'Hace una estela nueva quedándose con las alturas de otra.',
      porQue:
        'Cuando el original no se va a usar más, copiar las alturas para tirarlas después es perder el tiempo.',
      sinElla: 'Se usaría la copia. El programa haría lo mismo, más despacio.',
      capitulo: 'mover',
    },
    {
      id: 'constructor-de-movimiento/llevarse',
      padre: 'constructor-de-movimiento',
      nombre: '`Estela&&`',
      ingles: 'rvalue reference',
      categoria: 'norma',
      queEs: 'Una referencia que solo acepta objetos de los que ya no depende nadie.',
      porQue:
        'No lleva `const`, porque hay que vaciar el original para que su destructor no libere lo que se le ha quitado.',
      sinElla: 'Con un solo `&` la función competiría con la copia, y `Estela b = a;` vaciaría `a`.',
      capitulo: 'mover',
    },
    {
      id: 'constructor-de-movimiento/no-lanza',
      padre: 'constructor-de-movimiento',
      nombre: '`noexcept`',
      categoria: 'norma',
      queEs: 'La promesa de que no saldrá ninguna excepción de aquí.',
      porQue:
        'Cambiar de manos un puntero no puede fallar. Un `std::vector` lo mira antes de mover sus elementos al crecer.',
      sinElla: 'Al crecer, el vector los copiaría uno a uno para no arriesgarse a quedarse a medias.',
      cita: { recurso: GUIA, lugar: 'C.66' },
    },
    {
      id: 'asignacion-de-movimiento',
      padre: null,
      nombre: 'La asignación de movimiento',
      ingles: 'move assignment operator',
      categoria: 'norma',
      queEs: 'Lo mismo, sobre una estela que ya existe.',
      porQue: 'Se ejecuta en `b = crear();`, donde lo de la derecha muere al acabar la línea.',
      sinElla: 'Con el movimiento de arriba declarado, el compilador tampoco pone esta.',
      cita: { recurso: CPP23, lugar: '§11.4.6, párr. 4' },
    },
  ],
  relaciones: [
    {
      tipo: 'precede',
      desde: 'destructor',
      hacia: 'constructor-de-copia',
      explicacion:
        'Si hay algo que devolver al morir, hay algo que no se puede copiar sin pensar. Esa es la regla del tres.',
    },
    {
      tipo: 'compite',
      desde: 'constructor-de-copia/mirar',
      hacia: 'constructor-de-movimiento/llevarse',
      explicacion:
        'El compilador elige entre las dos según lo que se le dé. Un objeto con nombre va a la primera, y un temporal, a la segunda.',
    },
    {
      tipo: 'necesita',
      desde: 'asignacion-de-copia',
      hacia: 'constructor-de-copia',
      explicacion: 'Se escribe copiando primero e intercambiando después, y para eso usa la otra.',
    },
    {
      tipo: 'describe',
      desde: 'asignacion-de-copia/nombre',
      hacia: 'asignacion-de-copia/devuelve',
      explicacion: 'La función se llama como el signo, y devuelve lo que valdría la expresión.',
    },
    {
      tipo: 'protege',
      desde: 'constructor-de-movimiento/no-lanza',
      hacia: 'asignacion-de-movimiento',
      explicacion:
        'Las dos llevan la promesa. La asignación la puede hacer porque usa el constructor y un intercambio.',
    },
    {
      tipo: 'compite',
      desde: 'constructor-de-movimiento',
      hacia: 'constructor-de-copia',
      explicacion: 'Si falta el movimiento, su trabajo lo hace la copia.',
    },
  ],
  recorridos: [
    {
      id: 'quien-llama-a-cada-una',
      titulo: 'Qué línea ejecuta cada una',
      pasos: [
        {
          pieza: 'constructor-de-copia',
          texto: '`Estela b = a;` hace una nueva a partir de otra que sigue viva.',
        },
        { pieza: 'asignacion-de-copia', texto: '`b = a;` cambia una que ya existía.' },
        {
          pieza: 'constructor-de-movimiento',
          texto: '`Estela c = std::move(a);` se queda con lo de `a`, que queda vacía.',
        },
        {
          pieza: 'asignacion-de-movimiento',
          texto: '`b = std::move(c);` devuelve lo que tenía `b` y se queda con lo de `c`.',
        },
        { pieza: 'destructor', texto: 'Al final se destruyen las tres, y solo una tiene algo que devolver.' },
      ],
    },
  ],
  fuentes: [
    { recurso: CPP23, lugar: '§11.4.5.3, §11.4.6 y §11.4.7' },
    { recurso: GUIA, lugar: 'C.21, C.60 y C.66' },
  ],
};

export default diseccion;
