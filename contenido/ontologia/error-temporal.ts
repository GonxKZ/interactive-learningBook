import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'error-temporal',
  nombre: 'error temporal de memoria',
  ingles: 'temporal memory error',
  variantes: ['error temporal', 'errores temporales', 'temporal error', 'seguridad temporal'],
  necesidad:
    'Una dirección puede estar dentro de un bloque correcto y ser un error, porque el objeto al que llevaba se liberó hace rato. Comprobar los límites no lo encuentra, así que hace falta un nombre para los fallos que dependen de cuándo se usa el puntero.',
  definicion:
    'Uso de un puntero cuando el [[objeto]] al que apuntaba ya ha terminado: leerlo, escribirlo o liberarlo otra vez.',
  frontera:
    'No depende de que la memoria se haya reutilizado. Leer un bloque liberado que todavía conserva sus datos es el mismo error, aunque el resultado parezca bueno.',
  falsosAmigos: [
    {
      palabra: 'temporal',
      idioma: 'es',
      aclaracion:
        'Quiere decir «de tiempo». No es un error pasajero ni tiene que ver con los objetos temporales de C++.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Es comportamiento indefinido usar el valor de un puntero después de que termine su objeto, incluso para compararlo o copiarlo.',
      codigo: 'free(p);\nputs(p); /* p guarda la dirección de algo que ya no existe */',
    },
    cpp: {
      como: 'Lo mismo con `delete`, con los objetos que mueren al salir de su ámbito y con los iteradores que un contenedor deja sin validez al crecer.',
    },
    java: {
      noExiste:
        'Un objeto no se recupera mientras se pueda llegar a él, así que no hay referencias a objetos que ya no existen.',
    },
    python: {
      noExiste:
        'El intérprete conserva cada objeto mientras quede alguna referencia. El error reaparece en las extensiones en C que llevan mal la cuenta.',
    },
    rust: {
      como: 'El compilador rechaza el programa si una referencia puede durar más que el valor al que lleva. Con punteros crudos y `unsafe` se puede cometer, y es comportamiento indefinido.',
    },
    cuda: {
      como: 'Como en C++, con otra forma de llegar: liberar un bloque con `cudaFreeAsync` en una cola mientras un kernel de otra lo sigue usando.',
    },
  },
  vecinos: [
    {
      termino: 'puntero-colgante',
      vinculo: 'presupone',
      explicacion: 'El error se comete al usar un puntero colgante. Tenerlo guardado todavía no lo es.',
    },
    {
      termino: 'vida-util',
      vinculo: 'presupone',
      explicacion: 'Hay que saber cuándo termina la vida de un objeto para decir que se ha usado tarde.',
    },
  ],
  citas: [
    { recurso: '04-paper-2013-szekeres-sok-2013', lugar: 'pág. 2' },
    { recurso: '04-especificacion-2024-wg14-c23-n3220', lugar: '§6.2.4, párr. 2' },
    { recurso: '10-2026-the-rust-reference-print', lugar: '«Behavior considered undefined»' },
  ],
});
