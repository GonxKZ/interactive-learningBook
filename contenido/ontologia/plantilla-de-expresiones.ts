import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'plantilla-de-expresiones',
  nombre: 'plantilla de expresiones',
  ingles: 'expression template',
  variantes: ['plantillas de expresiones'],
  necesidad:
    '`d = a + b + c` con vectores hace dos sumas completas y tira la primera. Escrito a mano sería un solo bucle.',
  definicion:
    'Hacer que un operador devuelva un objeto que describe la operación en vez de su resultado. El tipo de ese objeto es la expresión entera, y la cuenta se hace al asignarla, de una pasada.',
  frontera:
    'El objeto guarda referencias a los operandos. Si se guarda en una variable con `auto`, los intermedios ya se han destruido.',
  falsosAmigos: [],
  lenguajes: {
    c: { noExiste: 'Se escribe el bucle.' },
    cpp: {
      como: 'Operadores que devuelven plantillas unas dentro de otras.',
      codigo: 'Suma<Suma<Vector, Vector>, Vector>',
    },
    java: { noExiste: 'No se pueden definir operadores.' },
    python: {
      como: 'Algunas bibliotecas hacen lo mismo con objetos que forman un árbol, y lo recorren al ejecutar.',
    },
    rust: {
      como: 'Los iteradores funcionan así. `a.iter().zip(b)` es un tipo que describe lo que hay que hacer.',
    },
    cuda: { como: 'Igual que en C++.' },
  },
  vecinos: [
    {
      termino: 'sobrecarga-de-operadores',
      vinculo: 'presupone',
      explicacion: 'Los operadores son los que construyen el tipo.',
    },
    {
      termino: 'objeto-temporal',
      vinculo: 'presupone',
      explicacion: 'Es lo que se ahorra, y también lo que se queda colgando.',
    },
  ],
  citas: [
    { recurso: '08-paper-1995-veldhuizen-expression-templates', lugar: '«Optimizing Vector Expressions»' },
  ],
});
