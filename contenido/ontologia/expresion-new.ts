import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'expresion-new',
  nombre: 'expresión new',
  ingles: 'new-expression',
  variantes: ['expresión `new`', 'expresiones new', 'expresiones `new`', 'new-expressions', 'new expression'],
  necesidad:
    'La palabra `new` nombra dos cosas. Una se escribe en el programa y crea un objeto. La otra es la función a la que esa llama para conseguir los bytes, y que se puede cambiar. Con una sola palabra no hay manera de decir cuál falla.',
  definicion:
    'Expresión de C++ que pide memoria a una [[funcion-de-asignacion-de-memoria|función de asignación]], construye en ella un [[objeto]] y da un puntero a él. Si el [[constructor]] lanza una excepción, libera la memoria antes de dejarla seguir.',
  frontera:
    'El compilador puede ahorrarse la petición de memoria si nadie nota la diferencia. Con dirección entre paréntesis construye en ella y no pide nada. Y con `std::nothrow`, cuando no hay memoria, da un puntero nulo y no construye.',
  falsosAmigos: [
    {
      palabra: 'operator new',
      idioma: 'en',
      aclaracion: 'Es la función que da los bytes. No construye nada, y se puede llamar sola.',
    },
    {
      palabra: 'new',
      idioma: 'en',
      aclaracion:
        'En Java crea siempre un objeto en el montón y da una referencia. No hay otra forma de crear uno ni nada que liberar después.',
    },
  ],
  lenguajes: {
    c: { noExiste: 'Se hace en dos pasos, `malloc` y una función que rellena.' },
    cpp: {
      como: '`new T(…)`, `new T{…}` o `new T[n]`.',
      codigo: 'Particula* p = new Particula(1, 2);\ndelete p;',
    },
    java: {
      como: 'También se escribe `new`. La memoria sale del montón, sin otra opción en el lenguaje, y la recupera el recolector.',
    },
    python: { como: 'Se llama a la clase como si fuera una función, `Particula(1, 2)`.' },
    rust: {
      como: 'No hay palabra propia. `Box::new(valor)` pide sitio en el montón y mueve allí un valor ya hecho.',
    },
    cuda: {
      como: 'En el código de la CPU es la de C++. Dentro de un kernel también se puede usar, y la memoria sale de un montón que está en la GPU.',
    },
  },
  vecinos: [
    {
      termino: 'funcion-de-asignacion-de-memoria',
      vinculo: 'se-implementa-con',
      explicacion: 'La expresión la llama en su primer paso.',
    },
    {
      termino: 'new-de-colocacion',
      vinculo: 'se-distingue-de',
      explicacion: 'Es la misma expresión con una dirección entre paréntesis, y entonces no pide memoria.',
    },
    {
      termino: 'constructor',
      vinculo: 'presupone',
      explicacion: 'Lo llama cuando ya hay sitio.',
    },
  ],
  citas: [{ recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§7.6.2.8, párr. 11 a 26' }],
});
