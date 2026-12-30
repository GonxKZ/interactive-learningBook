import type { Secuencia } from '#dominio/explicaciones/secuencia.ts';

const secuencia: Secuencia = {
  id: 'sec-llamada-dentro-de-una-maquina',
  titulo: 'Un read dentro de una máquina virtual, sin ayuda del procesador',
  unidadDeTiempo: null,
  participantes: [
    {
      id: 'programa',
      nombre: 'Un programa del invitado',
      queEs: 'Un proceso corriente. Corre sin privilegios, como en cualquier máquina.',
      termino: 'proceso',
    },
    {
      id: 'nucleo',
      nombre: 'El núcleo invitado',
      queEs: 'Un sistema operativo entero, que aquí también corre sin privilegios y no lo sabe.',
      termino: 'nucleo-del-sistema-operativo',
    },
    {
      id: 'hipervisor',
      nombre: 'El hipervisor',
      queEs: 'El único con privilegios. Todo lo que el procesador atrapa acaba en él.',
      termino: 'hipervisor',
    },
  ],
  intercambios: [
    {
      id: 'llama',
      de: 'programa',
      a: 'hipervisor',
      sale: 2,
      llega: 3,
      texto: 'Llamada al sistema',
      explicacion:
        'El procesador salta a quien tenga instalado el manejador. El programa cree que es su núcleo, y es el hipervisor.',
    },
    {
      id: 'reparte',
      de: 'hipervisor',
      a: 'nucleo',
      sale: 4,
      llega: 5,
      texto: 'Salta a su manejador',
      explicacion:
        'Sabe dónde está porque lo apuntó al arrancar el invitado, cuando este quiso instalarlo y la instrucción falló. Entra en él sin darle privilegios.',
    },
    {
      id: 'vuelve',
      de: 'nucleo',
      a: 'hipervisor',
      sale: 8,
      llega: 9,
      texto: 'Quiere volver al programa',
      explicacion:
        'La instrucción que vuelve a modo usuario solo se puede ejecutar con privilegios. Falla, y el fallo llega al hipervisor.',
    },
    {
      id: 'devuelve',
      de: 'hipervisor',
      a: 'programa',
      sale: 10,
      llega: 11,
      texto: 'Vuelve él',
      explicacion:
        'Hace la vuelta que quería hacer el núcleo invitado, con la respuesta que ha dejado puesta.',
    },
  ],
  actividades: [
    {
      id: 'trabaja',
      de: 'programa',
      desde: 0,
      hasta: 2,
      texto: 'Su trabajo',
      explicacion: 'Instrucciones corrientes, que van a la velocidad de siempre.',
      espera: false,
    },
    {
      id: 'averigua',
      de: 'hipervisor',
      desde: 3,
      hasta: 4,
      texto: 'Mira qué es',
      explicacion: 'No sabe qué significa un read de ese sistema. Solo sabe a quién hay que preguntárselo.',
      espera: false,
    },
    {
      id: 'atiende',
      de: 'nucleo',
      desde: 5,
      hasta: 8,
      texto: 'Atiende la llamada',
      explicacion:
        'El trabajo de verdad. Si tiene que leer del disco, cada orden que le mande será otro viaje al hipervisor.',
      espera: false,
    },
    {
      id: 'emula',
      de: 'hipervisor',
      desde: 9,
      hasta: 10,
      texto: 'Emula la vuelta',
      explicacion: 'Mira qué instrucción falló y hace lo que habría hecho.',
      espera: false,
    },
    {
      id: 'sigue',
      de: 'programa',
      desde: 11,
      hasta: 13,
      texto: 'Sigue',
      explicacion: 'Ha notado lo mismo que en una máquina de verdad, y ha tardado más.',
      espera: false,
    },
  ],
  citas: [{ recurso: '03-libro-2023-ostep-b-vmm-intro', lugar: '§B.3, figs. B.2 y B.3' }],
};

export default secuencia;
