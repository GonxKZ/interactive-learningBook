import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'elision-de-copia',
  nombre: 'elisión de copia',
  ingles: 'copy elision',
  variantes: ['elisión', 'elisión garantizada', 'copy elision', 'guaranteed copy elision'],
  necesidad:
    'En `T a = crear();` parece que hay tres objetos, el de la función, el que se devuelve y `a`, con dos copias entre medias. Solo se quería uno.',
  definicion:
    'Hacer un objeto directamente en el sitio donde va a acabar, sin pasar por otros. Con un [[prvalue]] es obligatoria desde C++17. Con una variable que se devuelve es un permiso que el compilador usa casi siempre.',
  frontera:
    'Puede cambiar lo que escribe un programa, porque desaparecen constructores que hacían algo. La obligatoria ni siquiera es una optimización, ya que no hay ninguna copia que quitar.',
  falsosAmigos: [
    {
      palabra: 'optimización',
      idioma: 'es',
      aclaracion: 'Casi ninguna puede cambiar lo que se ve desde fuera. Esta sí, y ocurre también con `-O0`.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'materializacion-de-temporales',
      vinculo: 'presupone',
      explicacion: 'El temporal no aparece hasta que hace falta, y aquí no hace falta.',
    },
    {
      termino: 'constructor-de-movimiento',
      vinculo: 'alternativa-a',
      explicacion: 'Donde hay elisión no hace falta llamarlo.',
    },
  ],
  citas: [
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§9.4.1, párr. 16.6.1, y §11.9.6, párr. 1' },
    { recurso: '07-paper-2016-smith-p0135r1-copy-elision', lugar: 'todo el documento' },
  ],
});
