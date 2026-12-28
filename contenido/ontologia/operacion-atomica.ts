import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'operacion-atomica',
  nombre: 'operación atómica',
  ingles: 'atomic operation',
  variantes: ['operaciones atómicas', 'atómica', 'atómicas', 'atómico', 'atómicos'],
  necesidad:
    'Un hilo cambia un número mientras otro lo lee o también lo cambia. Con una variable corriente eso es una carrera de datos, y no se puede decir nada de lo que salga.',
  definicion:
    'Lectura, escritura o cambio de una variable que los demás [[hilo|hilos]] ven hecho entero o sin hacer. Nadie se encuentra la mitad.',
  frontera:
    'Que cada operación sea indivisible no hace indivisible a dos seguidas. Leer con `load` y guardar con `store` deja un hueco en medio.',
  falsosAmigos: [
    {
      palabra: 'atómico',
      idioma: 'es',
      aclaracion: 'Viene de «que no se puede cortar». No tiene que ver con lo pequeño ni con lo rápido.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'lectura-modificacion-escritura',
      vinculo: 'se-distingue-de',
      explicacion: 'Es la clase de operación atómica que lee y escribe de una vez.',
    },
    { termino: 'orden-de-memoria', vinculo: 'presupone', explicacion: 'Cada una lleva el suyo.' },
  ],
  citas: [
    { recurso: '07-spec-2026-wg21-cpp26-n5050', lugar: '§6.10.2.2, párr. 3' },
    { recurso: '10-2023-bos-atomics', lugar: 'principio' },
  ],
});
