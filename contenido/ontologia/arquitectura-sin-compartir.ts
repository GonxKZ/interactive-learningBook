import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'arquitectura-sin-compartir',
  nombre: 'arquitectura sin nada compartido',
  ingles: 'shared-nothing architecture',
  variantes: ['shared-nothing', 'sin nada compartido'],
  necesidad: 'Si las máquinas comparten un disco o un coordinador, cuando eso se para se paran todas.',
  definicion:
    'Manera de montar un servicio en la que cada máquina puede trabajar sin las demás. Se pone una más sin contárselo a nadie, y si se cae una siguen las otras.',
  frontera:
    'Los datos tienen que estar en algún sitio. Quitarlos de las máquinas que contestan los lleva a otra capa, y allí vuelve el problema.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [],
  citas: [{ recurso: '16_lib_2012_aosa_v2_distsys', lugar: '«Redundancy»' }],
});
