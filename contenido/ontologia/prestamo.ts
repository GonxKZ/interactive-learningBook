import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'prestamo',
  nombre: 'préstamo',
  ingles: 'borrow',
  variantes: ['préstamos', 'borrow', 'borrowing', 'loan'],
  necesidad:
    'Si para mirar un valor hubiera que quedárselo, cada función tendría que devolver lo que recibe. Y si se pudiera guardar su dirección sin más, nadie sabría hasta cuándo se puede usar.',
  definicion:
    'Lo que se crea al escribir `&v` o `&mut v` en Rust. Da una referencia con la que se usa el valor sin ser su [[propietario]], y dura mientras esa referencia se pueda usar. Con `&` se puede mirar y con `&mut`, también cambiar.',
  frontera:
    'La referencia es el valor de ocho bytes que se guarda y se pasa. El préstamo es el permiso, y no ocupa nada. Solo existe mientras se compila.',
  falsosAmigos: [
    {
      palabra: 'devolver',
      idioma: 'es',
      aclaracion:
        'Un libro prestado hay que devolverlo. Aquí no hay que hacer nada, y el préstamo acaba cuando la referencia se usa por última vez.',
    },
  ],
  lenguajes: {
    c: { noExiste: 'Se pasa un puntero. Cuánto tiempo vale lo dice, con suerte, la documentación.' },
    cpp: {
      como: 'Las referencias y las vistas, como `std::string_view`, se usan para lo mismo. El compilador no comprueba cuánto duran.',
    },
    java: { noExiste: 'Una referencia mantiene vivo el objeto, y no puede quedarse colgando.' },
    python: { noExiste: 'Todos los nombres llevan al objeto por igual, y ninguno está de prestado.' },
    rust: {
      como: 'Se escribe con `&` y con `&mut`, y lo vigila el compilador.',
      codigo: 'let largo = contar(&nota);\nanadir(&mut notas);',
    },
    cuda: { noExiste: 'Se pasan punteros, como en C.' },
  },
  vecinos: [
    {
      termino: 'propietario',
      vinculo: 'presupone',
      explicacion: 'Se presta lo que es de alguien, y sigue siendo suyo.',
    },
    {
      termino: 'comprobador-de-prestamos',
      vinculo: 'presupone',
      explicacion: 'Es quien mira que los préstamos no choquen.',
    },
  ],
  citas: [
    { recurso: '10-2026-the-rust-programming-language-print', lugar: '§4.2, «References and Borrowing»' },
    { recurso: '10-2017-rfc-2094-nll', lugar: '«What is a lifetime?»' },
  ],
});
