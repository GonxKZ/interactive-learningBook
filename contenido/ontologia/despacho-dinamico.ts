import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'despacho-dinamico',
  nombre: 'despacho dinámico',
  ingles: 'dynamic dispatch',
  variantes: ['enlace tardío', 'ligadura dinámica', 'dynamic dispatch', 'late binding'],
  necesidad:
    'En la línea `nodo.valor()` puede haber hoy un número y mañana una suma. Al compilar no se sabe.',
  definicion:
    'Elegir qué función se ejecuta mientras el programa corre, según el objeto que haya en ese momento.',
  frontera:
    'No es lo mismo que no comprobar nada. En C++ el compilador ya ha comprobado que la función existe y que los argumentos valen. Solo queda por saber cuál de las versiones.',
  falsosAmigos: [
    {
      palabra: 'enlazado dinámico',
      idioma: 'es',
      aclaracion: 'Unir el programa con las bibliotecas al arrancar. Es cosa del enlazador.',
    },
    {
      palabra: 'tipos dinámicos',
      idioma: 'es',
      aclaracion: 'Los de Python, donde ni siquiera se sabe si la función existe.',
    },
  ],
  lenguajes: {
    c: { como: 'Una llamada por un puntero a función.', codigo: 'n->tabla->valor(n)' },
    cpp: { como: 'Llamar a una función virtual por un puntero o una referencia.', codigo: 'nodo.valor()' },
    java: { como: 'Es lo normal en los métodos.', codigo: 'nodo.valor()' },
    python: { como: 'Es lo único que hay.', codigo: 'nodo.valor()' },
    rust: { como: 'Se pide con `dyn`.', codigo: 'fn f(n: &dyn Nodo)' },
    cuda: { como: 'Funciona, y es caro si los hilos de un grupo saltan a sitios distintos.' },
  },
  vecinos: [
    {
      termino: 'despacho-estatico',
      vinculo: 'se-distingue-de',
      explicacion: 'El que se decide al compilar.',
    },
    { termino: 'vtable', vinculo: 'se-implementa-con', explicacion: 'Es lo que usan GCC y Clang.' },
    {
      termino: 'puntero-a-funcion',
      vinculo: 'presupone',
      explicacion: 'En algún sitio tiene que estar la dirección.',
    },
  ],
  citas: [{ recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§11.7.3, párr. 10' }],
});
