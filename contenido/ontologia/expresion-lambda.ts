import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'expresion-lambda',
  nombre: 'expresión lambda',
  ingles: 'lambda expression',
  variantes: ['expresiones lambda', 'lambda', 'lambdas', 'función lambda'],
  necesidad:
    'Para ordenar por un criterio que solo se usa en esa línea había que escribir una clase con nombre en otra parte del archivo.',
  definicion:
    'Una expresión que crea un [[objeto-funcion|objeto función]] en el sitio donde se escribe, con su código y con las variables de alrededor que se quiera llevar.',
  frontera:
    'No es una función. Es un objeto, se copia y ocupa memoria, y el código está en el `operator()` de su clase.',
  falsosAmigos: [
    {
      palabra: 'lambda',
      idioma: 'es',
      aclaracion: 'La letra viene del cálculo de Church, donde λ marca el parámetro de una función.',
    },
  ],
  lenguajes: {
    c: { noExiste: 'Se escribe una función con nombre y se pasa su dirección.' },
    cpp: { como: 'Entre corchetes, lo que se captura.', codigo: '[limite](double x) { return x > limite; }' },
    java: { como: 'Solo captura variables que no cambian.', codigo: 'x -> x > limite' },
    python: {
      como: 'Una sola expresión. Usa las variables de fuera y no las copia.',
      codigo: 'lambda x: x > limite',
    },
    rust: { como: 'Captura como haga falta, por referencia o moviendo.', codigo: '|x| x > limite' },
    cuda: { como: 'Como en C++. Para llamarla desde la GPU se marca con `__device__`.' },
  },
  vecinos: [
    { termino: 'objeto-funcion', vinculo: 'es-un', explicacion: 'Es uno cuya clase escribe el compilador.' },
    {
      termino: 'clausura',
      vinculo: 'se-implementa-con',
      explicacion: 'Es la manera que tiene C++ de escribir una clausura.',
    },
  ],
  citas: [{ recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§7.5.5.1, párrs. 1 y 2' }],
});
