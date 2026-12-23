import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'prestamo-en-dos-fases',
  nombre: 'préstamo en dos fases',
  ingles: 'two-phase borrow',
  variantes: ['préstamos en dos fases', 'two-phase borrows'],
  necesidad:
    'En `notas.push(notas.len())`, el permiso para cambiar el vector se pide antes de calcular el argumento, que necesita mirarlo. Con las reglas al pie de la letra, una línea tan corriente no compilaría.',
  definicion:
    '[[prestamo|Préstamo]] `&mut` que primero solo se reserva y se activa cuando la referencia se usa. Entre una cosa y otra se porta como un préstamo `&`, así que se puede mirar el valor y no se puede cambiar.',
  frontera:
    'Solo lo son algunos de los que pone el compilador, sobre todo al llamar a un método con el punto. Un `&mut` escrito por ti está activo desde que se crea.',
  falsosAmigos: [
    {
      palabra: 'reserva',
      idioma: 'es',
      aclaracion:
        'Es como la de una mesa. El sitio está apalabrado, y hasta que llega quien lo pidió se puede pasar por delante.',
    },
  ],
  lenguajes: {
    c: { noExiste: 'No hay préstamos.' },
    cpp: { noExiste: 'No hay préstamos.' },
    java: { noExiste: 'No hay préstamos.' },
    python: { noExiste: 'No hay préstamos.' },
    rust: { como: 'No tiene escritura propia. Se nota en que compila.', codigo: 'notas.push(notas.len());' },
    cuda: { noExiste: 'No hay préstamos.' },
  },
  vecinos: [{ termino: 'prestamo', vinculo: 'es-un', explicacion: 'Es un `&mut` que empieza más tarde.' }],
  citas: [
    { recurso: '10-2017-rfc-2025-nested-method-calls', lugar: '«Summary»' },
    { recurso: '10-2026-rustc-dev-guide-print', lugar: '«Two-phase borrows»' },
  ],
});
