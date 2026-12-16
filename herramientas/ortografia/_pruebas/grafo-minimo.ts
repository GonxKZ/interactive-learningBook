/**
 * Un grafo con la misma forma que GRAFO_RELACIONAL_Y_CRONOLOGIA.json y un elemento de cada clase,
 * escrito sin tildes como el original. Las aristas e-1 y e-2 están compuestas con textos de los
 * hitos, igual que las 158 aristas «problem_to_solution» del grafo real; e-3 está escrita a mano.
 */
export function grafoMinimo() {
  return {
    schema_version: '1.0',
    title: 'Hipergrafo de prueba',
    folders: [
      {
        id: '01_fundamentos',
        title: 'Fundamentos de calculo',
        pillar: 'arch-hw',
        description: 'Computabilidad y logica booleana.',
      },
    ],
    milestones: [
      {
        id: 'ms-1960-a',
        year: 1960,
        era: 'Fundamentos (1936-1969)',
        evolutionary_arc: 'Memoria y recoleccion',
        title: 'Lisp y recoleccion de basura',
        category: 'paper',
        previous_problem: 'La gestion manual de listas era fragil.',
        mechanism_or_pattern: 'Recoleccion automatica mark-sweep.',
        what_it_solved: 'Inauguro la gestion automatica de memoria.',
        new_limit_or_cost: 'Pausas largas de recoleccion.',
      },
      {
        id: 'ms-1975-b',
        year: 1975,
        era: 'Sistemas (1970-1989)',
        evolutionary_arc: 'Memoria y recoleccion',
        title: 'GC incremental',
        category: 'paper',
        previous_problem: 'Las pausas detenian el programa.',
        mechanism_or_pattern: 'Barreras de escritura y marcado incremental.',
        what_it_solved: 'Acoto las pausas.',
        new_limit_or_cost: 'Coste por cada escritura.',
      },
    ],
    edges: [
      {
        id: 'e-1',
        source: 'ms-1960-a',
        source_type: 'milestone',
        target: 'ms-1975-b',
        target_type: 'milestone',
        type: 'problem_to_solution',
        rationale:
          '[Memoria y recoleccion] Pausas largas de recoleccion. -> Barreras de escritura y marcado incremental.',
      },
      {
        id: 'e-2',
        source: 'ms-1975-b',
        source_type: 'milestone',
        target: 'ms-1960-a',
        target_type: 'milestone',
        type: 'problem_to_solution',
        rationale: '[Memoria y recoleccion] Coste por cada escritura. -> Recoleccion automatica mark-sweep.',
      },
      {
        id: 'e-3',
        source: 'ms-1960-a',
        source_type: 'milestone',
        target: 'ms-1975-b',
        target_type: 'milestone',
        type: 'historical_influence',
        rationale: 'La recoleccion de Lisp inspira el marcado incremental',
      },
    ],
    hyperedges: [
      {
        id: 'he-memoria',
        title: 'Memoria y propiedad',
        theme: 'Desde paginas MMU hasta recolectores',
        members: ['ms-1960-a', 'ms-1975-b'],
      },
    ],
    reading_tracks: [
      {
        id: 'track-01',
        title: 'Ruta 1: de la logica al recolector',
        level: 'intro -> avanzado',
        direction: 'bottom_up',
        description: 'Recorrido desde la logica booleana hasta la recoleccion de basura.',
        milestone_ids: ['ms-1960-a', 'ms-1975-b'],
      },
    ],
  };
}
