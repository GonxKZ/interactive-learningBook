import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'union-find',
  nombre: 'union-find',
  ingles: 'union–find',
  variantes: ['conjuntos disjuntos', 'disjoint-set', 'disjoint sets', 'DSU', 'unión y búsqueda'],
  necesidad:
    'Se van uniendo cosas de dos en dos y en cada momento hay que saber si otras dos ya están en el mismo grupo. Recorrer el grupo cada vez es muy lento.',
  definicion:
    'Estructura que guarda grupos sin elementos en común. Cada elemento apunta a otro del suyo, y el que se apunta a sí mismo da nombre al grupo.',
  frontera: 'Sabe juntar dos grupos y decir en cuál está uno. No sabe separarlos.',
  falsosAmigos: [
    {
      palabra: 'unión',
      idioma: 'es',
      aclaracion: 'En C, varios datos en el mismo sitio de la memoria.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'analisis-amortizado',
      vinculo: 'presupone',
      explicacion: 'Una búsqueda puede ser larga, y muchas juntas salen casi gratis.',
    },
    {
      termino: 'array',
      vinculo: 'se-implementa-con',
      explicacion: 'Basta con uno, con el padre de cada elemento.',
    },
  ],
  citas: [
    {
      recurso: 'dpv-2006-ch05',
      lugar: 'pp. 144 a 148',
    },
    {
      recurso: 'cpalg-2026-disjoint_set_union_dsu',
      lugar: '«Time complexity»',
    },
  ],
});
