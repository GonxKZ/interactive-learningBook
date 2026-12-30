import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'recolector-de-ciclos',
  nombre: 'recolector de ciclos',
  ingles: 'cycle collector',
  variantes: ['recolectores de ciclos'],
  necesidad:
    'Si dos objetos se apuntan el uno al otro, sus contadores no llegan a cero aunque el programa ya no pueda alcanzarlos. Quien libera memoria contando referencias necesita además algo que busque esos grupos.',
  definicion:
    'Recolector que acompaña a un conteo de referencias y busca grupos de objetos que solo se sostienen entre ellos. El de CPython copia los contadores, resta las referencias que salen de los propios objetos vigilados y descarta los que no se alcanzan desde ninguno que conserve algo.',
  frontera:
    'Los objetos sin ciclos los libera el contador, y a este no le llegan. `gc.disable()` apaga este y deja el otro en marcha. Un recolector de trazado, como los de la JVM, no necesita ninguna pieza aparte, porque para él un ciclo que no se alcanza es basura como cualquier otra.',
  falsosAmigos: [
    {
      palabra: 'garbage collector',
      idioma: 'en',
      aclaracion:
        'En la documentación de Python suele ser solo este, el del módulo `gc`. En la de Java es el que libera toda la memoria.',
    },
  ],
  lenguajes: {
    c: { noExiste: 'La memoria se libera a mano, y los ciclos hay que deshacerlos a mano también.' },
    cpp: {
      noExiste:
        '`std::shared_ptr` cuenta y no busca ciclos. Se evitan poniendo un `std::weak_ptr` en uno de los dos sentidos.',
    },
    java: {
      noExiste: 'Los recolectores de la JVM parten de las raíces y no cuentan, así que no les hace falta.',
    },
    python: {
      como: 'CPython lo pone en marcha solo, según cuántos objetos se han creado de más. El módulo `gc` permite llamarlo, apagarlo y ver a quién sigue.',
      codigo: 'import gc\na = []\na.append(a)\ndel a\ngc.collect()   # se lleva la lista',
    },
    rust: {
      noExiste:
        '`Rc` y `Arc` cuentan y no buscan ciclos. Un ciclo hecho con ellos se queda en memoria, y se evita con `Weak`.',
    },
    cuda: { noExiste: 'En el código de la GPU no hay conteo de referencias ni recolector.' },
  },
  vecinos: [
    {
      termino: 'conteo-de-referencias',
      vinculo: 'presupone',
      explicacion: 'Recoge lo que el conteo no puede ver.',
    },
    {
      termino: 'recoleccion-de-basura',
      vinculo: 'es-un',
      explicacion: 'Es una manera de hacerla, pensada para trabajar junto a un contador.',
    },
  ],
  citas: [
    { recurso: '09-2026-cpython-garbage-collector', lugar: '«Identifying reference cycles»' },
    { recurso: '09-2026-python-library-gc', lugar: 'introducción' },
  ],
});
