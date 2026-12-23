import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'espacio-de-intercambio',
  nombre: 'espacio de intercambio',
  ingles: 'swap space',
  variantes: ['swap', 'swap space', 'intercambio', 'espacios de intercambio'],
  necesidad:
    'Una página de un archivo se puede tirar porque el disco la conserva. Una del montón o de la pila no está en ningún otro sitio, así que sin un lugar donde guardarla tiene que quedarse en la RAM aunque nadie la mire.',
  definicion:
    'Zona del disco, un archivo o una partición, donde el sistema operativo guarda las páginas anónimas que echa de la memoria. Cuando el programa vuelve a tocarlas las lee de ahí, con un [[fallo-de-pagina|fallo de página]] mayor.',
  frontera:
    'No amplía la memoria que un programa puede usar deprisa. Tampoco guarda las páginas de los archivos que están en un disco, que vuelven al suyo, ni es la [[memoria-virtual|memoria virtual]], que existe igual en una máquina sin él.',
  falsosAmigos: [
    {
      palabra: 'swapping',
      idioma: 'en',
      aclaracion:
        'En los primeros sistemas quería decir sacar al disco un proceso entero. Hoy se mueven páginas sueltas y la palabra se ha quedado.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'cache-de-paginas',
      vinculo: 'se-distingue-de',
      explicacion:
        'La caché tiene en la memoria lo que está en el disco. El intercambio tiene en el disco lo que ha salido de la memoria.',
    },
    {
      termino: 'marco-de-pagina',
      vinculo: 'presupone',
      explicacion: 'Existe para poder vaciar los marcos ocupados por páginas que no vienen de un archivo.',
    },
  ],
  citas: [
    { recurso: '03-guia_curso-2018-down-swap', lugar: 'On the nature of swap' },
    { recurso: '03-libro-2023-ostep-21-vm-beyondphys', lugar: '§21.1' },
  ],
});
