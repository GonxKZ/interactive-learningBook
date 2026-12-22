import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'fuga-de-memoria',
  nombre: 'fuga de memoria',
  ingles: 'memory leak',
  variantes: ['fuga'],
  necesidad:
    'Un servidor que lleva tres días en marcha ocupa diez veces más que al arrancar y nadie le ha pedido más trabajo. Hace falta un nombre para lo que se ha ido acumulando.',
  definicion:
    'Memoria que un programa ha pedido, que ya no va a usar y que no ha liberado. En el caso más claro no queda ningún puntero que llegue hasta ella, y ya no se podría liberar aunque se quisiera.',
  frontera:
    'La memoria no se pierde para siempre, porque el sistema operativo la recupera cuando el proceso termina. Que un proceso siga ocupando lo mismo después de `free` tampoco es una fuga, si el asignador guarda el sitio para la próxima petición.',
  falsosAmigos: [],
  lenguajes: {
    c: {
      como: 'Un puntero que se pierde sin haber llamado a `free`. Las que más cuesta encontrar están en las salidas por error de una función.',
      codigo: 'p = realloc(p, n);   /* si falla, p es nulo y lo de antes se ha perdido */',
    },
    cpp: {
      como: 'Las mismas, si se usa `new` a mano. Con dos `std::shared_ptr` que se apuntan el uno al otro, la cuenta no llega nunca a cero y tampoco se libera nada.',
    },
    java: {
      como: 'El recolector no puede liberar lo que todavía se alcanza. Una colección `static` en la que se mete y no se saca crece sin parar.',
    },
    python: {
      como: 'Como en Java, por referencias olvidadas en una lista o un diccionario que vive tanto como el programa.',
    },
    rust: {
      como: 'Es raro, y está permitido. Perder memoria no se considera inseguro, y la biblioteca tiene `mem::forget` para hacerlo a propósito.',
    },
    cuda: {
      como: 'Lo que se pide con `cudaMalloc` sigue ocupado hasta `cudaFree` o hasta que termina la aplicación.',
    },
  },
  vecinos: [
    {
      termino: 'memoria-dinamica',
      vinculo: 'presupone',
      explicacion:
        'Las variables estáticas y las automáticas no se fugan, porque nadie tiene que liberarlas.',
    },
  ],
  citas: [
    { recurso: '03-libro-2023-ostep-14-vm-api', lugar: 'pág. 6 y 7' },
    { recurso: '04-libro-2024-modern-c', lugar: '§13.1.2' },
    { recurso: '10-2026-rustonomicon-print', lugar: 'Leaking' },
    { recurso: '17-2026-nvidia-cuda-programming-guide-13-5', lugar: '§2.3.3.1' },
  ],
});
