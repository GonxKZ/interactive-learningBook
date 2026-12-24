import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'filtro-de-cuco',
  nombre: 'filtro de cuco',
  ingles: 'cuckoo filter',
  variantes: ['filtros de cuco', 'filtro cuco', 'filtros cuco'],
  necesidad: 'De un filtro de Bloom no se puede borrar, y muchos conjuntos cambian.',
  definicion:
    'Tabla [[hashing-cuco|cuco]] que en lugar de cada clave guarda una huella de unos pocos bits. Una clave puede estar en dos cubos, y el segundo se calcula con el primero y la huella, para poder mover huellas sin saber de qué clave son.',
  frontera:
    'Se borra quitando una huella, y solo es seguro si esa clave se metió. Cuando la tabla pasa de un 95 % puede no encontrar sitio para otra.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'hashing-cuco',
      vinculo: 'se-implementa-con',
      explicacion:
        'Las expulsiones son las mismas. Lo que cambia es cómo se sabe el otro sitio de la expulsada.',
    },
    {
      termino: 'filtro-de-bloom',
      vinculo: 'alternativa-a',
      explicacion: 'Admite borrar, mira dos sitios y ocupa menos cuando se le pide fallar poco.',
    },
  ],
  citas: [{ recurso: 'fan-2014-cuckoo-filter', lugar: '§3, pp. 4-5' }],
});
