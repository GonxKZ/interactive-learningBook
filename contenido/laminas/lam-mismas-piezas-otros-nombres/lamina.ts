import type { Lamina } from '#dominio/anatomia/lamina.ts';

const de = (recurso: string) => (lugar: string) => ({ recurso, lugar });
const hip = de('17-2026-amd-rocm-hip-model');
const cdna = de('17-2024-amd-mi300-cdna3-isa');
const opencl = de('17-2026-khronos-opencl-3-0-spec');
const sycl = de('17-2025-khronos-sycl-2020-spec');
const wgsl = de('17-2026-w3c-wgsl-spec');
const metal = de('17-2025-apple-metal-shading-language-spec');
const vulkan = de('17-2026-khronos-vulkan-compute-spec');

const lamina: Lamina = {
  id: 'lam-mismas-piezas-otros-nombres',
  titulo: 'Un lanzamiento, con los nombres de todos',
  pregunta: '¿Cómo se llama cada pieza cuando se sale de CUDA?',
  omite: [
    'Las GPU que no son de NVIDIA ni de AMD. Las piezas son las mismas, y los tamaños cambian.',
    'La memoria global y las cachés. En todas las bibliotecas hay un búfer que se pide aparte y se pasa al kernel.',
    'OpenMP y OpenACC, donde casi nunca hace falta nombrar las piezas porque las reparte el compilador.',
  ],
  fuentes: [
    hip('§Hierarchical thread model'),
    opencl('págs. 34 a 37'),
    sycl('pág. 36'),
    wgsl('§14.3 y §15.6.3'),
    metal('pág. 153'),
    vulkan('§vkCmdDispatch'),
  ],
  piezas: [
    {
      id: 'todos',
      padre: null,
      nombre: 'Todos los hilos',
      ingles: 'grid',
      categoria: 'ilustracion',
      queEs: 'Lo que se pide de una vez. En CUDA y en HIP es la rejilla.',
      porQue:
        'La GPU reparte los bloques como quiere. Por eso el mismo programa sirve en una grande y en una pequeña.',
      detalle: [
        'En OpenCL es el NDRange, y en SYCL, el `nd_range`. Los dos se cuentan en hilos.',
        'En Vulkan y en WebGPU se cuenta en bloques, y la orden se llama `dispatch`.',
        'Metal deja contarlo de las dos maneras, y lo llama rejilla.',
      ],
      cita: opencl('pág. 34'),
    },
    {
      id: 'bloque',
      padre: 'todos',
      nombre: 'Un bloque',
      ingles: 'thread block',
      categoria: 'ilustracion',
      queEs: 'Los hilos que van a la misma unidad de la GPU y pueden trabajar juntos.',
      porQue: 'Solo se pueden compartir datos deprisa entre hilos que están en el mismo sitio.',
      sinElla: 'Todo lo que se dijeran los hilos tendría que pasar por la memoria global.',
      detalle: [
        'OpenCL y SYCL lo llaman *work-group*. Vulkan y WebGPU, *workgroup*. Metal, *threadgroup*.',
        'En WGSL su tamaño se escribe en el kernel, y en los demás se puede dar al lanzarlo.',
      ],
      cita: wgsl('§12.15'),
    },
    {
      id: 'fila',
      padre: 'bloque',
      nombre: 'Los que van juntos',
      ingles: 'warp',
      categoria: 'implementacion',
      queEs: 'Los hilos que reciben la misma instrucción a la vez.',
      porQue: 'Buscar y descodificar una instrucción cuesta lo mismo para uno que para treinta y dos.',
      detalle: [
        'En CUDA y en HIP se llama warp. Los manuales de AMD dicen *wavefront*, y Metal, *SIMD-group*.',
        'OpenCL, SYCL, Vulkan y WebGPU lo llaman subgrupo.',
        'Es la única pieza cuyo tamaño no elige quien escribe el programa.',
      ],
      termino: 'subgrupo',
      cita: wgsl('§15.6.3'),
    },
    {
      id: 'hilo',
      padre: 'fila',
      nombre: 'Un hilo',
      ingles: 'thread',
      categoria: 'ilustracion',
      queEs: 'Una ejecución del kernel, con sus registros y su número.',
      porQue: 'El número es lo único que lo distingue de los demás, y con él sabe qué dato le toca.',
      detalle: ['OpenCL y SYCL lo llaman *work-item*, y WebGPU y Vulkan, *invocation*.'],
      termino: 'hilo',
      cita: opencl('pág. 34'),
    },
    {
      id: 'memoria',
      padre: 'bloque',
      nombre: 'La memoria del bloque',
      ingles: 'shared memory',
      categoria: 'implementacion',
      queEs: 'Unas decenas de KiB dentro de la GPU que ven todos los hilos del bloque.',
      porQue: 'Está al lado de los hilos y ahorra ir a la memoria global.',
      sinElla: 'Un hilo solo podría pasarles algo a los demás a través de la memoria de la tarjeta.',
      detalle: [
        'Es `__shared__` en CUDA y en HIP, `local` en OpenCL, `var<workgroup>` en WGSL y `threadgroup` en Metal.',
        'En los manuales de AMD es la LDS, *local data share*.',
      ],
      termino: 'memoria-compartida-de-bloque',
      cita: cdna('pág. 14'),
    },
    {
      id: 'barrera',
      padre: 'bloque',
      nombre: 'La barrera',
      ingles: 'barrier',
      categoria: 'norma',
      queEs: 'El sitio del kernel donde cada hilo espera a que lleguen los demás de su bloque.',
      porQue: 'Antes de leer lo que ha escrito otro hay que saber que ya lo ha escrito.',
      sinElla: 'Unos leerían los valores nuevos y otros los viejos, según fuera cada uno de deprisa.',
      detalle: [
        '`__syncthreads()` en CUDA y en HIP, `barrier()` en OpenCL, `group_barrier()` en SYCL, `workgroupBarrier()` en WGSL y `threadgroup_barrier()` en Metal.',
        'En ninguna hay una barrera para todos los bloques. Eso se consigue acabando el kernel y lanzando otro.',
      ],
      termino: 'barrera-de-bloque',
      cita: metal('pág. 215'),
    },
  ],
  relaciones: [
    {
      tipo: 'alimenta',
      desde: 'todos',
      hacia: 'bloque',
      explicacion:
        'La GPU coge bloques de aquí según se le van vaciando los sitios, sin prometer ningún orden.',
      cita: opencl('pág. 35'),
    },
    {
      tipo: 'controla',
      desde: 'fila',
      hacia: 'hilo',
      explicacion: 'La instrucción se elige para la fila, y los hilos que no la necesitan se quedan parados.',
      cita: cdna('pág. 13'),
    },
    {
      tipo: 'necesita',
      desde: 'hilo',
      hacia: 'memoria',
      explicacion: 'Ahí deja lo que tienen que leer los otros de su bloque.',
      cita: cdna('pág. 14'),
    },
    {
      tipo: 'protege',
      desde: 'barrera',
      hacia: 'memoria',
      explicacion: 'Después de pasarla, lo que cada uno escribió antes ya lo ven todos.',
      cita: opencl('pág. 37'),
    },
    {
      tipo: 'espera',
      desde: 'hilo',
      hacia: 'barrera',
      explicacion: 'Cada hilo se para hasta que han llegado los de su bloque.',
      cita: metal('pág. 215'),
    },
  ],
  recorridos: [
    {
      id: 'de-fuera-a-dentro',
      titulo: 'De todos a uno',
      pasos: [
        { pieza: 'todos', texto: 'Se lanza el kernel y se dice cuántos hilos hacen falta.' },
        { pieza: 'bloque', texto: 'Van en bloques, y cada bloque entero cae en una unidad de la GPU.' },
        { pieza: 'memoria', texto: 'Allí tienen una memoria pequeña para ellos.' },
        { pieza: 'barrera', texto: 'Y una manera de esperarse antes de leer lo de otro.' },
        {
          pieza: 'fila',
          texto: 'Dentro del bloque avanzan por filas. De cuántos son las filas no decides tú.',
        },
        { pieza: 'hilo', texto: 'Al final hay un hilo con un número, y el código que has escrito.' },
      ],
    },
  ],
};

export default lamina;
