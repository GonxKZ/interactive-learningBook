import type { Laboratorio } from '#dominio/laboratorios/nucleo/motor.ts';

const portada: Laboratorio = {
  id: 'lab11',
  titulo: 'Muchas máquinas que tienen que entenderse',
  resumen:
    'Datos repartidos entre servidores que se caen, servidores que se ponen de acuerdo aunque se corten los cables y discos que se quedan sin luz a mitad de una escritura.',
  mesas: ['anillo', 'raft'],
  previstas: ['almacenamiento'],
};

export default portada;
