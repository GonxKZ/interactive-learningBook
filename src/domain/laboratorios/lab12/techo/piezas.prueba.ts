/** Lo que se ve al señalar cada pieza de la mesa del tejado. */
import { describe, expect, it } from 'vitest';
import { CORRER, cambiar, ficha, hacer, inicio, piezas } from './_pruebas/historia.ts';

describe('las piezas', () => {
  it('antes de correr', () => {
    expect(piezas(inicio({ cuentas: 8 })).map(ficha)).toEqual([
      'programa | suelta | El programa | 8 FMA con cada `float`, desde la memoria de la tarjeta | FLOP por byte de la memoria: 4; FLOP por byte de la L2: 4; FLOP por byte de la L1: 4 | ',
      'mando-nombre | programa | Qué programa | 8 FMA con cada `float`, desde la memoria de la tarjeta |  | ',
      'mando-cuentas | programa | Instrucciones con cada número | 8 |  | ',
      'mando-operacion | programa | Instrucción | FMA |  | ',
      'mando-precision | programa | Tipo de los números | `float` |  | ',
      'mando-sitio | programa | Dónde caben los datos | Solo en la memoria |  | ',
      'techo-memoria | suelta | El techo de la memoria | 400 GFLOP/s | Da como mucho: 100 GB/s | controla programa: Es el más bajo de sus techos.',
      'techo-l2 | suelta | El techo de la L2 | 3,20 TFLOP/s | Da como mucho: 800 GB/s | ',
      'techo-l1 | suelta | El techo de la L1 | 16,0 TFLOP/s | Da como mucho: 4,00 TB/s | ',
      'techo-unidades | suelta | El techo de las unidades | 8,00 TFLOP/s | Da como mucho: 8,00 TFLOP/s | ',
      'grafico | suelta | El tejado | 0 programas |  | ',
    ]);
  });

  it('después de correr contra la memoria', () => {
    expect(piezas(hacer(inicio({ cuentas: 8 }), CORRER).estado).map(ficha)).toEqual([
      'programa | suelta | El programa | 8 FMA con cada `float`, desde la memoria de la tarjeta | FLOP por byte de la memoria: 4; FLOP por byte de la L2: 4; FLOP por byte de la L1: 4 | espera techo-memoria: Es el techo contra el que choca. Subir los demás no lo haría ir más deprisa.',
      'mando-nombre | programa | Qué programa | 8 FMA con cada `float`, desde la memoria de la tarjeta |  | ',
      'mando-cuentas | programa | Instrucciones con cada número | 8 |  | ',
      'mando-operacion | programa | Instrucción | FMA |  | ',
      'mando-precision | programa | Tipo de los números | `float` |  | ',
      'mando-sitio | programa | Dónde caben los datos | Solo en la memoria |  | ',
      'techo-memoria | suelta | El techo de la memoria | 400 GFLOP/s | Da como mucho: 100 GB/s; Trabaja: 50 % del tiempo | controla programa: Es el más bajo de sus techos.',
      'techo-l2 | suelta | El techo de la L2 | 3,20 TFLOP/s | Da como mucho: 800 GB/s; Trabaja: 6 % del tiempo | ',
      'techo-l1 | suelta | El techo de la L1 | 16,0 TFLOP/s | Da como mucho: 4,00 TB/s; Trabaja: 1 % del tiempo | ',
      'techo-unidades | suelta | El techo de las unidades | 8,00 TFLOP/s | Da como mucho: 8,00 TFLOP/s; Trabaja: 3 % del tiempo | ',
      'grafico | suelta | El tejado | 1 programa |  | ',
      'punto-cuentas-float-fma-8-memoria | grafico | 8 FMA con cada `float`, desde la memoria de la tarjeta | 200 GFLOP/s | Del techo más bajo: 50 %; Lee de la memoria: 50,0 GB/s | espera techo-memoria: El recurso que no da más de sí mientras corre este programa.',
    ]);
  });

  it('con dos programas vistos y contra las unidades', () => {
    expect(
      piezas(
        hacer(
          inicio({ sitio: 'l1', precision: 'double' }),
          CORRER,
          cambiar({ mando: 'operacion', a: 'suma' }),
          CORRER,
        ).estado,
      ).map(ficha),
    ).toEqual([
      'programa | suelta | El programa | 1 suma con cada `double`, desde la L1 de cada SM | FLOP por byte de la L1: 0,13 | espera techo-unidades: Es el techo contra el que choca. Subir los demás no lo haría ir más deprisa.',
      'mando-nombre | programa | Qué programa | 1 suma con cada `double`, desde la L1 de cada SM |  | ',
      'mando-cuentas | programa | Instrucciones con cada número | 1 |  | ',
      'mando-operacion | programa | Instrucción | Suma |  | ',
      'mando-precision | programa | Tipo de los números | `double` |  | ',
      'mando-sitio | programa | Dónde caben los datos | En la L1 |  | ',
      'techo-memoria | suelta | El techo de la memoria | Este programa no lo usa | Da como mucho: 100 GB/s | ',
      'techo-l2 | suelta | El techo de la L2 | Este programa no lo usa | Da como mucho: 800 GB/s | ',
      'techo-l1 | suelta | El techo de la L1 | 500 GFLOP/s | Da como mucho: 4,00 TB/s; Trabaja: 5 % del tiempo | ',
      'techo-unidades | suelta | El techo de las unidades | 50,0 GFLOP/s | Da como mucho: 50,0 GFLOP/s; Trabaja: 50 % del tiempo | controla programa: Es el más bajo de sus techos.',
      'grafico | suelta | El tejado | 2 programas |  | ',
      'punto-cuentas-double-fma-1-l1 | grafico | 1 FMA con cada `double`, desde la L1 de cada SM | 50,0 GFLOP/s | Del techo más bajo: 50 % | espera techo-unidades: El recurso que no da más de sí mientras corre este programa.',
      'punto-cuentas-double-suma-1-l1 | grafico | 1 suma con cada `double`, desde la L1 de cada SM | 25,0 GFLOP/s | Del techo más bajo: 50 % | espera techo-unidades: El recurso que no da más de sí mientras corre este programa.',
    ]);
  });

  it('copiando', () => {
    expect(piezas(hacer(inicio({ nombre: 'copia' }), CORRER).estado).map(ficha)).toEqual([
      'programa | suelta | El programa | Copiar un arreglo |  | espera techo-memoria: Es el techo contra el que choca. Subir los demás no lo haría ir más deprisa.',
      'mando-nombre | programa | Qué programa | Copiar un arreglo |  | ',
      'techo-memoria | suelta | El techo de la memoria | 100 GB/s | Da como mucho: 100 GB/s; Trabaja: 50 % del tiempo | controla programa: Es el más bajo de sus techos.',
      'techo-l2 | suelta | El techo de la L2 | 800 GB/s | Da como mucho: 800 GB/s; Trabaja: 6 % del tiempo | ',
      'techo-l1 | suelta | El techo de la L1 | 4,00 TB/s | Da como mucho: 4,00 TB/s; Trabaja: 1 % del tiempo | ',
      'techo-unidades | suelta | El techo de las unidades | Este programa no lo usa | Da como mucho: 8,00 TFLOP/s | ',
      'grafico | suelta | El tejado | 1 programa |  | ',
      'punto-copia | grafico | Copiar un arreglo | 50,0 GB/s | Del techo más bajo: 50 % | espera techo-memoria: El recurso que no da más de sí mientras corre este programa.',
    ]);
  });

  it('multiplicando matrices', () => {
    expect(
      piezas(hacer(inicio({ nombre: 'matriz-matriz', orden: 'filas' }), CORRER).estado).map(ficha),
    ).toEqual([
      'programa | suelta | El programa | Matriz por matriz, con teselas de 16 × 16 | FLOP por byte de la memoria: 8,0; FLOP por byte de la L2: 4; FLOP por byte de la L1: 0,25 | espera techo-l1: Es el techo contra el que choca. Subir los demás no lo haría ir más deprisa.',
      'mando-nombre | programa | Qué programa | Matriz por matriz, con teselas de 16 × 16 |  | ',
      'mando-tesela | programa | Lado de la tesela | 16 |  | ',
      'mando-orden | programa | Qué teselas van a la vez | Teselas de una fila |  | ',
      'techo-memoria | suelta | El techo de la memoria | 796 GFLOP/s | Da como mucho: 100 GB/s; Trabaja: 31 % del tiempo | ',
      'techo-l2 | suelta | El techo de la L2 | 3,20 TFLOP/s | Da como mucho: 800 GB/s; Trabaja: 8 % del tiempo | ',
      'techo-l1 | suelta | El techo de la L1 | 500 GFLOP/s | Da como mucho: 2,00 TB/s; Trabaja: 50 % del tiempo | controla programa: Es el más bajo de sus techos.',
      'techo-unidades | suelta | El techo de las unidades | 8,00 TFLOP/s | Da como mucho: 8,00 TFLOP/s; Trabaja: 3 % del tiempo | ',
      'grafico | suelta | El tejado | 1 programa |  | ',
      'punto-matriz-matriz-16-filas | grafico | Matriz por matriz, con teselas de 16 × 16 | 250 GFLOP/s | Del techo más bajo: 50 %; Lee de la memoria: 31,4 GB/s | espera techo-l1: El recurso que no da más de sí mientras corre este programa.',
    ]);
  });
});

