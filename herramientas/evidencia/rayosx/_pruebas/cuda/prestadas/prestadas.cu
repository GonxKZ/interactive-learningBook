// Lo que ptxas pone por su cuenta, que nvdisasm sitúa en la línea de otra instrucción. No hace nada útil.
__global__ void dos_avisos(int* carta, int* uno, int* otro) {
    *carta = 42;
    asm volatile("st.release.gpu.b32 [%0], %1;" :: "l"(uno), "r"(1));
    asm volatile("st.release.gpu.b32 [%0], %1;" :: "l"(otro), "r"(2));
}

__global__ void valla_y_aviso(int* carta, int* aviso) {
    *carta = 42;
    __threadfence();
    asm volatile("st.release.gpu.b32 [%0], %1;" :: "l"(aviso), "r"(3));
}

__global__ void dos_lecturas(int* suma, const int* uno, const int* otro) {
    int a, b;
    asm volatile("ld.acquire.gpu.b32 %0, [%1];" : "=r"(a) : "l"(uno));
    asm volatile("ld.acquire.gpu.b32 %0, [%1];" : "=r"(b) : "l"(otro));
    *suma = a + b;
}

__global__ void casillas(const unsigned char* datos, int n) {
    __shared__ unsigned suyas[256];
    for (int c = threadIdx.x; c < 256; c += blockDim.x) suyas[c] = 0;
    __syncthreads();
    for (int i = blockIdx.x * blockDim.x + threadIdx.x; i < n; i += blockDim.x)
        atomicAdd(&suyas[datos[i]], 1);
}

__global__ void anidadas(const int* a, int* b) {
    int x = a[threadIdx.x], s = 0;
    if (x > 3) {
        s = a[x];
        if (s > 5) {
            s += b[s];
            b[s] = 1;
        } else
            b[x] = s + 2;
    }
    b[threadIdx.x] = s;
}

__global__ void dos_ramas(const int* a, int* b) {
    int x = a[threadIdx.x], s = 0;
    if (x > 10) {
        s = a[x] / x;
        b[x] = s;
    } else {
        #pragma unroll 1
        while (s < x) s += a[s];
        b[x + 3] = s;
    }
    b[threadIdx.x] = s;
}

__global__ void segun(const int* a, int* b) {
    int x = a[threadIdx.x];
    switch (x) {
        case 0: b[0] = 1; break;
        case 1: b[1] = a[x + 5] * 3; break;
        case 2:
            #pragma unroll 1
            for (int i = 0; i < b[2]; ++i) b[i] += a[i];
            break;
        default: b[x] = 9;
    }
    b[threadIdx.x + 100] = x;
}

__global__ void hasta_cero(const int* a, int* b) {
    int x = threadIdx.x;
    do {
        x = a[x];
        if (x > 100) b[x] = a[x + 1] / x;
    } while (x > 0);
    b[threadIdx.x] = x;
}

__global__ void mira(float a, int* sale) {
    float x = threadIdx.x * a;
    int sm;
    asm("mov.u32 %0, %%smid;" : "=r"(sm));
    if (threadIdx.x % 32 == 0 || x == 1.5f)
        sale[threadIdx.x] = sm;
}
