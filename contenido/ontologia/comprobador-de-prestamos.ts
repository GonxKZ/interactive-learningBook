import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'comprobador-de-prestamos',
  nombre: 'comprobador de préstamos',
  ingles: 'borrow checker',
  variantes: ['borrow checker', 'verificador de préstamos'],
  necesidad:
    'Las reglas de los préstamos hablan de todo lo que puede pasar al ejecutar un programa. Seguirlas de memoria sale bien en un archivo corto, y en uno largo se escapa alguna.',
  definicion:
    'Parte del compilador de Rust que rechaza un programa si se usa una variable sin valor, si se mueve o se cambia algo que está prestado, o si un [[prestamo]] puede durar más que lo prestado. Trabaja función a función, sobre el [[mir]].',
  frontera:
    'Trabaja al compilar y no deja nada en el ejecutable. Puede rechazar un programa correcto que no sabe comprobar, y no mira dentro de lo que se marca con `unsafe` si las promesas son ciertas.',
  falsosAmigos: [
    {
      palabra: 'borrow checker',
      idioma: 'en',
      aclaracion:
        'El nombre se queda corto. También es quien da el error de usar un valor que ya se ha movido, donde no hay ningún préstamo.',
    },
  ],
  lenguajes: {
    c: {
      noExiste:
        'El compilador avisa de algún caso evidente, como devolver la dirección de una variable local.',
    },
    cpp: {
      noExiste: 'Clang avisa de algunos casos, y el análisis de GCC, de otros. Ninguno rechaza el programa.',
    },
    java: { noExiste: 'No hace falta para la memoria, porque hay recolector.' },
    python: { noExiste: 'No hace falta para la memoria, porque se cuentan las referencias.' },
    rust: { como: 'Se ejecuta siempre al compilar, y no se puede apagar.' },
    cuda: { noExiste: 'Vale lo mismo que en C++.' },
  },
  vecinos: [
    { termino: 'prestamo', vinculo: 'presupone', explicacion: 'Es lo que comprueba.' },
    {
      termino: 'mir',
      vinculo: 'presupone',
      explicacion: 'Es lo que lee, en lugar del programa como lo escribiste.',
    },
  ],
  citas: [{ recurso: '10-2026-rustc-dev-guide-print', lugar: '«MIR borrow check»' }],
});
