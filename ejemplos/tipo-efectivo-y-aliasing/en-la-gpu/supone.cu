extern "C" __device__ __noinline__ int f(int *entero, float *real) {
    *entero = 1;
    *real = 0.0f;
    return *entero;
}

__global__ void probar(int *x) {
    *x = f(x, (float *)x);
}
