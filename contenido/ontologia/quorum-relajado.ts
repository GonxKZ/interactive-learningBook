import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'quorum-relajado',
  nombre: 'quórum relajado',
  ingles: 'sloppy quorum',
  variantes: ['quórums relajados', 'sloppy quorum', 'entrega diferida', 'hinted handoff'],
  necesidad:
    'Dos de las tres máquinas de una clave no contestan, hay otras veinte en marcha y el cliente quiere guardar su carrito.',
  definicion:
    'Quórum que se cumple con las primeras máquinas vivas del círculo, aunque no sean las que tocan. Las prestadas guardan el dato con una nota de para quién es y se lo dan cuando vuelve.',
  frontera:
    'Mientras las notas no se entregan, puede haber una lectura con todas sus respuestas que no vea lo último escrito.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    { termino: 'quorum', vinculo: 'es-un', explicacion: 'Cambia quién puede contestar, y se cuenta igual.' },
  ],
  citas: [{ recurso: '16_pap_2007_decandia_dynamo_amazon_sosp', lugar: '§4.6, p. 8' }],
});
