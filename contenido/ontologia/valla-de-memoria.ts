import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'valla-de-memoria',
  nombre: 'valla de memoria',
  ingles: 'fence',
  variantes: ['vallas', 'valla', 'fence', 'fences', 'atomic_thread_fence'],
  necesidad:
    'Se van a mirar diez avisos y casi nunca hay ninguno. No se quiere pagar en cada mirada, sino una vez y solo si hace falta.',
  definicion:
    'Orden de memoria que no va en ninguna operación, sino suelto entre dos. En C++ es `std::atomic_thread_fence`, y vale para todas las atómicas que haya a su lado en el mismo [[hilo|hilo]].',
  frontera:
    'Sola no sincroniza con nadie. Hace falta que la lectura que recoge encuentre lo que dejó la escritura que avisa. La pareja puede ser otra valla, o una operación con `release` o `acquire`.',
  falsosAmigos: [
    {
      palabra: 'barrera',
      idioma: 'es',
      aclaracion:
        'Una [[barrera-de-memoria|barrera de memoria]] es una instrucción del procesador. La valla es del lenguaje, y en un x86 casi ninguna deja instrucción.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'barrera-de-memoria',
      vinculo: 'se-implementa-con',
      explicacion: 'En la que se convierte cuando el procesador la necesita.',
    },
    {
      termino: 'release-y-acquire',
      vinculo: 'alternativa-a',
      explicacion: 'Hace lo mismo sin atarse a una variable.',
    },
  ],
  citas: [
    { recurso: '07-spec-2026-wg21-cpp26-n5050', lugar: '§32.5.11, párr. 1 a 4' },
    { recurso: '10-2023-bos-memory-ordering', lugar: '«Fences»' },
  ],
});
