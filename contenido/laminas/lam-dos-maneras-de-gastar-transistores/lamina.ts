import type { Lamina } from '#dominio/anatomia/lamina.ts';

const amd = (lugar: string) => ({ recurso: 'amd-2023-sog-zen4-57647', lugar });
const ada = (lugar: string) => ({ recurso: '17-2022-nvidia-ada-lovelace-whitepaper', lugar });
const guia = (lugar: string) => ({ recurso: '17-2026-nvidia-cuda-programming-guide-13-5', lugar });

const lamina: Lamina = {
  id: 'lam-dos-maneras-de-gastar-transistores',
  titulo: 'Un núcleo de la CPU y un SM de la GPU',
  pregunta: '¿En qué se gasta el sitio de cada chip?',
  omite: [
    'Las proporciones. Ni AMD ni NVIDIA publican cuánto ocupa cada parte, y las superficies de este dibujo son una ilustración.',
    'La L3 de la CPU, 16 MB para los ocho núcleos, y la L2 de la GPU, 32 MB para los 36 SM.',
    'Que el SM está partido en cuatro, cada parte con su planificador y su cuarto de los registros.',
  ],
  fuentes: [amd('§2.7, §2.10 a §2.12'), ada('págs. 8 a 11'), guia('§1.1.2 y figura 1')],
  piezas: [
    {
      id: 'nucleo',
      padre: null,
      nombre: 'Un núcleo Zen 4',
      categoria: 'implementacion',
      queEs: 'Uno de los ocho de la CPU de este portátil. Atiende a dos hilos.',
      porQue: 'Está hecho para que lo que ejecuta cada hilo acabe cuanto antes.',
    },
    {
      id: 'nucleo/adivinar',
      padre: 'nucleo',
      nombre: 'El predictor de saltos',
      categoria: 'implementacion',
      queEs: 'Adivina por dónde seguirá el programa antes de saberlo.',
      porQue: 'Sin él habría que esperar en cada `if`.',
      capitulo: 'prediccion-de-saltos',
    },
    {
      id: 'nucleo/reordenar',
      padre: 'nucleo',
      nombre: 'La ventana de fuera de orden',
      categoria: 'implementacion',
      queEs: 'Tiene en marcha hasta 320 operaciones y ejecuta la que ya puede, aunque no le toque.',
      porQue: 'Encuentra trabajo dentro del mismo hilo mientras llega un dato.',
      cifras: [
        {
          nombre: 'Operaciones en marcha',
          valor: '320',
          categoria: 'implementacion',
          cita: amd('§2.10.3, pp. 33 y 34'),
        },
      ],
      capitulo: 'fuera-de-orden',
    },
    {
      id: 'nucleo/cuentas',
      padre: 'nucleo',
      nombre: 'Las unidades que calculan',
      categoria: 'implementacion',
      queEs: 'Dieciséis multiplicaciones con suma por ciclo, de números de 32 bits.',
      porQue: 'Son pocas para el sitio que ocupa lo demás.',
      cifras: [
        {
          nombre: 'Por ciclo',
          valor: '16',
          categoria: 'implementacion',
          cita: amd('§2.11.1, p. 36'),
        },
      ],
      capitulo: 'simd',
    },
    {
      id: 'nucleo/cache',
      padre: 'nucleo',
      nombre: 'Las cachés del núcleo',
      categoria: 'implementacion',
      queEs: '32 KB de L1 para datos y 1 MB de L2.',
      porQue: 'Medio mega para cada hilo. Casi todo lo que pide está cerca.',
      capitulo: 'jerarquia-de-caches',
    },
    {
      id: 'sm',
      padre: null,
      nombre: 'Un SM de Ada',
      categoria: 'implementacion',
      queEs: 'Uno de los 36 de la GPU de este portátil. Atiende a 1536 hilos.',
      porQue: 'Está hecho para que entre todos acaben cuanto antes, tarde lo que tarde cada uno.',
      termino: 'computacion-orientada-a-caudal',
    },
    {
      id: 'sm/planificador',
      padre: 'sm',
      nombre: 'Los planificadores',
      categoria: 'implementacion',
      queEs: 'Cuatro. En cada ciclo, cada uno elige un grupo de 32 hilos que tenga su dato.',
      porQue: 'Buscan trabajo en otro hilo, y así no hace falta reordenar ni adivinar.',
      termino: 'multihilo-de-grano-fino',
    },
    {
      id: 'sm/registros',
      padre: 'sm',
      nombre: 'Los registros',
      categoria: 'implementacion',
      queEs: '256 KB, con los de los 1536 hilos a la vez.',
      porQue: 'Aquí esperan los que no tienen su dato. Cambiar de unos a otros no cuesta nada.',
      cifras: [
        {
          nombre: 'Tamaño',
          valor: '256 KB',
          categoria: 'implementacion',
          cita: ada('pág. 10'),
        },
      ],
      capitulo: 'registros-de-gpu',
    },
    {
      id: 'sm/cuentas',
      padre: 'sm',
      nombre: 'Las unidades que calculan',
      categoria: 'implementacion',
      queEs: '128 multiplicaciones con suma por ciclo.',
      porQue: 'Ocho veces las de un núcleo de la CPU, y hay 36 SM.',
      cifras: [
        {
          nombre: 'Por ciclo',
          valor: '128',
          categoria: 'implementacion',
          cita: ada('pág. 10'),
        },
      ],
      capitulo: 'simt',
    },
    {
      id: 'sm/cache',
      padre: 'sm',
      nombre: 'La L1 y la memoria compartida',
      categoria: 'implementacion',
      queEs: '128 KB para todos.',
      porQue:
        'Con los 1536 hilos dentro salen 85 bytes para cada uno. No puede guardar lo que va a usar un hilo.',
      cifras: [
        {
          nombre: 'Tamaño',
          valor: '128 KB',
          categoria: 'implementacion',
          cita: ada('pág. 8'),
        },
      ],
      capitulo: 'memoria-global-de-gpu',
    },
  ],
  relaciones: [
    {
      tipo: 'compite',
      desde: 'nucleo',
      hacia: 'sm',
      explicacion: 'Los dos se hacen con los mismos transistores, y cada uno los gasta en otra cosa.',
    },
    {
      tipo: 'alimenta',
      desde: 'nucleo/adivinar',
      hacia: 'nucleo/reordenar',
      explicacion: 'Le da instrucciones que aún no se sabe si harán falta.',
    },
    {
      tipo: 'alimenta',
      desde: 'nucleo/reordenar',
      hacia: 'nucleo/cuentas',
      explicacion: 'Les manda las que ya tienen sus datos.',
    },
    {
      tipo: 'alimenta',
      desde: 'nucleo/cache',
      hacia: 'nucleo/reordenar',
      explicacion: 'Cuanto antes llega el dato, menos hay que buscar.',
    },
    {
      tipo: 'alimenta',
      desde: 'sm/registros',
      hacia: 'sm/cuentas',
      explicacion: 'Los datos del hilo elegido ya están dentro.',
    },
    {
      tipo: 'controla',
      desde: 'sm/planificador',
      hacia: 'sm/registros',
      explicacion: 'Decide los de quién se leen en este ciclo.',
    },
    {
      tipo: 'alimenta',
      desde: 'sm/cache',
      hacia: 'sm/registros',
      explicacion: 'El dato que llega va al registro del hilo que lo pidió.',
    },
    {
      tipo: 'equivale',
      desde: 'sm/planificador',
      hacia: 'nucleo/reordenar',
      explicacion: 'Hacen el mismo papel, que es encontrar algo que hacer mientras se espera.',
    },
  ],
  recorridos: [
    {
      id: 'un-dato-que-tarda',
      titulo: 'Qué hace cada uno cuando falta un dato',
      pasos: [
        { pieza: 'nucleo/cache', texto: 'En la CPU, lo normal es que esté aquí y no falte.' },
        {
          pieza: 'nucleo/reordenar',
          texto: 'Si falta, busca más adelante en el mismo hilo algo que no lo necesite.',
        },
        { pieza: 'sm/cache', texto: 'En la GPU falta a menudo, porque a cada hilo le toca muy poco.' },
        { pieza: 'sm/registros', texto: 'El hilo se queda aquí, con todo lo suyo.' },
        { pieza: 'sm/planificador', texto: 'Y en el ciclo siguiente se ejecuta otro.' },
      ],
    },
  ],
};

export default lamina;
