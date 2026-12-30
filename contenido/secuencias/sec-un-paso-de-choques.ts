import type { Secuencia } from '#dominio/explicaciones/secuencia.ts';

const secuencia: Secuencia = {
  id: 'sec-un-paso-de-choques',
  titulo: 'Los choques de un paso, de quien se mueve a quien empuja',
  unidadDeTiempo: 'fase',
  participantes: [
    { id: 'cuerpos', nombre: 'Los cuerpos', queEs: 'Acaban de moverse. Cada uno sabe su caja nueva.' },
    {
      id: 'arbol',
      nombre: 'El árbol',
      queEs: 'Guarda una caja por cuerpo, un poco más grande de la cuenta.',
    },
    {
      id: 'estrecha',
      nombre: 'La fase estrecha',
      queEs: 'Conoce las formas de verdad. Solo trabaja con dos a la vez.',
    },
    {
      id: 'solucionador',
      nombre: 'El solucionador',
      queEs: 'Reparte los golpes. Guarda los del paso anterior con el nombre de cada punto.',
    },
  ],
  intercambios: [
    {
      id: 'cajas',
      de: 'cuerpos',
      a: 'arbol',
      sale: 0,
      llega: 1,
      texto: 'Mi caja se ha salido',
      explicacion:
        'Solo hablan los que se han movido más que el margen. Se sacan del árbol y se vuelven a meter donde menos área añadan.',
    },
    {
      id: 'parejas',
      de: 'arbol',
      a: 'estrecha',
      sale: 1,
      llega: 2,
      texto: 'Parejas que podrían tocarse',
      explicacion:
        'Cada cuerpo que se mueve pregunta con su caja. Sobran bastantes, porque las cajas del árbol llevan margen.',
    },
    {
      id: 'contactos',
      de: 'estrecha',
      a: 'solucionador',
      sale: 2,
      llega: 3,
      texto: 'Puntos, normal y nombres',
      explicacion:
        'Las parejas que no se tocan se quedan aquí. De las demás sale una variedad con uno o dos puntos en el plano.',
    },
    {
      id: 'golpes',
      de: 'solucionador',
      a: 'cuerpos',
      sale: 4,
      llega: 5,
      texto: 'Velocidades nuevas',
      explicacion:
        'Busca cada punto por su nombre entre los de antes, empieza con el golpe que tenía y da unas vueltas. Los cuerpos se mueven con lo que quede.',
    },
  ],
  actividades: [
    {
      id: 'reconocer',
      de: 'solucionador',
      desde: 3,
      hasta: 4,
      texto: 'Reconocer los puntos',
      explicacion:
        'El que tiene el mismo nombre que uno del paso anterior hereda su golpe. Los nuevos empiezan en cero.',
      espera: false,
    },
  ],
  citas: [
    { recurso: '15_pap_2019_catto_dynamic_bounding_volume_hierarchies_gdc', lugar: 'pp. 3 y 97' },
    { recurso: '15_pap_2007_catto_contact_manifolds_gdc', lugar: 'pp. 2, 7, 17 y 18' },
  ],
};

export default secuencia;
