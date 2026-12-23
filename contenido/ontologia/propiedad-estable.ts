import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'propiedad-estable',
  nombre: 'propiedad estable',
  ingles: 'stable property',
  variantes: ['propiedades estables'],
  necesidad:
    'La foto de un sistema en marcha ya es vieja cuando se termina, y hay que saber qué preguntas sigue contestando bien.',
  definicion:
    'Algo que, en cuanto es cierto en un sistema, lo es ya siempre. Haber terminado o estar en un interbloqueo son los ejemplos de costumbre.',
  frontera:
    'Si en la foto se cumple, se cumple ahora. Si no se cumple, puede haber empezado después. Y es estable mientras nadie intervenga, porque un interbloqueo deja de serlo si se cancela a alguien.',
  falsosAmigos: [
    {
      palabra: 'estable',
      idioma: 'es',
      aclaracion: 'No quiere decir que el sistema vaya bien. Un interbloqueo es muy estable.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'instantanea-distribuida',
      vinculo: 'presupone',
      explicacion: 'Con una basta para descubrir que la propiedad ya se cumple.',
    },
  ],
  citas: [{ recurso: '16_pap_1985_chandy_lamport_distributed_snapshots', lugar: 'pp. 2-3 y §5, p. 12' }],
});
