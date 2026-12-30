import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'hipervisor',
  nombre: 'Hipervisor',
  ingles: 'hypervisor',
  variantes: ['hipervisor', 'hipervisores', 'monitor de máquinas virtuales', 'virtual machine monitor'],
  necesidad:
    'Un sistema operativo se escribe para una máquina que es toda suya. Para tener dos en la misma, alguien tiene que repartirla y hacer creer a cada uno que está solo.',
  definicion:
    'Programa que reparte una máquina entre varios sistemas operativos y le hace creer a cada uno que la tiene entera. Los deja ejecutar de verdad y recupera el procesador cuando tocan algo que tiene que decidir él, como un dispositivo o el reparto de la memoria.',
  frontera:
    'No interpreta las instrucciones del invitado, que se ejecutan en el procesador. Tampoco es siempre un solo programa. Con KVM, una parte está en el núcleo de Linux y la otra es un proceso corriente que inventa los dispositivos.',
  falsosAmigos: [
    {
      palabra: 'monitor',
      idioma: 'en',
      aclaracion:
        '*Virtual machine monitor* es otro nombre para el hipervisor. No tiene que ver con la pantalla ni con los monitores que se usan para coordinar hilos.',
    },
    {
      palabra: 'emulador',
      idioma: 'es',
      aclaracion:
        'Un emulador imita un procesador instrucción a instrucción y puede ser de otra arquitectura. El hipervisor necesita que el invitado sea del mismo procesador que hay debajo, y solo imita lo que ese procesador no puede dejarle tocar.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'maquina-virtual-de-sistema',
      vinculo: 'presupone',
      explicacion: 'Es lo que finge el hipervisor. Uno puede tener muchas a la vez.',
    },
    {
      termino: 'nucleo-del-sistema-operativo',
      vinculo: 'se-distingue-de',
      explicacion:
        'El núcleo reparte la máquina entre procesos, que saben que está ahí y le piden cosas. El hipervisor la reparte entre núcleos, que no saben que existe.',
    },
    {
      termino: 'modo-privilegiado',
      vinculo: 'se-implementa-con',
      explicacion:
        'Se queda para él con el nivel más alto. Los procesadores con ayuda añaden un modo aparte para el invitado, con sus propios niveles.',
    },
  ],
  citas: [
    { recurso: '03-libro-2023-ostep-b-vmm-intro', lugar: '§B.1' },
    { recurso: '03-paper-2002-waldspurger-esx-2002', lugar: '§1' },
  ],
});
