import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const PTX = '17-2026-nvidia-ptx-isa-9-5';
const manual = (lugar: string) => ({ recurso: PTX, lugar });

/** El paso `ptx` de `ejemplos/de-cuda-a-sass/avanza`, con espacios en lugar de tabuladores. */
const texto = `.version 9.4
.target sm_89
.address_size 64
.visible .entry _Z6avanzaPfPKfif(
    .param .u64 _Z6avanzaPfPKfif_param_0,
    .param .u64 _Z6avanzaPfPKfif_param_1,
    .param .u32 _Z6avanzaPfPKfif_param_2,
    .param .f32 _Z6avanzaPfPKfif_param_3
)
{
    .reg .pred %p<2>;
    .reg .f32 %f<5>;
    .reg .b32 %r<6>;
    .reg .b64 %rd<8>;
    ld.param.u64 %rd1, [_Z6avanzaPfPKfif_param_0];
    ld.param.u64 %rd2, [_Z6avanzaPfPKfif_param_1];
    ld.param.u32 %r2, [_Z6avanzaPfPKfif_param_2];
    ld.param.f32 %f1, [_Z6avanzaPfPKfif_param_3];
    mov.u32 %r3, %ctaid.x;
    mov.u32 %r4, %ntid.x;
    mov.u32 %r5, %tid.x;
    mad.lo.s32 %r1, %r3, %r4, %r5;
    setp.ge.s32 %p1, %r1, %r2;
    @%p1 bra $L__BB0_2;
    cvta.to.global.u64 %rd3, %rd2;
    mul.wide.s32 %rd4, %r1, 4;
    add.s64 %rd5, %rd3, %rd4;
    ld.global.f32 %f2, [%rd5];
    cvta.to.global.u64 %rd6, %rd1;
    add.s64 %rd7, %rd6, %rd4;
    ld.global.f32 %f3, [%rd7];
    fma.rn.f32 %f4, %f2, %f1, %f3;
    st.global.f32 [%rd7], %f4;
$L__BB0_2:
    ret;
}
`;

const lineas = texto.split('\n');

/** Líneas enteras, sin el margen, desde la primera hasta la última. */
const desde = (linea: number, lineaFinal = linea) => ({
  linea,
  columna: (lineas[linea - 1] ?? '').search(/\S/u) + 1,
  lineaFinal,
  columnaFinal: (lineas[lineaFinal - 1] ?? '').length + 1,
});

/** El trozo de una línea que dice exactamente eso. */
const trozo = (linea: number, que: string) => {
  const columna = (lineas[linea - 1] ?? '').indexOf(que) + 1;
  return { linea, columna, lineaFinal: linea, columnaFinal: columna + que.length };
};

