struct Visita { int sm; long long entra, sale; };

__global__ void trabajar(Visita *visitas, int vueltas, float a, float b) {
    const long long entra = clock64();
    float x = threadIdx.x;
    for (int i = 0; i < vueltas; i++) x = x * a + b;
    int sm;
    asm("mov.u32 %0, %%smid;" : "=r"(sm));
    if (threadIdx.x % 32 == 0 || x == 1.5f)
        visitas[blockIdx.x * blockDim.x / 32 + threadIdx.x / 32] = {sm, entra, clock64()};
}
