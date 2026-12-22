import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'ejecucion-fuera-de-orden',
  nombre: 'ejecución fuera de orden',
  ingles: 'out-of-order execution',
  variantes: ['fuera de orden', 'out-of-order execution', 'OoO'],
  necesidad:
    'Una instrucción que espera un dato lento dejaba paradas a todas las que iban detrás, aunque casi ninguna lo necesitara.',
  definicion:
    'Manera de ejecutar en la que cada instrucción empieza en cuanto tiene sus datos y una unidad libre, haya empezado o no la que va delante de ella en el programa.',
  frontera:
    'El desorden está solo en medio. Las instrucciones entran y se [[retiro|retiran]] en el orden del programa, así que un hilo no puede notar por sus resultados en qué orden se han hecho. Otro hilo que mire la misma memoria sí puede ver cosas que no espera.',
  falsosAmigos: [
    {
      palabra: 'ejecución especulativa',
      idioma: 'es',
      aclaracion:
        'Especular es ejecutar algo sin saber todavía si hará falta. Se puede especular en orden y desordenar sin especular, aunque los núcleos grandes de hoy hacen las dos cosas.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'renombrado-de-registros',
      vinculo: 'presupone',
      explicacion: 'Sin él, las instrucciones se esperarían también por repetir un nombre.',
    },
    {
      termino: 'bufer-de-reordenacion',
      vinculo: 'se-implementa-con',
      explicacion: 'Guarda el orden del programa mientras se ejecuta en otro.',
    },
  ],
  citas: [
    { recurso: 'mutlu-eth-2021-lec15b-ooo', lugar: 'diap. 68' },
    { recurso: 'amd-2023-sog-zen4-57647', lugar: '§2.10.1, pág. 33' },
  ],
});
