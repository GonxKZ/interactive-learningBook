import { definirMito } from '#dominio/mitos/mito.ts';

export default definirMito({
  id: 14,
  creencia: 'Los genéricos son lo mismo en todos los lenguajes, y solo cambia cómo se escriben.',
  porQueConvence:
    'Una pila de C++, una de Java y una de Rust se parecen línea por línea, con sus ángulos y su `T`. Quien ha aprendido una lee las otras sin ayuda, y con ellas hace los mismos programas.',
  reto: {
    situacion:
      '`hondo(n, x)` es una función genérica de cuatro líneas. Si `n` es 0 devuelve 0, y si no, mete `x` en una `Caja`, se llama a sí misma con `n - 1` y suma uno. `Caja` también es genérica. En `main` se escribe `hondo(5, 7)`. En Java escribe un 5.',
    pregunta: '¿Qué hace en C++, escrita igual?',
    opciones: [
      {
        texto: 'Escribe un 5',
        razonamiento:
          'Son cinco llamadas, y después `n` vale 0 y se acaba. El programa es el mismo y las cuentas también.',
        ocurriria: { clase: 'exito', salida: { contiene: '5' } },
      },
      {
        texto: 'No compila',
        razonamiento:
          'Cada llamada es con un tipo nuevo, y C++ tiene que hacer una copia de la función para cada uno. Al compilar no sabe que `n` va a llegar a 0.',
        ocurriria: {
          clase: 'no-compila',
          diagnostico: 'template instantiation depth exceeds maximum of 900',
        },
      },
    ],
  },
  contraejemplo: { ejemplo: 'genericos-comparados/hondo', paso: 'cpp', archivo: 'hondo.cpp' },
  queHaPasado:
    'Para compilar `hondo<int>` hace falta `hondo<Caja<int>>`, y para esa, `hondo<Caja<Caja<int>>>`. La lista no se acaba, y GCC lo deja al llegar a 900. Java tiene una sola función compilada, que recibe direcciones, y le da igual cuántas cajas haya alrededor.',
  verdad:
    'Cada lenguaje decide cuántas copias hace, cuándo mira si están bien, cómo guarda los valores y qué recuerda del tipo. De ahí salen programas que ocupan distinto, tardan distinto y, algunas veces, que en un sitio existen y en otro no.',
  dondeSeRompe:
    'Para una lista de objetos corriente, la creencia sirve. Una pila de textos se guarda en Java y en C# de la misma manera, con direcciones, se usa igual y da los mismos resultados. Las diferencias salen con números, con muchos tipos o al preguntar por el tipo.',
  citas: [
    { recurso: '08-paper-2001-kennedy-syme-clr-generics', lugar: '§4.1, pág. 7' },
    { recurso: '08-paper-2020-griesemer-wadler-featherweight-go', lugar: '§1, págs. 2 y 3' },
  ],
});
