__device__ int x[1], y[1];

__device__ __noinline__ int f(long i) {
    y[0] = 2;
    x[i] = 11;
    return y[0];
}

__global__ void nucleo(int *sale, long i) {
    *sale = f(i);
}
