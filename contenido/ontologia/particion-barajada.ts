import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'particion-barajada',
  nombre: 'partición barajada',
  ingles: 'shuffle sharding',
  variantes: ['particiones barajadas', 'barajar las particiones'],
  necesidad:
    'Con ocho servidores en cuatro parejas, un cliente que tumba a los suyos se lleva a la cuarta parte de los demás.',
  definicion:
    'Darle a cada cliente un grupo de servidores elegido entre todas las combinaciones posibles, en vez de entre unos pocos grupos fijos. Dos clientes pueden coincidir en alguno y casi nunca coinciden en todos.',
  frontera:
    'El que coincide en uno solo se salva si vuelve a probar con otro de los suyos. Sin reintentos, medio cliente se cae igual. Y si lo que falla es algo que usan todos, no sirve.',
  falsosAmigos: [
    {
      palabra: 'sharding',
      idioma: 'en',
      aclaracion:
        'Repartir los datos para que quepan. Aquí se reparten los clientes para que un fallo toque a pocos.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'mamparo',
      vinculo: 'es-un',
      explicacion: 'Cada combinación es un compartimento, y los compartimentos se solapan.',
    },
  ],
  citas: [
    { recurso: '16_gui_2019_aws_builders_library_shuffle_sharding_workload_isolation', lugar: 'pp. 5-6' },
  ],
});
