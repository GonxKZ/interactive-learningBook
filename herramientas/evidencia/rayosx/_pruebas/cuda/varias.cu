// Un poco de todo, para probar los lectores de PTX y de SASS. No hace nada útil.
__device__ int cuenta = 3;

struct Par {
    float x, y;
    __device__ float norma() const { return x * x + y * y; }
};

__global__ void varias(const Par* p, float* c, int n) {
    __shared__ float s[8];
    int i = blockIdx.x * blockDim.x
          + threadIdx.x;
    /* año ñandú */ float suma = 0; int vueltas = n / 2;
#pragma unroll 1
    for (int k = 0; k < vueltas; k++) {
        suma += p[i + k].norma();
        if (suma > 100.0f)
            suma = suma / c[k];
    }
    s[threadIdx.x] = suma;
    __syncthreads();
    int sm;
    asm("mov.u32 %0, %%smid;" : "=r"(sm));
    c[i] = s[0] + sm;
    atomicAdd(&cuenta, 1);
}

__global__ void otra(float* c) { c[0] = 1; }
