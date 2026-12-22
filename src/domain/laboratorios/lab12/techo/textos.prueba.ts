/** Las frases de la mesa del tejado, leídas una a una, con las piezas que señala cada una. */
import { describe, expect, it } from 'vitest';
import { inicio, solo } from './_pruebas/historia.ts';

describe('lo que se cuenta', () => {
  it('cuatro programas seguidos', () => {
    expect(
      solo(
        inicio({ nombre: 'copia', tesela: 128 }, [
          { mando: 'nombre', a: 'escalar' },
          { mando: 'nombre', a: 'matriz-vector' },
          { mando: 'nombre', a: 'matriz-matriz' },
          { mando: 'nombre', a: 'cuentas' },
          { mando: 'nombre', a: 'copia' },
        ]),
      ),
    ).toEqual([
      '· Ejecuta el programa en la GPU y mira hasta dónde llega',
      'Mueve 50,0 GB/s y no hace ninguna cuenta. Es el 50 % de su techo más bajo, el de la memoria. Las unidades que hacen cuentas no tienen nada que hacer. [punto-copia, techo-memoria]',
      '· Cambia de programa: producto escalar',
      'Ahora el programa es otro: producto escalar. Su techo más bajo es el de la memoria, a 25,0 GFLOP/s. [programa]',
      '· Ejecuta el programa en la GPU y mira hasta dónde llega',
      'Hace 12,5 GFLOP/s y mueve 50,0 GB/s de la memoria. Es el 50 % de su techo más bajo, el de la memoria. Las unidades trabajan menos del 1 % del tiempo, y el resto esperan datos. [punto-escalar, techo-memoria]',
      '· Cambia de programa: matriz por vector',
      'Ahora el programa es otro: matriz por vector. El techo más bajo sigue siendo el de la memoria, que sube de 25,0 GFLOP/s a 50,0 GFLOP/s. [programa]',
      '· Ejecuta el programa en la GPU y mira hasta dónde llega',
      'Hace 25,0 GFLOP/s y mueve 50,0 GB/s de la memoria. Es el 50 % de su techo más bajo, el de la memoria. Las unidades trabajan menos del 1 % del tiempo, y el resto esperan datos. Va 2,0 veces más deprisa que el anterior. [punto-matriz-vector, techo-memoria]',
      '· Cambia de programa: matriz por matriz, con teselas de 128 × 128',
      'Ahora el programa es otro: matriz por matriz, con teselas de 128 × 128. El techo más bajo sigue siendo el de la memoria, que sube de 50,0 GFLOP/s a 3,60 TFLOP/s. [programa]',
      '· Ejecuta el programa en la GPU y mira hasta dónde llega',
      'Hace 1,80 TFLOP/s y mueve 50,0 GB/s de la memoria. Es el 50 % de su techo más bajo, el de la memoria. Las unidades trabajan el 23 % del tiempo, y el resto esperan datos. Va 72 veces más deprisa que el anterior. [punto-matriz-matriz-128-disperso, techo-memoria]',
      '· Cambia de programa: 1 FMA con cada `float`, desde la memoria de la tarjeta',
      'Ahora el programa es otro: 1 FMA con cada `float`, desde la memoria de la tarjeta. El techo más bajo sigue siendo el de la memoria, que baja de 3,60 TFLOP/s a 50,0 GFLOP/s. [programa]',
      '· Ejecuta el programa en la GPU y mira hasta dónde llega',
      'Hace 25,0 GFLOP/s y mueve 50,0 GB/s de la memoria. Es el 50 % de su techo más bajo, el de la memoria. Las unidades trabajan menos del 1 % del tiempo, y el resto esperan datos. Va 72 veces más despacio que el anterior. [punto-cuentas-float-fma-1-memoria, techo-memoria]',
      '· Cambia de programa: copiar un arreglo',
      'Ahora el programa es otro: copiar un arreglo. No hace ninguna cuenta, así que solo se mide en bytes. [programa]',
      '· Ejecuta el programa en la GPU y mira hasta dónde llega',
      'Mueve 50,0 GB/s y no hace ninguna cuenta. Es el 50 % de su techo más bajo, el de la memoria. Las unidades que hacen cuentas no tienen nada que hacer. Su punto ya estaba puesto. [programa, techo-memoria]',
    ]);
  });

  it('cada vez más cuentas', () => {
    expect(
      solo(
        inicio({}, [
          { mando: 'cuentas', a: 2 },
          { mando: 'cuentas', a: 256 },
          { mando: 'cuentas', a: 1 },
        ]),
      ),
    ).toEqual([
      '· Ejecuta el programa en la GPU y mira hasta dónde llega',
      'Hace 25,0 GFLOP/s y mueve 50,0 GB/s de la memoria. Es el 50 % de su techo más bajo, el de la memoria. Las unidades trabajan menos del 1 % del tiempo, y el resto esperan datos. [punto-cuentas-float-fma-1-memoria, techo-memoria]',
      '· Haz 2 FMA con cada número',
      'Con cada número que llega se hacen 2 FMA en vez de 1. Hay que traer los mismos bytes. El techo más bajo sigue siendo el de la memoria, que sube de 50,0 GFLOP/s a 100 GFLOP/s. [programa]',
      '· Ejecuta el programa en la GPU y mira hasta dónde llega',
      'Hace 50,0 GFLOP/s y mueve 50,0 GB/s de la memoria. Es el 50 % de su techo más bajo, el de la memoria. Las unidades trabajan menos del 1 % del tiempo, y el resto esperan datos. Va 2,0 veces más deprisa que el anterior. [punto-cuentas-float-fma-2-memoria, techo-memoria]',
      '· Haz 256 FMA con cada número',
      'Con cada número que llega se hacen 256 FMA en vez de 2. Hay que traer los mismos bytes. Antes lo frenaba el de la memoria, a 100 GFLOP/s. Ahora el techo más bajo es el de las unidades, a 8,00 TFLOP/s. [programa]',
      '· Ejecuta el programa en la GPU y mira hasta dónde llega',
      'Hace 6,40 TFLOP/s y mueve 50,0 GB/s de la memoria. Es el 80 % de su techo más bajo, el de las unidades. La memoria trabaja el 50 % del tiempo: los datos llegan antes de que las unidades acaben con los anteriores. Va 128 veces más deprisa que el anterior. [punto-cuentas-float-fma-256-memoria, techo-unidades]',
      '· Haz 1 FMA con cada número',
      'Con cada número que llega se hace 1 FMA en vez de 256. Hay que traer los mismos bytes. Antes lo frenaba el de las unidades, a 8,00 TFLOP/s. Ahora el techo más bajo es el de la memoria, a 50,0 GFLOP/s. [programa]',
      '· Ejecuta el programa en la GPU y mira hasta dónde llega',
      'Hace 25,0 GFLOP/s y mueve 50,0 GB/s de la memoria. Es el 50 % de su techo más bajo, el de la memoria. Las unidades trabajan menos del 1 % del tiempo, y el resto esperan datos. Va 256 veces más despacio que el anterior. Su punto ya estaba puesto. [programa, techo-memoria]',
    ]);
  });

  it('los datos cada vez más cerca, y otras instrucciones', () => {
    expect(
      solo(
        inicio({ cuentas: 256 }, [
          { mando: 'sitio', a: 'l2' },
          { mando: 'sitio', a: 'l1' },
          { mando: 'sitio', a: 'memoria' },
          { mando: 'operacion', a: 'suma' },
          { mando: 'operacion', a: 'fma' },
          { mando: 'precision', a: 'double' },
          { mando: 'precision', a: 'float' },
        ]),
      ),
    ).toEqual([
      '· Ejecuta el programa en la GPU y mira hasta dónde llega',
      'Hace 6,40 TFLOP/s y mueve 50,0 GB/s de la memoria. Es el 80 % de su techo más bajo, el de las unidades. La memoria trabaja el 50 % del tiempo: los datos llegan antes de que las unidades acaben con los anteriores. [punto-cuentas-float-fma-256-memoria, techo-unidades]',
      '· Recorre 4 MiB, que caben en la L2',
      'El programa recorre 4 MiB una y otra vez, y caben en la L2. El techo más bajo sigue siendo el de las unidades, a 8,00 TFLOP/s, y no se ha movido. [programa]',
      '· Ejecuta el programa en la GPU y mira hasta dónde llega',
      'Hace 6,40 TFLOP/s sin tocar la memoria de la tarjeta. Es el 80 % de su techo más bajo, el de las unidades. La L1 trabaja el 1 % del tiempo: los datos llegan antes de que las unidades acaben con los anteriores. Hace casi las mismas operaciones por segundo que el anterior. [punto-cuentas-float-fma-256-l2, techo-unidades]',
      '· Recorre 64 KiB, que caben en la L1 de cada SM',
      'El programa recorre 64 KiB una y otra vez, y caben en la L1 de cada SM. El techo más bajo sigue siendo el de las unidades, a 8,00 TFLOP/s, y no se ha movido. [programa]',
      '· Ejecuta el programa en la GPU y mira hasta dónde llega',
      'Hace 6,40 TFLOP/s sin tocar la memoria de la tarjeta. Es el 80 % de su techo más bajo, el de las unidades. La L1 trabaja el 1 % del tiempo: los datos llegan antes de que las unidades acaben con los anteriores. Hace casi las mismas operaciones por segundo que el anterior. [punto-cuentas-float-fma-256-l1, techo-unidades]',
      '· Recorre 256 MiB, que no caben en ninguna caché: vienen siempre de la memoria',
      'El programa recorre 256 MiB una y otra vez, y no caben en ninguna caché: vienen siempre de la memoria. El techo más bajo sigue siendo el de las unidades, a 8,00 TFLOP/s, y no se ha movido. [programa]',
      '· Ejecuta el programa en la GPU y mira hasta dónde llega',
      'Hace 6,40 TFLOP/s y mueve 50,0 GB/s de la memoria. Es el 80 % de su techo más bajo, el de las unidades. La memoria trabaja el 50 % del tiempo: los datos llegan antes de que las unidades acaben con los anteriores. Hace casi las mismas operaciones por segundo que el anterior. Su punto ya estaba puesto. [programa, techo-unidades]',
      '· Usa solo sumas',
      'Cada instrucción solo suma: es una operación donde antes había dos. El techo más bajo sigue siendo el de las unidades, que baja de 8,00 TFLOP/s a 4,00 TFLOP/s. [programa]',
      '· Ejecuta el programa en la GPU y mira hasta dónde llega',
      'Hace 3,20 TFLOP/s y mueve 50,0 GB/s de la memoria. Es el 80 % de su techo más bajo, el de las unidades. La memoria trabaja el 50 % del tiempo: los datos llegan antes de que las unidades acaben con los anteriores. Va 2,0 veces más despacio que el anterior. [punto-cuentas-float-suma-256-memoria, techo-unidades]',
      '· Multiplica y suma en una sola instrucción',
      'Cada instrucción multiplica y suma a la vez (FMA): son dos operaciones donde antes había una. El techo más bajo sigue siendo el de las unidades, que sube de 4,00 TFLOP/s a 8,00 TFLOP/s. [programa]',
      '· Ejecuta el programa en la GPU y mira hasta dónde llega',
      'Hace 6,40 TFLOP/s y mueve 50,0 GB/s de la memoria. Es el 80 % de su techo más bajo, el de las unidades. La memoria trabaja el 50 % del tiempo: los datos llegan antes de que las unidades acaben con los anteriores. Va 2,0 veces más deprisa que el anterior. Su punto ya estaba puesto. [programa, techo-unidades]',
      '· Usa números `double`, de 8 bytes',
      'Los números son `double`. Ocupan 8 bytes en vez de 4, y cada SM tiene 2 unidades para ellos frente a las 128 de `float`. El techo más bajo sigue siendo el de las unidades, que baja de 8,00 TFLOP/s a 100 GFLOP/s. [programa]',
      '· Ejecuta el programa en la GPU y mira hasta dónde llega',
      'Hace 80,0 GFLOP/s y mueve 1,3 GB/s de la memoria. Es el 80 % de su techo más bajo, el de las unidades. La memoria trabaja el 1 % del tiempo: los datos llegan antes de que las unidades acaben con los anteriores. Va 80 veces más despacio que el anterior. [punto-cuentas-double-fma-256-memoria, techo-unidades]',
      '· Usa números `float`, de 4 bytes',
      'Los números son `float`. Ocupan 4 bytes en vez de 8, y cada SM tiene 128 unidades para ellos frente a las 2 de `double`. El techo más bajo sigue siendo el de las unidades, que sube de 100 GFLOP/s a 8,00 TFLOP/s. [programa]',
      '· Ejecuta el programa en la GPU y mira hasta dónde llega',
      'Hace 6,40 TFLOP/s y mueve 50,0 GB/s de la memoria. Es el 80 % de su techo más bajo, el de las unidades. La memoria trabaja el 50 % del tiempo: los datos llegan antes de que las unidades acaben con los anteriores. Va 80 veces más deprisa que el anterior. Su punto ya estaba puesto. [programa, techo-unidades]',
    ]);
  });

  it('teselas de otro lado y en otro orden', () => {
    expect(
      solo(
        inicio({ nombre: 'matriz-matriz' }, [
          { mando: 'tesela', a: 64 },
          { mando: 'orden', a: 'filas' },
          { mando: 'orden', a: 'cuadro' },
          { mando: 'orden', a: 'disperso' },
          { mando: 'tesela', a: 32 },
        ]),
      ),
    ).toEqual([
      '· Ejecuta el programa en la GPU y mira hasta dónde llega',
      'Hace 200 GFLOP/s y mueve 50,0 GB/s de la memoria. Es el 50 % de su techo más bajo, el de la memoria. Las unidades trabajan el 3 % del tiempo, y el resto esperan datos. [punto-matriz-matriz-16-disperso, techo-memoria]',
      '· Calcula teselas de 64 × 64',
      'Cada bloque de hilos calcula una tesela de 64 × 64. Son 16 veces más resultados y solo 4 veces más datos. El techo más bajo sigue siendo el de la memoria, que sube de 400 GFLOP/s a 1,80 TFLOP/s. [programa]',
      '· Ejecuta el programa en la GPU y mira hasta dónde llega',
      'Hace 900 GFLOP/s y mueve 50,0 GB/s de la memoria. Es el 50 % de su techo más bajo, el de la memoria. Las unidades trabajan el 11 % del tiempo, y el resto esperan datos. Va 4,5 veces más deprisa que el anterior. [punto-matriz-matriz-64-disperso, techo-memoria]',
      '· Calcula a la vez teselas de la misma fila, que comparten los datos de A',
      'Los SM calculan a la vez teselas de la misma fila, que comparten los datos de A. El techo más bajo sigue siendo el de la memoria, que sube de 1,80 TFLOP/s a 3,54 TFLOP/s. [programa]',
      '· Ejecuta el programa en la GPU y mira hasta dónde llega',
      'Hace 1,77 TFLOP/s y mueve 50,0 GB/s de la memoria. Es el 50 % de su techo más bajo, el de la memoria. Las unidades trabajan el 22 % del tiempo, y el resto esperan datos. Va 2,0 veces más deprisa que el anterior. [punto-matriz-matriz-64-filas, techo-memoria]',
      '· Calcula a la vez cuadros de 6 × 6 teselas, que comparten los de A y los de B',
      'Los SM calculan a la vez cuadros de 6 × 6 teselas, que comparten los de A y los de B. Antes lo frenaba el de la memoria, a 3,54 TFLOP/s. Ahora el techo más bajo es el de la L1, a 4,00 TFLOP/s. [programa]',
      '· Ejecuta el programa en la GPU y mira hasta dónde llega',
      'Hace 2,00 TFLOP/s y mueve 13,0 GB/s de la memoria. Es el 50 % de su techo más bajo, el de la L1. Las unidades trabajan el 25 % del tiempo, y el resto esperan datos. Va 1,1 veces más deprisa que el anterior. [punto-matriz-matriz-64-cuadro, techo-l1]',
      '· Calcula a la vez teselas repartidas por toda la matriz, que casi no comparten datos',
      'Los SM calculan a la vez teselas repartidas por toda la matriz, que casi no comparten datos. Antes lo frenaba el de la L1, a 4,00 TFLOP/s. Ahora el techo más bajo es el de la memoria, a 1,80 TFLOP/s. [programa]',
      '· Ejecuta el programa en la GPU y mira hasta dónde llega',
      'Hace 900 GFLOP/s y mueve 50,0 GB/s de la memoria. Es el 50 % de su techo más bajo, el de la memoria. Las unidades trabajan el 11 % del tiempo, y el resto esperan datos. Va 2,2 veces más despacio que el anterior. Su punto ya estaba puesto. [programa, techo-memoria]',
      '· Calcula teselas de 32 × 32',
      'Cada bloque de hilos calcula una tesela de 32 × 32. Son 4 veces menos resultados y 2 veces menos datos. El techo más bajo sigue siendo el de la memoria, que baja de 1,80 TFLOP/s a 800 GFLOP/s. [programa]',
      '· Ejecuta el programa en la GPU y mira hasta dónde llega',
      'Hace 400 GFLOP/s y mueve 50,0 GB/s de la memoria. Es el 50 % de su techo más bajo, el de la memoria. Las unidades trabajan el 5 % del tiempo, y el resto esperan datos. Va 2,3 veces más despacio que el anterior. [punto-matriz-matriz-32-disperso, techo-memoria]',
    ]);
  });
});
