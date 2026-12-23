import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'nombre-calificado',
  nombre: 'nombre calificado',
  ingles: 'qualified name',
  variantes: ['nombres calificados', 'nombre completo'],
  necesidad:
    'En `abrir("a.txt")` hay que buscar qué `abrir` se ve desde esa línea. A veces se ven dos, o se ve el que no se quería.',
  definicion:
    'Un nombre que lleva delante el sitio en el que hay que buscarlo, separado por `::`, como `archivos::abrir`.',
  frontera:
    'Solo dice dónde se busca. Si en ese sitio hay varias funciones con el mismo nombre, después se elige entre ellas por los argumentos.',
  falsosAmigos: [
    {
      palabra: 'qualified',
      idioma: 'en',
      aclaracion:
        'En `const`-*qualified* se habla de `const` y `volatile`, que son calificadores del tipo. No tienen que ver con `::`.',
    },
  ],
  lenguajes: {
    c: { noExiste: 'No hay `::`. El punto y la flecha eligen miembros de un objeto, y nada más.' },
    cpp: {
      como: 'Delante de `::` va un espacio de nombres, una clase o una enumeración. Sin nada delante, `::abrir` es el global.',
      codigo: 'std::vector<int>::iterator',
    },
    java: { como: 'Con puntos. `java.util.List` sirve sin ningún `import`.', codigo: 'java.util.List' },
    python: {
      como: 'Con puntos, y lo de delante es un objeto que existe al ejecutar.',
      codigo: 'os.path.join',
    },
    rust: { como: 'Con `::`, y se llaman rutas.', codigo: 'std::collections::HashMap' },
    cuda: { como: 'Como en C++.' },
  },
  vecinos: [
    {
      termino: 'espacio-de-nombres',
      vinculo: 'presupone',
      explicacion: 'Es lo que casi siempre va delante.',
    },
  ],
  citas: [{ recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§6.5.5.1, párrs. 1 a 3' }],
});
