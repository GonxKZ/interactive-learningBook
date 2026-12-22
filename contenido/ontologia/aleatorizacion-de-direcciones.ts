import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'aleatorizacion-de-direcciones',
  nombre: 'aleatorización de direcciones',
  ingles: 'address space layout randomization',
  variantes: ['ASLR', 'address space layout randomization'],
  necesidad:
    'Cuando casi todos los procesos de una máquina empezaban en las mismas direcciones, quien atacaba un programa podía averiguar en su propio ordenador dónde iba a estar una función en el de la víctima.',
  definicion:
    'Elegir al azar, cada vez que se ejecuta un programa, en qué direcciones se colocan sus partes: el ejecutable, las bibliotecas, el montón y la pila.',
  frontera:
    'Se mueven bloques enteros. Dentro de un mismo archivo las distancias no cambian, así que una sola dirección que se escape descubre las demás de ese archivo. Lo que sale de un archivo conserva además su posición dentro de la página, cosa que en la pila no ocurre. Y el sorteo se hace en `execve`, de modo que un proceso creado con `fork` hereda las direcciones de su padre.',
  falsosAmigos: [
    {
      palabra: 'KASLR',
      idioma: 'en',
      aclaracion:
        'Es la misma idea aplicada al núcleo del sistema operativo, que elige su dirección una vez, al arrancar la máquina.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'cargador',
      vinculo: 'presupone',
      explicacion: 'El sorteo lo hace quien coloca las partes en la memoria, en el momento de colocarlas.',
    },
    {
      termino: 'direccion-virtual',
      vinculo: 'presupone',
      explicacion:
        'Lo que se sortea son direcciones virtuales. En qué marcos de la RAM acaban las páginas es otra decisión, que no depende de esta.',
    },
  ],
  citas: [
    {
      recurso: '03-guia_curso-2009-duarte-anatomy',
      lugar: '«When computing was happy and safe and cuddly»',
    },
    { recurso: '03-especificacion-2025-man-man7_vdso', lugar: '«Finding the vDSO»' },
    { recurso: '03-paper-2017-gruss-kaiser-2017', lugar: '§2.1' },
  ],
});