const diseccion: Diseccion = {
  id: 'dis-avanza-en-ptx',
  titulo: 'El kernel `avanza`, en PTX',
  pregunta: '¿Qué parte del kernel de C++ hay en cada línea?',
  gramatica: 'asm',
  texto,
  seLee:
    'Es PTX 9.4, para una GPU como la 8.9, con direcciones de 64 bits. El kernel recibe dos direcciones, un entero y un decimal. Calcula el número de partícula y, si se pasa, termina. Si no, lee la velocidad y la posición, multiplica y suma en una sola operación, y escribe la posición nueva.',
  tramos: {
    cabecera: [desde(1), desde(2), desde(3)],
    'cabecera/version': [trozo(1, '9.4')],
    'cabecera/destino': [trozo(2, 'sm_89')],
    entrada: [desde(4)],
    'entrada/nombre': [trozo(4, '_Z6avanzaPfPKfif')],
    parametros: [desde(5), desde(6), desde(7), desde(8)],
    registros: [desde(11), desde(12), desde(13), desde(14)],
    'registros/predicados': [trozo(11, '.pred')],
    'registros/cuantos': [trozo(13, '%r<6>')],
    traer: [desde(15), desde(16), desde(17), desde(18)],
    indice: [desde(19), desde(20), desde(21), desde(22)],
    'indice/especiales': [trozo(19, '%ctaid.x'), trozo(20, '%ntid.x'), trozo(21, '%tid.x')],
    'indice/cuenta': [trozo(22, 'mad.lo.s32')],
    guarda: [desde(23), desde(24)],
    'guarda/pregunta': [trozo(23, 'setp.ge.s32')],
    'guarda/salto': [trozo(24, '@%p1')],
    direcciones: [desde(25), desde(26), desde(27), desde(29), desde(30)],
    'direcciones/espacio': [trozo(25, 'cvta.to.global.u64'), trozo(29, 'cvta.to.global.u64')],
    memoria: [desde(28), desde(31), desde(33)],
    calcular: [desde(32)],
    'calcular/redondeo': [trozo(32, '.rn')],
    fin: [desde(34), desde(35)],
  },
  piezas: [
    {
      id: 'cabecera',
      padre: null,
      nombre: 'La cabecera',
      categoria: 'norma',
      queEs: 'Las tres líneas con las que empieza todo archivo PTX.',
      porQue: 'Quien lo vaya a traducir tiene que saber antes que nada si entiende este archivo.',
      sinElla: 'Un controlador antiguo se pondría a leer instrucciones que no conoce.',
      cita: manual('§11.1, págs. 919 a 921'),
    },
    {
      id: 'cabecera/version',
      padre: 'cabecera',
      nombre: 'La versión del lenguaje',
      categoria: 'norma',
      queEs: 'Hace falta un traductor que conozca PTX 9.4 o una versión posterior.',
      porQue:
        'Cada versión de CUDA añade cosas a PTX. nvcc pone siempre la suya, aunque el kernel no use nada nuevo.',
      sinElla: 'No se sabría que el controlador es demasiado viejo.',
      detalle: ['Es el número que no le gustaba al controlador al principio del capítulo.'],
      cita: manual('§11.1.1, págs. 919 y 920'),
    },
    {
      id: 'cabecera/destino',
      padre: 'cabecera',
      nombre: 'La arquitectura virtual',
      categoria: 'norma',
      queEs: 'Lo que el código espera de la GPU. Aquí, lo mismo que tiene una 8.9.',
      porQue: '`ptxas` comprueba con esto que no se use nada que la tarjeta no tenga.',
      sinElla: 'Una instrucción de Hopper llegaría hasta una tarjeta que no la conoce.',
      detalle: ['Pone `sm_89`, y significa `compute_89`. El manual admite las dos maneras de escribirlo.'],
      termino: 'arquitectura-virtual',
      cita: manual('§11.1.2, págs. 920 y 924'),
    },
    {
      id: 'entrada',
      padre: null,
      nombre: 'La entrada',
      categoria: 'norma',
      queEs: '`.entry` quiere decir que se puede lanzar desde fuera. Una función normal llevaría `.func`.',
      porQue: 'Es en lo que se convierte `__global__`.',
      sinElla: 'La CPU no tendría a qué llamar.',
      cita: manual('§11.3.1, pág. 929'),
    },
    {
      id: 'entrada/nombre',
      padre: 'entrada',
      nombre: 'El nombre',
      categoria: 'abi',
      queEs: '`avanza`, con los tipos de sus parámetros apuntados detrás.',
      porQue:
        'En C++ puede haber varias funciones con el mismo nombre, y el enlazador necesita distinguirlas.',
      sinElla: 'Dos `avanza` con parámetros distintos chocarían.',
    },
    {
      id: 'parametros',
      padre: null,
      nombre: 'Los parámetros',
      categoria: 'norma',
      queEs: 'Dos direcciones de 64 bits, un entero de 32 y un `float`. Son `x`, `v`, `n` y `dt`.',
      porQue: 'Llegan en un espacio propio, `.param`, que llena quien lanza el kernel.',
      sinElla: 'El kernel no sabría dónde están las partículas.',
    },
    {
      id: 'registros',
      padre: null,
      nombre: 'Los registros virtuales',
      categoria: 'norma',
      queEs: 'Los nombres que se van a usar, separados por tipo.',
      porQue: 'Son todos los que haga falta. Repartirlos entre los registros de verdad le toca a `ptxas`.',
      sinElla: '`cicc` tendría que saber cuántos registros tiene la GPU.',
      termino: 'registro-virtual',
    },
    {
      id: 'registros/predicados',
      padre: 'registros',
      nombre: 'Predicados',
      categoria: 'norma',
      queEs: 'Registros de un solo bit, para guardar un sí o un no.',
      porQue: 'De ellos dependen los saltos y las instrucciones que solo se ejecutan a veces.',
    },
    {
      id: 'registros/cuantos',
      padre: 'registros',
      nombre: 'Seis de golpe',
      categoria: 'norma',
      queEs: 'Declara `%r0`, `%r1` y así hasta `%r5`.',
      porQue: 'El número va entre ángulos para no escribirlos de uno en uno. El `%r0` no lo usa nadie.',
    },
    {
      id: 'traer',
      padre: null,
      nombre: 'Coger los parámetros',
      categoria: 'norma',
      queEs: '`ld` es leer, `.param` dice de qué memoria, y lo último, de qué tipo es.',
      porQue: 'En PTX se opera con registros. Lo que está en una memoria hay que traerlo antes.',
      sinElla: 'Las cuentas no tendrían con qué trabajar.',
    },
    {
      id: 'indice',
      padre: null,
      nombre: 'Qué partícula me toca',
      categoria: 'norma',
      queEs: '`blockIdx.x * blockDim.x + threadIdx.x`, en cuatro líneas.',
      porQue: 'Todos los hilos ejecutan lo mismo, y con esto cada uno trabaja en un sitio.',
      sinElla: 'Los mil moverían la misma partícula.',
    },
    {
      id: 'indice/especiales',
      padre: 'indice',
      nombre: 'Registros especiales',
      categoria: 'norma',
      queEs: 'El número de bloque, los hilos que tiene un bloque y el número de hilo.',
      porQue: 'Los pone la tarjeta al arrancar cada hilo. En PTX, a un bloque se le llama CTA.',
      cita: manual('§10.1 a §10.6, págs. 884 a 888'),
    },
    {
      id: 'indice/cuenta',
      padre: 'indice',
      nombre: 'Multiplicar y sumar',
      categoria: 'norma',
      queEs: 'Multiplica dos números, se queda con los 32 bits de abajo y suma el tercero.',
      porQue: 'Son las dos operaciones del índice en una sola instrucción.',
    },
    {
      id: 'guarda',
      padre: null,
      nombre: 'El `if`',
      categoria: 'norma',
      queEs: '`if (i < n)`, escrito al revés. Si `i` es mayor o igual que `n`, salta al final.',
      porQue: 'Con cuatro bloques de 256 hay 1024 hilos y solo 1000 partículas.',
      sinElla: 'Los últimos 24 hilos escribirían fuera del array.',
    },
    {
      id: 'guarda/pregunta',
      padre: 'guarda',
      nombre: 'Comparar',
      categoria: 'norma',
      queEs: 'Guarda en el predicado `%p1` si `%r1` es mayor o igual que `%r2`.',
      porQue: 'La comparación y el salto son dos instrucciones aparte, y el predicado es lo que las une.',
    },
    {
      id: 'guarda/salto',
      padre: 'guarda',
      nombre: 'Solo si es verdad',
      categoria: 'norma',
      queEs: 'La instrucción que va detrás se ejecuta si `%p1` es verdadero.',
      porQue: 'Se puede poner delante de casi cualquier instrucción, no solo de un salto.',
    },
    {
      id: 'direcciones',
      padre: null,
      nombre: 'Dónde está mi partícula',
      categoria: 'norma',
      queEs: 'Multiplica el índice por 4, que son los bytes de un `float`, y lo suma a cada dirección.',
      porQue: 'En PTX no se escribe `v[i]`. Hay que calcular la dirección.',
      sinElla: 'Se leería siempre la primera partícula.',
    },
    {
      id: 'direcciones/espacio',
      padre: 'direcciones',
      nombre: 'De genérica a global',
      categoria: 'norma',
      queEs:
        'Cambia una dirección que puede ser de cualquier memoria por la misma dirección de la memoria global.',
      porQue:
        '`cicc` sabe que los punteros que recibe un kernel son de la global, y con eso las lecturas pueden ser `ld.global`.',
      termino: 'espacio-de-estado',
    },
    {
      id: 'memoria',
      padre: null,
      nombre: 'Leer y escribir',
      categoria: 'norma',
      queEs: 'Lee la velocidad, después la posición, y al final escribe la posición nueva.',
      porQue: 'Son los tres accesos de `x[i] += v[i] * dt`.',
      sinElla: 'El kernel no dejaría nada hecho.',
    },
    {
      id: 'calcular',
      padre: null,
      nombre: 'La cuenta',
      categoria: 'norma',
      queEs: 'Velocidad por tiempo, más la posición, redondeando una sola vez.',
      porQue:
        'La multiplicación y la suma de C++ se han juntado. Lo permite la opción `-fmad`, que `nvcc` trae puesta.',
      sinElla: 'Serían dos instrucciones y dos redondeos.',
      termino: 'fma',
    },
    {
      id: 'calcular/redondeo',
      padre: 'calcular',
      nombre: '`.rn`',
      categoria: 'norma',
      queEs: 'Redondear al más cercano.',
      porQue: 'En PTX el redondeo va escrito en cada instrucción.',
    },
    {
      id: 'fin',
      padre: null,
      nombre: 'El final',
      categoria: 'norma',
      queEs: 'La etiqueta a la que salta quien se pasa, y el `ret` por el que salen todos.',
      porQue: 'El salto necesita un sitio con nombre.',
      sinElla: 'El `if` no tendría a dónde ir.',
    },
  ],
  relaciones: [
    {
      tipo: 'describe',
      desde: 'cabecera/version',
      hacia: 'cabecera/destino',
      explicacion: 'El número dice cómo hay que leer el archivo, y el destino, qué puede haber en él.',
    },
    {
      tipo: 'controla',
      desde: 'cabecera/destino',
      hacia: 'memoria',
      explicacion: 'Con `sm_89` se sabe qué lecturas y escrituras están permitidas.',
    },
    {
      tipo: 'describe',
      desde: 'entrada/nombre',
      hacia: 'parametros',
      explicacion: 'Las letras del final son los tipos, en el mismo orden.',
    },
    {
      tipo: 'describe',
      desde: 'registros/cuantos',
      hacia: 'indice',
      explicacion: '`%r1` a `%r5` son estos.',
    },
    {
      tipo: 'alimenta',
      desde: 'indice/especiales',
      hacia: 'indice/cuenta',
      explicacion: 'Son los tres números de la cuenta.',
    },
    {
      tipo: 'alimenta',
      desde: 'indice/cuenta',
      hacia: 'guarda/pregunta',
      explicacion: 'El resultado queda en `%r1`.',
    },
    {
      tipo: 'alimenta',
      desde: 'guarda/pregunta',
      hacia: 'registros/predicados',
      explicacion: 'El sí o el no se guarda en `%p1`.',
    },
    {
      tipo: 'controla',
      desde: 'registros/predicados',
      hacia: 'guarda/salto',
      explicacion: 'Solo se salta si es verdadero.',
    },
    {
      tipo: 'transforma',
      desde: 'direcciones/espacio',
      hacia: 'direcciones',
      explicacion: 'La dirección que sale ya es de la memoria global, y a ella se le suma lo demás.',
    },
    {
      tipo: 'controla',
      desde: 'calcular/redondeo',
      hacia: 'calcular',
      explicacion: 'Dice cómo se redondea el resultado.',
    },
    {
      tipo: 'controla',
      desde: 'cabecera',
      hacia: 'entrada',
      explicacion: 'Si no se entiende la cabecera, lo demás no se lee.',
    },
    { tipo: 'alimenta', desde: 'parametros', hacia: 'traer', explicacion: 'De ahí se leen.' },
    {
      tipo: 'describe',
      desde: 'registros',
      hacia: 'traer',
      explicacion: 'Cada resultado va a uno de los registros declarados.',
    },
    { tipo: 'alimenta', desde: 'indice', hacia: 'guarda', explicacion: 'Se compara `i` con `n`.' },
    { tipo: 'alimenta', desde: 'traer', hacia: 'guarda', explicacion: 'De aquí sale `n`.' },
    {
      tipo: 'alimenta',
      desde: 'indice',
      hacia: 'direcciones',
      explicacion: 'El índice, multiplicado por 4.',
    },
    {
      tipo: 'alimenta',
      desde: 'direcciones',
      hacia: 'memoria',
      explicacion: 'Dicen dónde leer y dónde escribir.',
    },
    { tipo: 'alimenta', desde: 'memoria', hacia: 'calcular', explicacion: 'La velocidad y la posición.' },
    { tipo: 'controla', desde: 'guarda', hacia: 'fin', explicacion: 'Quien se pasa va directo al final.' },
  ],
  recorridos: [
    {
      id: 'del-indice-a-la-escritura',
      titulo: 'Lo que hace un hilo',
      pasos: [
        { pieza: 'traer', texto: 'Coge los cuatro parámetros.' },
        { pieza: 'indice', texto: 'Calcula qué partícula le toca.' },
        { pieza: 'guarda', texto: 'Si no le toca ninguna, se va.' },
        { pieza: 'direcciones', texto: 'Calcula dónde están su velocidad y su posición.' },
        { pieza: 'memoria', texto: 'Las lee, y al final escribirá la posición nueva.' },
        { pieza: 'calcular', texto: 'En medio, una sola cuenta.' },
      ],
    },
  ],
  fuentes: [manual('§5.1, §11.1 y §11.3.1, págs. 35, 919 a 924 y 929')],
};

export default diseccion;
