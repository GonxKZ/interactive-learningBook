import type { Lamina } from '#dominio/anatomia/lamina.ts';

const nccl = (cual: string) => ({ recurso: '17-2026-nvidia-nccl-collectives-guide', lugar: `§${cual}` });
const TODAS = nccl('Collective Operations');
const EIJKHOUT = { recurso: '17-2025-eijkhout-intro-hpc-vol1', lugar: 'págs. 281 a 285' };

const lamina: Lamina = {
  id: 'lam-cinco-colectivas',
  titulo: 'Quién tiene qué, antes y después',
  pregunta: '¿Qué queda en cada tarjeta después de cada operación?',
  omite: [
    'Los mensajes que hacen falta. Hay varias maneras de llevar los datos, y el resultado es el mismo.',
    'AlltoAll, Gather y Scatter, que también existen.',
    'Que en lugar de sumar se puede buscar el mayor o el menor.',
  ],
  fuentes: [TODAS, EIJKHOUT],
  piezas: [
    {
      id: 'tarjetas',
      padre: null,
      nombre: 'Cuatro tarjetas',
      categoria: 'ilustracion',
      queEs: 'Cada una con su memoria, donde hay un vector de cuatro trozos.',
      porQue:
        'Ninguna puede mirar en la memoria de otra. Todo lo que se sabe de las demás ha llegado en un mensaje.',
      sinElla: 'Con una sola memoria no habría nada que mandar.',
    },
    {
      id: 'broadcast',
      padre: null,
      nombre: 'Broadcast',
      ingles: 'broadcast',
      categoria: 'implementacion',
      queEs: 'Una tiene el vector, y después lo tienen todas.',
      porQue: 'Es como empieza un entrenamiento, con los mismos pesos en todas.',
      cita: nccl('Broadcast'),
    },
    {
      id: 'reduce',
      padre: null,
      nombre: 'Reduce',
      ingles: 'reduce',
      categoria: 'implementacion',
      queEs: 'Cada una pone un vector, y una sola se queda con la suma.',
      porQue: 'Sirve cuando el total solo le interesa a una, por ejemplo para escribirlo.',
      termino: 'reduccion',
      cita: nccl('Reduce'),
    },
    {
      id: 'allreduce',
      padre: null,
      nombre: 'AllReduce',
      ingles: 'all-reduce',
      categoria: 'implementacion',
      queEs: 'Cada una pone un vector, y todas se quedan con la suma.',
      porQue:
        'Con el gradiente completo, cada tarjeta puede cambiar los pesos por su cuenta y todas llegan a los mismos.',
      termino: 'allreduce',
      cita: nccl('AllReduce'),
    },
    {
      id: 'reducescatter',
      padre: null,
      nombre: 'ReduceScatter',
      ingles: 'reduce-scatter',
      categoria: 'implementacion',
      queEs: 'Se suman los vectores, y cada una se queda con un trozo de la suma.',
      porQue: 'Reparte el trabajo de sumar. Cada tarjeta acaba con una parte distinta, ya terminada.',
      cita: nccl('ReduceScatter'),
    },
    {
      id: 'allgather',
      padre: null,
      nombre: 'AllGather',
      ingles: 'all-gather',
      categoria: 'implementacion',
      queEs: 'Cada una tiene un trozo distinto, y después todas los tienen todos.',
      porQue: 'Junta lo que se ha calculado por partes.',
      cita: nccl('AllGather'),
    },
  ],
  relaciones: [
    {
      tipo: 'precede',
      desde: 'reduce',
      hacia: 'broadcast',
      explicacion: 'La que tiene la suma se la manda a las demás, y el resultado es el de un AllReduce.',
      cita: nccl('Reduce'),
    },
    {
      tipo: 'precede',
      desde: 'reducescatter',
      hacia: 'allgather',
      explicacion: 'Cada una reparte el trozo que ha terminado de sumar.',
      cita: nccl('AllGather'),
    },
    {
      tipo: 'equivale',
      desde: 'allreduce',
      hacia: 'reducescatter',
      explicacion: 'Con un AllGather detrás.',
      cita: nccl('AllGather'),
    },
    {
      tipo: 'equivale',
      desde: 'allreduce',
      hacia: 'reduce',
      explicacion: 'Con un Broadcast detrás.',
      cita: nccl('Reduce'),
    },
    {
      tipo: 'necesita',
      desde: 'allreduce',
      hacia: 'tarjetas',
      explicacion: 'Tienen que llamarla las cuatro. Si falta una, las otras se quedan esperando.',
      cita: TODAS,
    },
  ],
  recorridos: [
    {
      id: 'sumar-entre-todas',
      titulo: 'Dos caminos para el mismo AllReduce',
      pasos: [
        { pieza: 'tarjetas', texto: 'Cada tarjeta tiene su vector, y a todas les hace falta la suma.' },
        { pieza: 'reduce', texto: 'Una manera es que una los sume todos.' },
        { pieza: 'broadcast', texto: 'Y que después reparta el resultado. Trabaja una y las demás esperan.' },
        { pieza: 'reducescatter', texto: 'La otra es que cada una sume un trozo.' },
        { pieza: 'allgather', texto: 'Y que luego se los pasen. Aquí trabajan las cuatro todo el rato.' },
        { pieza: 'allreduce', texto: 'Las dos acaban igual, con la suma en todas.' },
      ],
    },
  ],
};

export default lamina;
