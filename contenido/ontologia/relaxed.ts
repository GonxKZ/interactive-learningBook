import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'relaxed',
  nombre: 'relaxed',
  ingles: 'relaxed',
  variantes: ['memory_order_relaxed', 'Relaxed'],
  necesidad:
    'A veces una variable atómica no anuncia nada. Es un contador, y solo importa que salga bien la cuenta.',
  definicion:
    '[[orden-de-memoria|Orden de memoria]] que no pide nada sobre los demás accesos. La operación sigue siendo indivisible y respeta el [[orden-de-modificacion|orden de modificación]] de su variable.',
  frontera:
    'No es una operación menos segura ni una que pueda perderse. Lo que no hace es ordenar otra variable.',
  falsosAmigos: [
    {
      palabra: 'relajado',
      idioma: 'es',
      aclaracion:
        'No quiere decir que vaya con retraso. El valor llega igual de pronto que con cualquier otro orden.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'release-y-acquire',
      vinculo: 'se-distingue-de',
      explicacion: 'Esos dos sí ordenan lo que hay alrededor.',
    },
  ],
  citas: [
    { recurso: '07-spec-2026-wg21-cpp26-n5050', lugar: '§32.5.4, párr. 1 y nota 1' },
    { recurso: '10-2023-bos-memory-ordering', lugar: '«Relaxed Ordering»' },
  ],
});
