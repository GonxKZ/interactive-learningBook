import type { Laboratorio } from '#dominio/laboratorios/nucleo/motor.ts';

const portada: Laboratorio = {
  id: 'lab11',
  titulo: 'Programas que dependen de otros',
  resumen:
    'Un servidor que espera a cien clientes a la vez. Una compra que pasa por cuatro servicios y una tienda que se llena. Datos repartidos entre servidores que se caen, servidores que se ponen de acuerdo aunque se corten los cables y discos que se quedan sin luz a mitad de una escritura.',
  mesas: ['sucesos', 'fallos', 'anillo', 'raft'],
  previstas: ['almacenamiento'],
};

export default portada;
