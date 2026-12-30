import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'funcion-pura',
  nombre: 'función pura',
  ingles: 'pure function',
  variantes: ['funciones puras', 'pure functions'],
  necesidad:
    'Quieres llamar a una función desde cuatro hilos, guardar lo que devolvió para no repetir la cuenta o probarla con un número y olvidarte. Para saber si puedes, hay que saber si hace algo más que devolver un valor.',
  definicion:
    'Función que con los mismos argumentos devuelve siempre lo mismo y no cambia nada que se pueda ver desde fuera de ella.',
  frontera:
    'Por dentro puede cambiar sus propias variables, como hace una función con un bucle y una suma parcial. Y devolver una lista recién creada, aunque parezca inocente, deja de ser puro en cuanto alguien cambia la lista, porque dos llamadas dan dos listas y una sola da una con dos nombres.',
  falsosAmigos: [
    {
      palabra: 'función virtual pura',
      idioma: 'es',
      aclaracion:
        'En C++ es un método sin cuerpo que las clases derivadas tienen que escribir. No tiene nada que ver con los efectos.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Desde C23 se puede prometer que una función lo es, con el atributo `unsequenced` detrás de los paréntesis. El compilador se lo cree y no lo comprueba.',
    },
    cpp: {
      noExiste:
        'La norma de C++23 no tiene ninguna marca para esto. `constexpr` pide que se pueda calcular al compilar, y una función así todavía puede tener efectos cuando se ejecuta.',
    },
    java: { noExiste: 'Ninguna palabra del lenguaje lo dice. Se cuenta en la documentación.' },
    python: { noExiste: 'Ninguna palabra del lenguaje lo dice. Se cuenta en la documentación.' },
    rust: {
      noExiste:
        'No hay una marca. Ayuda que por una referencia sin `mut` no se pueda cambiar lo que hay al otro lado, pero la función puede escribir en la pantalla o leer la hora sin que se vea en su primera línea.',
    },
    cuda: { noExiste: 'No hay una marca. Vale lo mismo que en C++.' },
  },
  vecinos: [
    {
      termino: 'transparencia-referencial',
      vinculo: 'presupone',
      explicacion:
        'Llamar a una función pura con argumentos que tampoco tienen efectos se puede cambiar por el valor que devuelve.',
    },
    {
      termino: 'efecto-secundario',
      vinculo: 'se-distingue-de',
      explicacion: 'Es lo que una función pura no tiene.',
    },
  ],
  citas: [
    { recurso: '09-1989-hughes-why-functional-programming-matters', lugar: 'p. 2' },
    { recurso: '04-especificacion-2024-wg14-c23-n3220', lugar: '§6.7.13.8.3' },
  ],
});
