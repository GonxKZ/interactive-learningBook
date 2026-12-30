import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'sobrecarga-de-operadores',
  nombre: 'sobrecarga de operadores',
  ingles: 'operator overloading',
  variantes: [
    'operador sobrecargado',
    'operadores sobrecargados',
    'sobrecargar un operador',
    'función de operador',
    'operator overloading',
  ],
  necesidad:
    'Con un `int` se escribe `a + b`. Con un tipo tuyo, el compilador no sabe qué es sumar, y sin ayuda habría que escribir `sumar(a, b)` en todas partes.',
  definicion:
    'Escribir una función con nombre de operador, como `operator+`, para decir qué hace ese signo con un tipo propio. La expresión `a + b` se convierte en una llamada a ella.',
  frontera:
    'Solo se le da significado al signo. Cuántos operandos tiene, con qué se agrupa y en qué orden siguen siendo los de siempre, y al menos uno de los operandos tiene que ser de una clase o de una enumeración.',
  falsosAmigos: [
    {
      palabra: 'sobrecarga',
      idioma: 'es',
      aclaracion:
        'En la vida corriente es poner de más. Aquí es que un mismo nombre, o un mismo signo, tenga varias funciones y se elija por los tipos.',
    },
    {
      palabra: 'override',
      idioma: 'en',
      aclaracion:
        'Es otra cosa. Quiere decir que una clase derivada pone su propia versión de una función virtual de la base.',
    },
  ],
  lenguajes: {
    c: { noExiste: 'Los operadores hacen lo que dice el lenguaje, y con una `struct` casi ninguno vale.' },
    cpp: {
      como: 'Con una función llamada `operator` y el signo, dentro o fuera de la clase.',
      codigo: 'Fraccion operator+(Fraccion a, const Fraccion& b);',
    },
    java: { noExiste: 'Se escriben métodos con nombre, como `a.add(b)` en `BigInteger`.' },
    python: {
      como: 'Con métodos de nombre reservado. `a + b` prueba con `a.__add__(b)` y, si no sirve, con `b.__radd__(a)`.',
    },
    rust: { como: 'Cumpliendo un rasgo de la biblioteca, como `Add` para `+`.' },
    cuda: { como: 'Como en C++, y la función puede compilarse para la CPU, para la GPU o para las dos.' },
  },
  vecinos: [
    {
      termino: 'operador',
      vinculo: 'presupone',
      explicacion: 'Los signos, y cómo se agrupan, ya están en el lenguaje. No se pueden inventar otros.',
    },
    {
      termino: 'amigo-oculto',
      vinculo: 'se-implementa-con',
      explicacion: 'Es la manera más recogida de escribir los operadores de dos operandos.',
    },
  ],
  citas: [{ recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§12.4.1, párr. 4 y 7' }],
});
