import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'direccion-fisica',
  nombre: 'dirección física',
  ingles: 'physical address',
  variantes: ['direcciones físicas', 'physical address', 'physical addresses'],
  necesidad:
    'La memoria principal necesita un número que diga qué byte se pide, y ese número no puede depender de qué programa pregunta.',
  definicion:
    'Número con el que el procesador nombra un byte fuera de la traducción. Es el mismo para todos los procesos y es lo que ven la caché, que compara con él, y el controlador de memoria.',
  frontera:
    'No todas las direcciones físicas son de RAM. Algunas las contestan los registros de un dispositivo. Y dentro de una máquina virtual, lo que el sistema operativo toma por dirección física se traduce otra vez.',
  falsosAmigos: [
    {
      palabra: 'dirección de bus',
      idioma: 'es',
      aclaracion:
        'Es la que usa un dispositivo para llegar a la memoria. Con un IOMMU de por medio puede no coincidir con la física.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'direccion-virtual',
      vinculo: 'se-distingue-de',
      explicacion:
        'Dos direcciones virtuales distintas pueden traducirse a la misma física, y la misma virtual, en dos procesos, a dos físicas distintas.',
    },
    {
      termino: 'marco-de-pagina',
      vinculo: 'presupone',
      explicacion: 'Con páginas, una dirección física es un número de marco y una posición dentro de él.',
    },
  ],
  citas: [
    {
      recurso: '03-especificacion-2025-linux-page-tables',
      lugar: '«Page Tables», segundo y cuarto párrafos',
    },
  ],
});
