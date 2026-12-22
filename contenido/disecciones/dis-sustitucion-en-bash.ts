import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const PROCESOS = '03-especificacion-2025-man-man2_clone';

const texto = `x=$(mover "$x" "$v")
`;

const diseccion: Diseccion = {
  id: 'dis-sustitucion-en-bash',
  titulo: 'Recoger lo que escribe una función de Bash',
  pregunta: '¿Cómo vuelve un resultado si la función no devuelve nada?',
  gramatica: 'bash',
  texto,
  seLee:
    'Ejecuta mover en otro proceso con el texto de x y el de v como argumentos, recoge lo que escriba y guárdalo en x.',
  tramos: {
    destino: [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 3 }],
    sustitucion: [{ linea: 1, columna: 3, lineaFinal: 1, columnaFinal: 21 }],
    'sustitucion/orden': [{ linea: 1, columna: 5, lineaFinal: 1, columnaFinal: 10 }],
    'sustitucion/primer-argumento': [{ linea: 1, columna: 11, lineaFinal: 1, columnaFinal: 15 }],
    'sustitucion/primer-argumento/dolar': [{ linea: 1, columna: 12, lineaFinal: 1, columnaFinal: 13 }],
    'sustitucion/segundo-argumento': [{ linea: 1, columna: 16, lineaFinal: 1, columnaFinal: 20 }],
  },
  piezas: [
    {
      id: 'destino',
      padre: null,
      nombre: '`x=`',
      categoria: 'implementacion',
      queEs: 'Da valor a la variable `x`. No hay espacio antes ni después del igual.',
      porQue: 'Con un espacio, Bash leería `x` como el nombre de una orden.',
    },
    {
      id: 'sustitucion',
      padre: null,
      nombre: '`$( … )`',
      ingles: 'command substitution',
      categoria: 'implementacion',
      queEs: 'Ejecuta lo que hay dentro y se cambia por lo que haya escrito.',
      porQue:
        'Una función de Bash no puede devolver un texto. Lo escribe, y esto lo recoge antes de que llegue a la pantalla.',
      sinElla: '`x=mover "$x" "$v"` intentaría ejecutar una orden llamada `0`, con `x` valiendo `mover`.',
      detalle: [
        'Lo de dentro se ejecuta en un proceso hijo, creado con `clone`. Las variables que cambie allí no cambian aquí.',
        'Al recoger el texto quita los saltos de línea del final, y por eso `x` vale `3` y no `3` seguido de un salto.',
        'En programas antiguos verás lo mismo con comillas invertidas alrededor de la orden.',
      ],
      capitulo: 'procesos',
      cita: { recurso: PROCESOS, lugar: '«DESCRIPTION»' },
    },
    {
      id: 'sustitucion/orden',
      padre: 'sustitucion',
      nombre: '`mover`',
      categoria: 'implementacion',
      queEs:
        'La orden que se ejecuta. Una función se llama igual que un programa, por su nombre y sin paréntesis.',
      porQue:
        'Bash mira primero si hay una función con ese nombre, después si es una de sus propias órdenes, como `echo`, y al final busca un programa.',
    },
    {
      id: 'sustitucion/primer-argumento',
      padre: 'sustitucion',
      nombre: '`"$x"`',
      categoria: 'implementacion',
      queEs: 'El primer argumento, el texto que hay ahora en `x`. Dentro de `mover` será `$1`.',
      porQue: 'Las comillas hacen que llegue como un solo argumento aunque esté vacío o lleve espacios.',
      detalle: [
        'Sin comillas y con `x` vacía, el valor de `v` se correría al primer lugar y `mover` sumaría otra cosa.',
      ],
    },
    {
      id: 'sustitucion/primer-argumento/dolar',
      padre: 'sustitucion/primer-argumento',
      nombre: 'El `$`',
      categoria: 'implementacion',
      queEs: 'Pide el valor de la variable que va detrás.',
      porQue: 'Sin él, el argumento sería la letra `x`. Al dar valor no se pone, y al leer, sí.',
    },
    {
      id: 'sustitucion/segundo-argumento',
      padre: 'sustitucion',
      nombre: '`"$v"`',
      categoria: 'implementacion',
      queEs: 'El segundo argumento, el texto que hay en `v`. Dentro de `mover` será `$2`.',
      porQue: 'Un espacio lo separa del primero. En Bash no hay comas entre argumentos.',
    },
  ],
  relaciones: [
    {
      tipo: 'alimenta',
      desde: 'sustitucion/primer-argumento',
      hacia: 'sustitucion/orden',
      explicacion: 'Llega a la función como `$1`.',
    },
    {
      tipo: 'alimenta',
      desde: 'sustitucion/segundo-argumento',
      hacia: 'sustitucion/orden',
      explicacion: 'Llega a la función como `$2`.',
    },
    {
      tipo: 'transforma',
      desde: 'sustitucion/primer-argumento/dolar',
      hacia: 'sustitucion/primer-argumento',
      explicacion: 'Cambia el nombre `x` por el texto que guarda.',
    },
    {
      tipo: 'alimenta',
      desde: 'sustitucion',
      hacia: 'destino',
      explicacion: 'Lo que ha escrito la función pasa a ser el valor de `x`.',
    },
  ],
  recorridos: [
    {
      id: 'de-la-llamada-al-valor',
      titulo: 'De la llamada al valor nuevo',
      pasos: [
        {
          pieza: 'sustitucion/primer-argumento/dolar',
          texto: 'Bash cambia `$x` y `$v` por lo que valen, `0` y `3` en la primera vuelta.',
        },
        {
          pieza: 'sustitucion',
          texto: 'Crea un proceso hijo y lo conecta de manera que lo que escriba le llegue a él.',
        },
        { pieza: 'sustitucion/orden', texto: 'El hijo ejecuta `mover 0 3`, que escribe `3` y termina.' },
        { pieza: 'destino', texto: 'El padre recoge el `3`, le quita el salto de línea y lo guarda en `x`.' },
      ],
    },
  ],
  fuentes: [{ recurso: PROCESOS, lugar: '«DESCRIPTION»' }],
};

export default diseccion;
