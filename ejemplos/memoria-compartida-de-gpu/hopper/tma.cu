struct alignas(64) Descriptor { unsigned long long datos[16]; };  // lo rellena la CPU con cuTensorMapEncodeTiled

// region: kernel
__global__ void una_orden(const Descriptor *tensor, float *y) {
    alignas(128) __shared__ float hoja[64][64];
    __shared__ unsigned long long aviso;
    const int donde = int(__cvta_generic_to_shared(hoja)), en = int(__cvta_generic_to_shared(&aviso));
    if (threadIdx.x == 0) {  // solo un hilo, y una vez
        asm volatile("mbarrier.init.shared.b64 [%0], 1;" :: "r"(en));
        asm volatile("mbarrier.arrive.expect_tx.shared.b64 _, [%0], %1;" :: "r"(en), "r"(int(sizeof hoja)));
        asm volatile("cp.async.bulk.tensor.2d.shared::cluster.global.mbarrier::complete_tx::bytes [%0], [%1, {%2, %3}], [%4];"
                     :: "r"(donde), "l"(tensor), "r"(blockIdx.x * 64), "r"(blockIdx.y * 64), "r"(en) : "memory");
    }
    __syncthreads();
    for (int listo = 0; !listo;)  // hasta que hayan llegado los 16 KiB
        asm volatile("{ .reg .pred p; mbarrier.try_wait.parity.shared.b64 p, [%1], 0; selp.b32 %0, 1, 0, p; }"
                     : "=r"(listo) : "r"(en) : "memory");
    y[blockIdx.x * 256 + threadIdx.x] = hoja[threadIdx.x % 64][threadIdx.x / 64];
}
// endregion
