import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'herencia-multiple',
  nombre: 'herencia múltiple',
  ingles: 'multiple inheritance',
  variantes: ['multiple inheritance', 'base múltiple', 'bases múltiples'],
  necesidad:
    'Una celda de una hoja de cálculo es un nodo para quien calcula y un observador para quien la avisa. Son dos listas de operaciones que no tienen nada que ver.',
  definicion:
    'Que una clase tenga más de una base directa. Cada objeto suyo lleva dentro un subobjeto de cada una.',
  frontera:
    'Se complica cuando las dos bases tienen otra en común por encima. Con bases sin datos no suele haber problema.',
  falsosAmigos: [
    {
      palabra: 'herencia de varios niveles',
      idioma: 'es',
      aclaracion: 'Una clase que deriva de otra que deriva de otra. Cada una tiene una sola base directa.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Una `struct` con varias dentro, y las direcciones a mano.',
      codigo: 'struct celda { struct nodo n; struct observador o; };',
    },
    cpp: { como: 'Con varias bases separadas por comas.', codigo: 'struct Celda : Nodo, Observador {};' },
    java: {
      como: 'De clases, solo una. De interfaces, las que hagan falta.',
      codigo: 'class Celda extends Nodo implements Observador {}',
    },
    python: {
      como: 'Con varias entre paréntesis. El orden decide a quién se pregunta primero.',
      codigo: 'class Celda(Nodo, Observador): ...',
    },
    rust: {
      como: 'No hay herencia de datos. Un tipo puede cumplir muchos rasgos.',
      codigo: 'impl Observador for Celda {}',
    },
    cuda: { como: 'Como en C++.' },
  },
  vecinos: [
    { termino: 'clase-base', vinculo: 'presupone', explicacion: 'Hay más de una.' },
    {
      termino: 'ajuste-de-this',
      vinculo: 'presupone',
      explicacion: 'Es lo que obliga a hacer, porque solo una base puede estar al principio.',
    },
    {
      termino: 'herencia-virtual',
      vinculo: 'se-distingue-de',
      explicacion: 'Es una manera de compartir una base repetida.',
    },
  ],
  citas: [{ recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§11.7.2, párr. 1' }],
});
