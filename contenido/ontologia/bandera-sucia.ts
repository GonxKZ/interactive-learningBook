import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'bandera-sucia',
  nombre: 'bandera sucia',
  ingles: 'dirty flag',
  variantes: ['banderas sucias', 'dirty flag', 'dirty bit'],
  necesidad:
    'Algo se calcula a partir de otros datos, y calcularlo es caro. Si se rehace con cada cambio, se tira casi todo el trabajo cuando los cambios vienen seguidos.',
  definicion:
    'Un `bool` guardado al lado de un resultado, que dice si los datos de los que salió han cambiado desde entonces. Se pone al cambiarlos y se mira al pedir el resultado, que solo se rehace si está puesto.',
  frontera:
    'Hay que ponerla en todos los sitios donde cambien los datos, y con uno que se olvide se lee un resultado viejo sin que nada falle. Tampoco quita trabajo si todo cambia una vez y todo se lee una vez.',
  falsosAmigos: [
    {
      palabra: 'dirty read',
      idioma: 'en',
      aclaracion:
        'En las bases de datos es leer lo que otro ha escrito y aún no ha confirmado. No tiene que ver.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Un campo más en el `struct`, y una función que lo mire antes de leer.',
      codigo: 'if (p->sucia) { recalcula(p); p->sucia = 0; }',
    },
    cpp: {
      como: 'Un `bool` y el resultado, privados, y una función que lo da. Si es `const`, los dos son `mutable`.',
      codigo: 'mutable bool sucia_ = true;\nmutable Matriz mundo_;',
    },
    java: { como: 'Swing marca lo que hay que volver a colocar con `invalidate`, y lo coloca más tarde.' },
    python: {
      como: '`functools.cached_property` guarda el resultado, y borrar el atributo hace de bandera.',
    },
    rust: {
      como: 'El resultado se guarda en un `Option`, y dejarlo a `None` hace de bandera.',
      codigo: 'mundo: Option<Matriz>',
    },
    cuda: { como: 'Se usa del lado de la CPU, para no volver a copiar a la GPU lo que no ha cambiado.' },
  },
  vecinos: [
    {
      termino: 'cache',
      vinculo: 'presupone',
      explicacion:
        'El resultado guardado es una copia que se puede quedar vieja, y la bandera dice cuándo lo está.',
    },
    {
      termino: 'evaluacion-perezosa',
      vinculo: 'se-implementa-con',
      explicacion: 'La cuenta se deja para cuando alguien la pida, y si nadie la pide no se hace.',
    },
  ],
  citas: [{ recurso: '15_lib_2014_nystrom_gpp_dirty_flag', lugar: '«The Pattern»' }],
});
