import type { Diseccion } from '#dominio/anatomia/diseccion.ts';
import type { Tramo } from '#dominio/evidencia/evidencia.ts';

const NINJA = '16_lib_2013_posa_ninja';

/** De una columna a la que va justo detrás de la última. */
const de = (linea: number, columna: number, columnaFinal: number): Tramo => ({
  linea,
  columna,
  lineaFinal: linea,
  columnaFinal,
});

const diseccion: Diseccion = {
  id: 'dis-regla-de-make',
  titulo: 'Una regla de `make`',
  pregunta: '¿Cómo sabe `make` cuándo tiene que volver a hacer `fisica.o`?',
  gramatica: 'txt',
  texto: 'fisica.o: fisica.c particulas.h\n\tgcc -std=c23 -c fisica.c\n',
  seLee:
    'fisica.o se hace a partir de fisica.c y de particulas.h. Si falta, o si alguno de los dos es más nuevo que él, se ejecuta la orden de debajo.',
  tramos: {
    objetivo: [de(1, 1, 9)],
    'dos-puntos': [de(1, 9, 10)],
    dependencias: [de(1, 11, 32)],
    'dependencias/fuente': [de(1, 11, 19)],
    'dependencias/cabecera': [de(1, 20, 32)],
    receta: [de(2, 1, 26)],
    'receta/tabulador': [de(2, 1, 2)],
    'receta/orden': [de(2, 2, 26)],
  },
  piezas: [
    {
      id: 'objetivo',
      padre: null,
      nombre: 'El objetivo',
      ingles: 'target',
      categoria: 'implementacion',
      queEs: 'El archivo que se quiere tener al día.',
      porQue: '`make` busca una regla con este nombre cuando alguien necesita `fisica.o`.',
      sinElla: 'No se sabría qué sale de la orden de debajo.',
    },
    {
      id: 'dos-puntos',
      padre: null,
      nombre: 'Los dos puntos',
      categoria: 'implementacion',
      queEs: 'Separan lo que se hace de lo que hace falta.',
      porQue: 'A los dos lados hay nombres de archivos, y puede haber varios.',
      sinElla: 'No se podría distinguir el objetivo de sus dependencias.',
    },
    {
      id: 'dependencias',
      padre: null,
      nombre: 'Las dependencias',
      ingles: 'prerequisites',
      categoria: 'implementacion',
      queEs: 'Los archivos de los que sale el objetivo.',
      porQue:
        'Si uno tiene una fecha de modificación posterior a la del objetivo, el objetivo se ha quedado viejo.',
      sinElla: 'Una vez hecho, `fisica.o` no se volvería a hacer nunca.',
      detalle: [
        '`make` no abre ninguno de estos archivos. Que la lista sea la buena es cosa de quien la escribe.',
      ],
    },
    {
      id: 'dependencias/fuente',
      padre: 'dependencias',
      nombre: '`fisica.c`',
      categoria: 'implementacion',
      queEs: 'El archivo que se compila.',
      porQue: 'Es la dependencia de la que nadie se olvida, porque también está en la orden.',
    },
    {
      id: 'dependencias/cabecera',
      padre: 'dependencias',
      nombre: '`particulas.h`',
      categoria: 'implementacion',
      queEs: 'La cabecera que `fisica.c` incluye.',
      porQue: 'Su texto acaba dentro de la unidad, así que un cambio en ella también cambia el objeto.',
      sinElla:
        'Cambiarla no compilaría nada, y `fisica.o` seguiría hecho con la `struct` de antes. Es el error del principio del capítulo.',
      termino: 'cabecera',
      cita: { recurso: NINJA, lugar: '«Dependency Files»' },
    },
    {
      id: 'receta',
      padre: null,
      nombre: 'La receta',
      ingles: 'recipe',
      categoria: 'implementacion',
      queEs: 'Lo que se ejecuta para hacer el objetivo.',
      porQue: '`make` no sabe C. Se la da al intérprete de órdenes tal como está.',
      sinElla: 'Sabría que `fisica.o` está viejo, y no cómo hacerlo de nuevo.',
      detalle: [
        'Para pasar de un `.c` a un `.o` ya trae una receta puesta, y por eso en `solas.mk` no hay ninguna.',
      ],
    },
    {
      id: 'receta/tabulador',
      padre: 'receta',
      nombre: 'El tabulador',
      categoria: 'implementacion',
      queEs: 'El carácter con el que empieza la línea. Con espacios no vale.',
      porQue: 'Es la señal de que esta línea es de la receta y no otra regla.',
      sinElla: '`make` se para y dice que falta un separador, *missing separator*.',
    },
    {
      id: 'receta/orden',
      padre: 'receta',
      nombre: 'La orden',
      categoria: 'implementacion',
      queEs: 'La que escribirías tú en el terminal.',
      porQue: 'La cabecera no aparece en ella. La encuentra el preprocesador por el `#include`.',
      termino: 'controlador-del-compilador',
    },
  ],
  relaciones: [
    {
      tipo: 'controla',
      desde: 'dependencias',
      hacia: 'receta',
      explicacion: 'Sus fechas deciden si se ejecuta.',
    },
    {
      tipo: 'transforma',
      desde: 'receta',
      hacia: 'objetivo',
      explicacion: 'Cuando acaba, el objetivo es más nuevo que todas sus dependencias.',
    },
    {
      tipo: 'alimenta',
      desde: 'dependencias/fuente',
      hacia: 'receta/orden',
      explicacion: 'Es el archivo que se nombra en la orden.',
    },
    {
      tipo: 'alimenta',
      desde: 'dependencias/cabecera',
      hacia: 'dependencias/fuente',
      explicacion: 'Entra dentro de él al preprocesar.',
    },
    {
      tipo: 'precede',
      desde: 'receta/tabulador',
      hacia: 'receta/orden',
      explicacion: 'Va siempre delante, uno por línea.',
    },
    {
      tipo: 'necesita',
      desde: 'objetivo',
      hacia: 'dependencias',
      explicacion: 'No se puede hacer si falta alguna y no hay regla para hacerla.',
    },
    {
      tipo: 'describe',
      desde: 'dos-puntos',
      hacia: 'objetivo',
      explicacion: 'Lo que tienen a la izquierda es lo que se hace.',
    },
  ],
  recorridos: [
    {
      id: 'decidir',
      titulo: 'Cómo se decide',
      pasos: [
        {
          pieza: 'objetivo',
          texto: 'Alguien necesita `fisica.o`, y hay que saber si existe y de cuándo es.',
        },
        { pieza: 'dos-puntos', texto: 'Sale de lo que hay a la derecha.' },
        { pieza: 'dependencias/fuente', texto: '¿Es más nuevo que el objeto?' },
        { pieza: 'dependencias/cabecera', texto: '¿Y este?' },
        { pieza: 'receta/tabulador', texto: 'Si alguno lo es, toca ejecutar lo que empieza por tabulador.' },
        { pieza: 'receta/orden', texto: 'Y vuelve a haber un `fisica.o` al día.' },
      ],
    },
  ],
  fuentes: [{ recurso: NINJA, lugar: '«What Ninja Does» y «Dependency Files»' }],
};

export default diseccion;
