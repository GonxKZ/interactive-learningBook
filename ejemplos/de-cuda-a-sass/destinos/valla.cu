__global__ void valla(float *x) {
#ifdef DE_HOPPER
    asm volatile("wgmma.fence.sync.aligned;");
#endif
    x[threadIdx.x] *= 2;
}
