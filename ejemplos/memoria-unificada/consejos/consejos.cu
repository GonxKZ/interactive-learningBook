#include <algorithm>
#include <chrono>
#include <cstdio>

const size_t N = 16 << 20, BYTES = N * sizeof(float);  // 64 MiB

__global__ void sumar(const float *x, float *suma) {
    float s = 0;
    for (size_t i = blockIdx.x * blockDim.x + threadIdx.x; i < N; i += gridDim.x * blockDim.x) s += x[i];
    if (s == 1.5f) *suma = s;
}

double milis(auto &&hacer) {
    auto antes = std::chrono::steady_clock::now();
    hacer();
    std::chrono::duration<double, std::milli> t = std::chrono::steady_clock::now() - antes;
    return t.count();
}

int main() {
    float *nada;
    cudaMalloc(&nada, sizeof(float));
    const cudaMemLocation gpu{cudaMemLocationTypeDevice, 0}, cpu{cudaMemLocationTypeHost, 0};
    volatile float guarda;
    std::printf("%-34s %14s %14s\n", "leen los dos, por turnos", "la CPU, ms", "el kernel, ms");
    auto fila = [&](const char *nombre, auto &&aconsejar) {
        float *x;
        cudaMallocManaged(&x, BYTES);
        aconsejar(x);
        for (size_t i = 0; i < N; ++i) x[i] = 1;
        double de_cpu = 1e9, de_gpu = 1e9;
        for (int vez = 0; vez < 12; ++vez) {
            // region: por-turnos
            const double g = milis([&] {
                sumar<<<288, 256>>>(x, nada);
                cudaDeviceSynchronize();
            });
            const double c = milis([&] {
                float s = 0;
                for (size_t i = 0; i < N; ++i) s += x[i];
                guarda = s;
            });
            // endregion
            if (vez > 0) de_gpu = std::min(de_gpu, g), de_cpu = std::min(de_cpu, c);
        }
        std::printf("%-34s %14.2f %14.2f\n", nombre, de_cpu, de_gpu);
        cudaFree(x);
    };
    fila("sin decir nada", [](float *) {});
    // region: consejos
    fila("casi siempre se lee", [&](float *x) {
        cudaMemAdvise(x, BYTES, cudaMemAdviseSetReadMostly, gpu);
    });
    fila("que se quede en la CPU", [&](float *x) {
        cudaMemAdvise(x, BYTES, cudaMemAdviseSetPreferredLocation, cpu);
        cudaMemAdvise(x, BYTES, cudaMemAdviseSetAccessedBy, gpu);
    });
    fila("que se quede en la GPU", [&](float *x) {
        cudaMemAdvise(x, BYTES, cudaMemAdviseSetPreferredLocation, gpu);
    });
    // endregion
}
