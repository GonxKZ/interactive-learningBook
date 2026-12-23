#include <cstdio>
#include <vector>

// region: kernels
__global__ void en_float(const float *x, float *suma) {
    atomicAdd(suma, x[blockIdx.x * blockDim.x + threadIdx.x]);
}

__global__ void en_double(const float *x, double *suma) {
    atomicAdd(suma, double(x[blockIdx.x * blockDim.x + threadIdx.x]));
}

/** Cada número se pasa a entero, contando en trozos de 2 elevado a -40. */
__global__ void en_punto_fijo(const float *x, unsigned long long *suma) {
    long long trozos = x[blockIdx.x * blockDim.x + threadIdx.x] * 0x1p40;
    atomicAdd(suma, static_cast<unsigned long long>(trozos));
}
// endregion

const int BLOQUES = 1 << 16, HILOS = BLOQUES * 256;

int main() {
    std::vector<float> x(HILOS);
    unsigned semilla = 1;
    for (float &v : x) {
        semilla = semilla * 1664525 + 1013904223;
        float entre_cero_y_uno = (semilla >> 8) * 0x1p-24f;
        v = entre_cero_y_uno * entre_cero_y_uno;
    }
    float *en_gpu, f;
    void *suma;
    double d;
    long long trozos;
    cudaMalloc(&en_gpu, HILOS * 4L);
    cudaMalloc(&suma, 8);
    cudaMemcpy(en_gpu, x.data(), HILOS * 4L, cudaMemcpyHostToDevice);
    std::printf("      float             double             punto fijo\n");
    for (int vez = 0; vez < 5; ++vez) {
        cudaMemset(suma, 0, 8);
        en_float<<<BLOQUES, 256>>>(en_gpu, static_cast<float *>(suma));
        cudaMemcpy(&f, suma, 4, cudaMemcpyDeviceToHost);
        cudaMemset(suma, 0, 8);
        en_double<<<BLOQUES, 256>>>(en_gpu, static_cast<double *>(suma));
        cudaMemcpy(&d, suma, 8, cudaMemcpyDeviceToHost);
        cudaMemset(suma, 0, 8);
        en_punto_fijo<<<BLOQUES, 256>>>(en_gpu, static_cast<unsigned long long *>(suma));
        cudaMemcpy(&trozos, suma, 8, cudaMemcpyDeviceToHost);
        std::printf("%11.2f%20.10f%20.10f\n", f, d, trozos * 0x1p-40);
    }
}
