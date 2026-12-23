import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'memoria-virtual',
  nombre: 'memoria virtual',
  ingles: 'virtual memory',
  variantes: ['virtual memory'],
  necesidad:
    'Varios programas comparten la RAM. Cada uno está escrito como si fuera suya, y ninguno debe poder tocar la de los demás. Hace falta un nombre para el arreglo que lo consigue.',
  definicion:
    'Mecanismo por el que los programas usan [[direccion-virtual|direcciones virtuales]] de un [[espacio-de-direcciones|espacio propio]] y el procesador, en cada acceso, las traduce a [[direccion-fisica|direcciones físicas]] con unas tablas que escribe el sistema operativo.',
  frontera:
    'No hace falta un disco. Con la misma traducción se aísla, se ponen permisos, se comparten marcos, se proyectan archivos y también se pueden llevar páginas al disco. Que un programa pueda pedir más memoria de la que hay es una consecuencia, y tiene un límite cuando la usa de verdad.',
  falsosAmigos: [
    {
      palabra: 'virtual memory',
      idioma: 'en',
      aclaracion:
        'El manual de Intel usa el nombre para un caso concreto, el de guardar páginas en el disco y traerlas al usarlas. Y en Windows, la ventana que se titula «Memoria virtual» sirve para elegir el tamaño del archivo de paginación.',
    },
    {
      palabra: 'máquina virtual',
      idioma: 'es',
      aclaracion:
        'Una máquina virtual finge un ordenador entero para un sistema operativo. La memoria virtual da a cada proceso su espacio dentro de un solo sistema.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'espacio-de-intercambio',
      vinculo: 'se-distingue-de',
      explicacion:
        'El espacio de intercambio es el sitio del disco donde se guardan páginas que no caben. Se apoya en la memoria virtual, y ella funciona igual sin él.',
    },
    {
      termino: 'mmu',
      vinculo: 'se-implementa-con',
      explicacion: 'La MMU hace la traducción y comprueba los permisos en cada acceso.',
    },
    {
      termino: 'pagina',
      vinculo: 'se-implementa-con',
      explicacion:
        'Hoy se hace casi siempre con páginas. Antes se hizo con una base y un límite, y con segmentos.',
    },
  ],
  citas: [
    { recurso: '03-especificacion-2025-linux-mm-concepts', lugar: '«Virtual Memory Primer»' },
    { recurso: 'intel-2026-sdm-vol3a', lugar: '§5.12' },
    { recurso: '03-libro-2023-ostep-13-vm-intro', lugar: '§13.3 y §13.4' },
  ],
});
