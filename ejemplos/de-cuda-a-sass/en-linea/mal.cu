__device__ int siguiente(int x) {
    asm("ad.s32 %0, %0, 1;" : "+r"(x));
    return x;
}

__global__ void suma_uno(int *x) { *x = siguiente(*x); }
