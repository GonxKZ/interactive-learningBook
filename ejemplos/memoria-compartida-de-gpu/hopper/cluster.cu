// region: kernel
__global__ void __cluster_dims__(2, 1, 1) sumar_del_vecino(const int *x, int *y) {
    __shared__ int hoja[256];
    int t = threadIdx.x, yo, direccion, suyo;
    hoja[t] = x[blockIdx.x * 256 + t];
    asm volatile("barrier.cluster.arrive.aligned;\n barrier.cluster.wait.aligned;");  // los dos bloques

    asm("mov.u32 %0, %%cluster_ctarank;" : "=r"(yo));  // que bloque soy dentro del cluster
    const int aqui = int(__cvta_generic_to_shared(&hoja[t]));
    asm("mapa.shared::cluster.u32 %0, %1, %2;" : "=r"(direccion) : "r"(aqui), "r"(1 - yo));
    asm volatile("ld.shared::cluster.u32 %0, [%1];" : "=r"(suyo) : "r"(direccion));

    y[blockIdx.x * 256 + t] = hoja[t] + suyo;
    asm volatile("barrier.cluster.arrive.aligned;\n barrier.cluster.wait.aligned;");  // que nadie se vaya antes
}
// endregion
