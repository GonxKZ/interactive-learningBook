import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'invalidacion-de-tlb',
  nombre: 'invalidación de TLB',
  ingles: 'TLB invalidation',
  variantes: [
    'invalidación de TLB',
    'invalidación de la TLB',
    'invalidar la TLB',
    'invalidar una entrada',
    'TLB invalidation',
    'TLB flush',
  ],
  necesidad:
    'La TLB guarda copias, y cuando el sistema operativo cambia una tabla de páginas las copias siguen diciendo lo de antes. Con una copia vieja, un programa podría seguir leyendo una página que ya le han quitado.',
  definicion:
    'Orden que da el sistema operativo al procesador para que olvide una traducción de la [[tlb|TLB]], unas cuantas o todas, después de cambiar una [[tabla-de-paginas|tabla de páginas]]. Si otros [[nucleo-de-procesador|núcleos]] usan esa misma tabla, hay que conseguir que también lo hagan ellos, y a eso se le llama derribo de TLB (*TLB shootdown*).',
  frontera:
    'Invalidar borra la copia y no toca la tabla. La próxima vez que se use la página habrá un fallo de TLB y se leerá la tabla nueva. Si lo que ha cambiado son los datos de la página, no hay nada que invalidar aquí.',
  falsosAmigos: [
    {
      palabra: 'invalidación',
      idioma: 'es',
      aclaracion:
        'En la coherencia de caché también se invalidan líneas de datos, y de eso se encarga el hardware sin ayuda. Con la TLB, en x86-64, el trabajo es del sistema operativo.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'coherencia-de-cache',
      vinculo: 'se-distingue-de',
      explicacion:
        'Las cachés de datos de los distintos núcleos se ponen de acuerdo solas. Las TLB no lo hacen, y por eso hace falta avisar.',
    },
    {
      termino: 'interrupcion',
      vinculo: 'se-implementa-con',
      explicacion:
        'En casi todos los x86-64, un núcleo no puede borrar una entrada de otro. Le envía una interrupción para que lo haga él y espera a que conteste.',
    },
  ],
  citas: [
    { recurso: 'intel-2026-sdm-vol3a', lugar: '§5.10.4 y §5.10.5' },
    { recurso: '03-especificacion-2021-riscv-priv', lugar: '§4.2.1' },
    { recurso: '03-especificacion-2019-arm-mmu-guide-2020', lugar: '§10' },
  ],
});
