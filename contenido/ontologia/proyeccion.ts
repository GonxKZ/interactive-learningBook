import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'proyeccion',
  nombre: 'proyección',
  ingles: 'projection',
  variantes: ['proyecciones'],
  necesidad:
    'Para ordenar personas por edad hay que escribir una función que reciba dos, saque la edad de cada una y las compare. Sacar la edad se escribe dos veces, y es fácil equivocarse en una.',
  definicion:
    'Lo que un algoritmo le hace a cada elemento antes de mirarlo. Con ella, comparar por edad es comparar números corrientes.',
  frontera:
    'No cambia los elementos. Al ordenar personas por edad, lo que se mueve son las personas enteras.',
  falsosAmigos: [
    {
      palabra: 'proyección',
      idioma: 'es',
      aclaracion: 'En geometría y en gráficos es llevar un punto del espacio a un plano.',
    },
  ],
  lenguajes: {
    c: { noExiste: 'Va dentro de la función que se le pasa a `qsort`.' },
    cpp: {
      como: 'El último argumento de los algoritmos de `std::ranges`.',
      codigo: 'std::ranges::sort(gente, {}, &Persona::edad);',
    },
    java: { como: '`Comparator.comparing`.', codigo: 'gente.sort(Comparator.comparing(Persona::edad));' },
    python: { como: 'El argumento `key`.', codigo: 'sorted(gente, key=lambda p: p.edad)' },
    rust: { como: '`sort_by_key`.', codigo: 'gente.sort_by_key(|p| p.edad);' },
    cuda: { noExiste: 'Se escribe en el kernel.' },
  },
  vecinos: [
    { termino: 'algoritmo-generico', vinculo: 'presupone', explicacion: 'Es uno de sus argumentos.' },
  ],
  citas: [{ recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§3.44; §27.2' }],
});
