import { definirTermino } from '#dominio/ontologia/termino.ts';

const DENNING = '03-paper-1968-denning-ws-1968';

export default definirTermino({
  id: 'conjunto-de-trabajo',
  nombre: 'conjunto de trabajo',
  ingles: 'working set',
  variantes: ['working set', 'conjuntos de trabajo'],
  necesidad:
    'Un programa puede tener cientos de megabytes y estar usando dos. Para repartir la memoria entre varios hace falta saber cuánto usa cada uno de verdad en este momento, y el tamaño del programa no lo dice.',
  definicion:
    'Conjunto de [[pagina|páginas]] que un proceso ha usado durante los últimos τ instantes de su propio tiempo de ejecución. Se escribe W(t, τ), y su tamaño dice cuántos marcos necesita el proceso para avanzar sin fallar a cada paso.',
  frontera:
    'Depende de la ventana τ que se elija y cambia con el tiempo. La memoria que el proceso tiene ahora en la RAM puede ser mayor, si guarda páginas que ya no usa, o menor, si le han quitado algunas que sí.',
  falsosAmigos: [
    {
      palabra: 'working set',
      idioma: 'en',
      aclaracion:
        'El administrador de tareas de Windows llama así a la memoria residente del proceso, que es otra cosa. En los cálculos de rendimiento se usa a veces para «todos los datos que toca el programa», sin ventana de tiempo.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'memoria-residente',
      vinculo: 'se-distingue-de',
      explicacion:
        'La residente es la que está en la RAM. El conjunto de trabajo es la que se está usando. Cuando la segunda es mayor, hay hiperpaginación.',
    },
    {
      termino: 'hiperpaginacion',
      vinculo: 'se-distingue-de',
      explicacion: 'Es lo que pasa cuando los conjuntos de trabajo de todos los procesos no caben a la vez.',
    },
  ],
  citas: [{ recurso: DENNING, lugar: 'p. 326' }],
});
