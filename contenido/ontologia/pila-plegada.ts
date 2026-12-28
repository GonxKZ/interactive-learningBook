import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'pila-plegada',
  nombre: 'pila plegada',
  ingles: 'folded stack',
  variantes: ['pilas plegadas'],
  necesidad:
    'Un perfil son miles de pilas y casi todas están repetidas. Escritas una debajo de otra no se pueden leer.',
  definicion:
    'Una pila de llamadas escrita en una sola línea, con las funciones separadas por punto y coma desde la primera hasta la que estaba en marcha, y detrás el número de muestras en que ha salido.',
  frontera:
    'Al juntar las iguales se pierde cuándo se tomó cada una. Dos programas que hacen lo mismo en distinto orden dan las mismas líneas.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'grafico-de-llamas',
      vinculo: 'parte-de',
      explicacion: 'Cada línea acaba siendo una torre del dibujo.',
    },
  ],
  citas: [{ recurso: 'gregg-2026-cpu-flamegraphs', lugar: '«Instructions», paso 2' }],
});
