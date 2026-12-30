import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'migracion-de-paginas-a-la-gpu',
  nombre: 'migración de páginas',
  ingles: 'page migration',
  variantes: ['page migration', 'migración a la GPU', 'migraciones de páginas'],
  necesidad:
    'Copiar un vector entero porque a lo mejor un kernel lo usa sale caro si luego toca cuatro páginas. Hacía falta poder llevar solo las que se usan.',
  definicion:
    'Cambiar una [[pagina|página]] de la memoria de la CPU a la de la GPU, o al revés, cuando la toca quien no la tiene. Quien la toca tiene un [[fallo-de-pagina|fallo de página]] y espera, el controlador la quita de un lado, la copia, la pone en el otro, y el acceso se repite.',
  frontera:
    'La página está en un sitio cada vez, salvo que se haya dicho que casi siempre se lee. Si la CPU y la GPU la tocan por turnos, va y viene en cada turno.',
  falsosAmigos: [
    {
      palabra: 'migración',
      idioma: 'es',
      aclaracion:
        'En Linux también se llama así a cambiar una página de un nodo de memoria a otro. Allí las dos memorias son de la CPU.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'fallo-de-pagina',
      vinculo: 'presupone',
      explicacion: 'Es lo que la pone en marcha. Las GPU anteriores a Pascal no tenían, y no podían hacerlo.',
    },
    {
      termino: 'paginacion-por-demanda',
      vinculo: 'se-distingue-de',
      explicacion: 'Aquella trae las páginas del disco o las crea a cero. Esta las trae de la otra memoria.',
    },
  ],
  citas: [
    { recurso: '17-2016-nvidia-pascal-gp100-whitepaper', lugar: 'pág. 27' },
    { recurso: '17-2026-nvidia-cuda-programming-guide-13-5', lugar: '§4.1.1.2.1.2' },
  ],
});
