/** Suma `cuantos` unos en la GPU que tenga el navegador, con la función de WGSL que se le diga. */
export async function sumar(gpu, wgsl, funcion, cuantos) {
  // region: lanzar
  const { STORAGE, COPY_SRC, COPY_DST, MAP_READ } = GPUBufferUsage;
  const datos = gpu.createBuffer({
    size: 4 * cuantos,
    usage: STORAGE | COPY_DST,
  });
  const total = gpu.createBuffer({ size: 4, usage: STORAGE | COPY_SRC });
  const copia = gpu.createBuffer({ size: 4, usage: MAP_READ | COPY_DST });
  gpu.queue.writeBuffer(datos, 0, new Uint32Array(cuantos).fill(1));

  const module = gpu.createShaderModule({ code: wgsl });
  const kernel = await gpu.createComputePipelineAsync({
    layout: 'auto',
    compute: { module, entryPoint: funcion },
  });
  const parametros = gpu.createBindGroup({
    layout: kernel.getBindGroupLayout(0),
    entries: [
      { binding: 0, resource: { buffer: datos } },
      { binding: 1, resource: { buffer: total } },
    ],
  });

  const ordenes = gpu.createCommandEncoder();
  const pase = ordenes.beginComputePass();
  pase.setPipeline(kernel);
  pase.setBindGroup(0, parametros);
  pase.dispatchWorkgroups(cuantos / 256);
  pase.end();
  ordenes.copyBufferToBuffer(total, 0, copia, 0, 4);
  gpu.queue.submit([ordenes.finish()]);

  await copia.mapAsync(GPUMapMode.READ);
  return new Uint32Array(copia.getMappedRange())[0];
  // endregion
}

/** Lo que sale en esta GPU con cada función. Con `forceFallbackAdapter`, en la CPU. */
export async function probar(opciones) {
  const aparato = await navigator.gpu.requestAdapter(opciones);
  if (aparato === null) throw new Error('este navegador no ve ninguna GPU');
  const requiredFeatures = ['subgroups', 'subgroup-size-control'].filter((r) => aparato.features.has(r));
  const gpu = await aparato.requestDevice({ requiredFeatures });
  const leer = async (archivo) => (await fetch(archivo)).text();
  const suma = await leer('suma.wgsl');
  const pedidos = await leer('pedidos.wgsl');

  const filas = [['', `${aparato.info.vendor} ${aparato.info.architecture}`]];
  filas.push(['hilos por subgrupo', await sumar(gpu, suma, 'contar', 65536)]);
  filas.push(['con_32', await sumar(gpu, suma, 'con_32', 65536)]);
  filas.push(['con_los_que_haya', await sumar(gpu, suma, 'con_los_que_haya', 65536)]);
  filas.push(['por_grupos', await sumar(gpu, suma, 'por_grupos', 65536)]);
  filas.push(['hecha', await sumar(gpu, suma, 'hecha', 65536)]);
  filas.push(['pedidos', await sumar(gpu, pedidos, 'pedidos', 65536).catch(() => 'no quiere')]);
  return filas;
}
