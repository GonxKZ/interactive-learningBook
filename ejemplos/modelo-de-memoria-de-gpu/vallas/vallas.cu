// region: kernel
__global__ void de_bloque(int *p) {
    p[0] = 1;
    __threadfence_block();
    p[1] = 1;
}
__global__ void de_gpu(int *p) {
    p[0] = 1;
    __threadfence();
    p[1] = 1;
}
__global__ void de_sistema(int *p) {
    p[0] = 1;
    __threadfence_system();
    p[1] = 1;
}
// endregion
