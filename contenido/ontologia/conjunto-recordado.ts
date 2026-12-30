import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'conjunto-recordado',
  nombre: 'conjunto recordado',
  ingles: 'remembered set',
  variantes: ['conjuntos recordados', 'remembered set', 'remembered sets'],
  necesidad:
    'Para recoger solo una parte del montón hay que saber qué referencias entran en ella desde fuera, y recorrer lo de fuera para averiguarlo es lo que se quería evitar.',
  definicion:
    'La lista de sitios que quizá guardan una referencia hacia la parte que se va a recoger. El recolector los trata como raíces.',
  frontera:
    'Puede sobrar gente en la lista y no puede faltar nadie. En los recolectores que ordenan por edad apunta solo de lo viejo a lo nuevo. En los que trabajan por regiones, de cualquier región a la que se recoge.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'barrera-de-escritura',
      vinculo: 'presupone',
      explicacion: 'Es quien lo mantiene al día.',
    },
    {
      termino: 'conjunto-raiz',
      vinculo: 'se-distingue-de',
      explicacion:
        'Las raíces están fuera del montón. Lo recordado está dentro, y hace el mismo papel cuando solo se recoge una parte.',
    },
  ],
  citas: [
    { recurso: '09-1984-ungar-generation-scavenging', lugar: '§8.1, PDF p. 5' },
    { recurso: '09-2026-hotspot-gc-tuning-guide-se25', lugar: 'cap. 7, PDF p. 34' },
  ],
});
