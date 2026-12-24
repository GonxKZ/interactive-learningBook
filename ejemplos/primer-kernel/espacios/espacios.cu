#include <cstdio>

// region: tres
__device__ float en_la_gpu(float x) { return x * x; }
__host__ __device__ float en_las_dos(float x) { return x + 1; }
float en_la_cpu(float x) { return x / 2; }
// endregion

// region: kernel
__global__ void prueba(float* sale) {
    sale[0] = en_la_gpu(3) + en_las_dos(3);
#ifdef MAL
    sale[0] += en_la_cpu(3);
#endif
}
// endregion

int main() {
    float *alli, aqui;
    cudaMalloc(&alli, sizeof(float));
    prueba<<<1, 1>>>(alli);
    cudaMemcpy(&aqui, alli, sizeof(float), cudaMemcpyDeviceToHost);
    printf("en la GPU %.1f, en la CPU %.1f\n", aqui, en_las_dos(3) + en_la_cpu(3));
#ifdef PEOR
    printf("%.1f\n", en_la_gpu(3));
#endif
}