it('cada pieza se explica', () => {
  const vistas = [inicio(), hacer(inicio({ nombre: 'matriz-matriz' }), CORRER).estado].flatMap(piezas);
  expect(Object.fromEntries(vistas.map(({ id, explicacion }) => [id, explicacion]))).toEqual({
    programa:
      'Lo que ejecuta la GPU. Cada programa pide unos bytes y hace unas operaciones con ellos. Lo que decide contra qué techo choca es cuántas operaciones hace con cada byte.',
    'mando-nombre':
      'Cuatro programas de verdad y uno a medida, `cuentas`, que hace con cada número tantas operaciones como se quiera.',
    'mando-cuentas':
      'Hacer más cosas con el mismo dato es más trabajo sin traer nada nuevo. Mientras mande la memoria, no cuesta tiempo.',
    'mando-operacion':
      'Una FMA multiplica y suma en una sola instrucción. En la RTX 4070 Laptop salen las mismas por ciclo que sumas, así que un programa que solo suma se queda en la mitad de lo que podrían hacer las unidades.',
    'mando-precision':
      'Un `double` ocupa el doble que un `float`, y en esta tarjeta hay 64 veces menos unidades para él.',
    'mando-sitio':
      'Un programa que vuelve sobre los mismos datos los encuentra en la caché más pequeña en la que quepan. Cada una da muchos más bytes por segundo que la siguiente.',
    'techo-memoria':
      'La memoria de la tarjeta da un número fijo de bytes por segundo. Con cada byte el programa hace unas cuantas operaciones, y de ahí sale lo más deprisa que puede ir. Hacer el doble de operaciones con cada byte lo sube al doble.',
    'techo-l2':
      'La caché que comparten todos los SM. En esta tarjeta guarda hasta 32 MiB y da más de seis veces los bytes por segundo de la memoria.',
    'techo-l1':
      'La memoria que hay dentro de cada SM, que hace de caché L1 y de memoria compartida. De ella salen los datos que se cargan en los registros. Si cada lectura trae 4 bytes a cada hilo, da la mitad que si trae 8 o 16.',
    'techo-unidades':
      'Las unidades que suman y multiplican: 128 en cada uno de los 36 SM para los `float`. No depende de cuántos bytes hagan falta, y por eso en el gráfico es plano. Lo baja usar solo sumas o números `double`.',
    grafico:
      'A lo ancho, las operaciones que hace cada programa por byte. A lo alto, las que hace por segundo. Las vertientes son las memorias y lo llano son las unidades. Ningún programa puede estar por encima.',
    'mando-tesela':
      'La parte del resultado que calcula cada bloque de hilos. Con el doble de lado hay cuatro veces más resultados y hacen falta solo el doble de datos.',
    'mando-orden':
      'Dos teselas de la misma fila necesitan los mismos datos de A. Si se calculan a la vez, esos datos se leen de la memoria una vez y la segunda los encuentra en la L2. En un SM caben 6 teselas de 16 o de 32, 4 de las de 64 y 2 de las de 128.',
    'punto-matriz-matriz-16-disperso':
      'Se ha medido lo que tarda en la GPU. Las operaciones que hace están contadas en su código. Lo frena el de la memoria.',
  });
});

it('cada cifra dice si se ha medido o se ha calculado', () => {
  const vistas = piezas(hacer(inicio({ nombre: 'matriz-matriz' }), CORRER).estado);
  const deCada = new Map(vistas.flatMap(({ cifras }) => cifras ?? []).map((una) => [una.nombre, una]));
  expect([...deCada.values()].map(({ nombre, categoria, matiz }) => [nombre, categoria, matiz])).toEqual([
    ['FLOP por byte de la memoria', 'ilustracion', 'calculado leyendo el código'],
    ['FLOP por byte de la L2', 'ilustracion', 'calculado leyendo el código'],
    ['FLOP por byte de la L1', 'ilustracion', 'calculado leyendo el código'],
    ['Da como mucho', 'observacion', 'medido'],
    ['Trabaja', 'ilustracion', 'calculado con lo que ha tardado y lo que le pide'],
    [
      'Del techo más bajo',
      'ilustracion',
      'el tiempo está medido, en la mejor repetición; lo que pide el programa, calculado',
    ],
    ['Lee de la memoria', 'ilustracion', 'con los bytes calculados y el tiempo medido'],
  ]);
});
