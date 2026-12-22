import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'pagina-enorme',
  nombre: 'página enorme',
  ingles: 'huge page',
  variantes: ['huge page', 'hugepage', 'large page', 'superpágina', 'superpage', 'páginas enormes'],
  necesidad:
    'Una entrada de TLB que traduce 4 KiB cubre muy poca memoria, y no se pueden poner muchas más entradas sin que la TLB se vuelva lenta. La otra manera de cubrir más es que cada entrada traduzca un trozo mayor.',
  definicion:
    '[[pagina|Página]] mayor que la básica de la arquitectura, que el procesador traduce con una sola entrada de la [[tabla-de-paginas|tabla de páginas]] y una sola de la [[tlb]]. En x86-64 las hay de 2 MiB y de 1 GiB.',
  frontera:
    'Muchas páginas pequeñas seguidas no son una página enorme, aunque ocupen marcos contiguos, porque cada una conserva su entrada y sus permisos. Tiene que ocupar marcos seguidos y empezar en una dirección física múltiplo de su tamaño. Si el sistema necesita cambiar algo de una sola parte, tiene que partirla antes.',
  falsosAmigos: [
    {
      palabra: 'large page',
      idioma: 'en',
      aclaracion:
        'Windows y muchos manuales de procesadores llaman *large page* a lo mismo que Linux llama *huge page*. En la documentación de Linux sale también con el sentido corriente de «página grande».',
    },
    {
      palabra: 'bloque',
      idioma: 'es',
      aclaracion:
        'En los manuales de Arm, *block* es la entrada de una tabla intermedia que apunta directamente a memoria, o sea, lo que aquí se llama página enorme. En un asignador o en un disco, un bloque es otra cosa.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'pagina',
      vinculo: 'es-un',
      explicacion: 'Es una página en todo lo demás: se protege, se comparte y falla como las otras.',
    },
    {
      termino: 'alcance-de-la-tlb',
      vinculo: 'presupone',
      explicacion: 'Existe para que las mismas entradas de TLB cubran más memoria.',
    },
  ],
  citas: [
    { recurso: 'intel-2026-sdm-vol3a', lugar: '§5.5.4, figuras 5-9 y 5-10' },
    { recurso: '03-especificacion-2025-linux-mm-concepts', lugar: '«Huge Pages»' },
  ],
});
