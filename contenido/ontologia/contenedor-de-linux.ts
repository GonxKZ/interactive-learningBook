import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'contenedor-de-linux',
  nombre: 'Contenedor',
  ingles: 'container',
  variantes: ['contenedor de Linux', 'contenedores de Linux', 'Linux container'],
  necesidad:
    'Dos servicios en la misma máquina se estorban. Quieren la misma biblioteca en versiones distintas, el mismo puerto o toda la memoria. Darle a cada uno una máquina virtual obliga a arrancar un sistema operativo por servicio.',
  definicion:
    'Grupo de [[proceso|procesos]] corrientes a los que el [[nucleo-del-sistema-operativo|núcleo]] enseña una parte de la máquina, con [[espacio-de-nombres-de-linux|espacios de nombres]], les pone un tope, con un [[grupo-de-control|grupo de control]], y les limita las llamadas al sistema con un filtro.',
  frontera:
    'Para el núcleo no existe. No hay ninguna llamada que cree uno, y cada programa que los monta decide qué separa y qué no. Todos usan el mismo núcleo que el resto de la máquina, así que un fallo suyo los alcanza a todos.',
  falsosAmigos: [
    {
      palabra: 'contenedor',
      idioma: 'es',
      aclaracion:
        'En C++ un contenedor es un tipo que guarda objetos, como `std::vector`. No tienen nada que ver.',
    },
    {
      palabra: 'máquina virtual',
      idioma: 'es',
      aclaracion:
        'Una máquina virtual finge un ordenador y dentro arranca otro núcleo. En un contenedor no arranca nada más que el programa.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'espacio-de-nombres-de-linux',
      vinculo: 'se-implementa-con',
      explicacion: 'Le dan una vista propia de los procesos, los archivos, la red y los usuarios.',
    },
    {
      termino: 'grupo-de-control',
      vinculo: 'se-implementa-con',
      explicacion: 'Le ponen un máximo de memoria, de procesador y de procesos.',
    },
    {
      termino: 'maquina-virtual-de-sistema',
      vinculo: 'alternativa-a',
      explicacion:
        'La máquina virtual trae su propio núcleo, separa más y cuesta más. El contenedor es un proceso con menos cosas a la vista.',
    },
  ],
  citas: [
    { recurso: '16_pap_2015_verma_borg_cluster_management_google_eurosys', lugar: '§2.3 y §6' },
    { recurso: '03-especificacion-2025-man-man2_clone', lugar: 'CLONE_NEWNS a CLONE_NEWUTS' },
  ],
});
