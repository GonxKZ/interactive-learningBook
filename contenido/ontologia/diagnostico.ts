import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'diagnostico',
  nombre: 'diagnóstico',
  ingles: 'diagnostic',
  variantes: ['diagnósticos', 'diagnostic'],
  necesidad:
    'El compilador sabe dónde ha tropezado y qué esperaba encontrar. Para aprovecharlo hay que distinguir en su mensaje el lugar, la gravedad y la explicación.',
  definicion:
    'Mensaje con el que un compilador dice que algo del texto está mal o parece sospechoso. Suele llevar el archivo, la línea, la columna, la gravedad y, si es un aviso, la opción que lo activa.',
  frontera:
    'Señala dónde se ha dado cuenta el compilador, que puede ser más abajo de donde está el fallo. Y que no haya ninguno no quiere decir que el programa esté bien.',
  falsosAmigos: [
    {
      palabra: 'error',
      idioma: 'es',
      aclaracion:
        'Es solo la clase de diagnóstico que impide crear el ejecutable. Un aviso también lo es, y deja seguir.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'compilador',
      vinculo: 'presupone',
      explicacion: 'Lo escribe el compilador mientras lee el código fuente.',
    },
    {
      termino: 'codigo-fuente',
      vinculo: 'presupone',
      explicacion: 'Se refiere a un lugar del código fuente, con su línea y su columna.',
    },
  ],
  citas: [
    {
      recurso: '04-especificacion-2024-wg14-c23-n3220',
      lugar: '§5.1.1.3',
    },
    {
      recurso: '06-2026-gcc-using-gnu-compiler-collection',
      lugar: '§3.8 y §3.9',
    },
  ],
});
