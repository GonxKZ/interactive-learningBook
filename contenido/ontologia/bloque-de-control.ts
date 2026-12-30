import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'bloque-de-control',
  nombre: 'bloque de control',
  ingles: 'control block',
  variantes: ['bloques de control', 'control block'],
  necesidad:
    'Varios `std::shared_ptr` señalan al mismo objeto y tienen que ponerse de acuerdo en cuántos son. La cuenta no puede estar dentro de ninguno de ellos.',
  definicion:
    'Trozo de memoria que comparten todos los `std::shared_ptr` y `std::weak_ptr` de un objeto. Guarda cuántos dueños hay, cuántos observadores y cómo se destruye el objeto.',
  frontera:
    'La norma no lo nombra ni dice cómo es. Es la manera en que lo hacen las bibliotecas. Hay uno por objeto y no uno por puntero, y si alguien crea dos para el mismo objeto, se libera dos veces.',
  falsosAmigos: [
    {
      palabra: 'bloque de control de proceso',
      idioma: 'es',
      aclaracion: 'El que tiene el sistema operativo para cada proceso. Comparte el nombre.',
    },
  ],
  lenguajes: null,
  vecinos: [
    { termino: 'propiedad-compartida', vinculo: 'parte-de', explicacion: 'Es donde se lleva la cuenta.' },
    {
      termino: 'puntero-debil',
      vinculo: 'presupone',
      explicacion: 'Sigue existiendo mientras quede alguno, para poder contestarle.',
    },
  ],
  citas: [
    { recurso: '07-paper-2003-dimov-n1450-shared-weak-ptr', lugar: '«E. Size and Performance»' },
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§20.3.2.2.7, párr. 7.1' },
  ],
});
