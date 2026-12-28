#include <algorithm>
#include <chrono>
#include <cstdio>

const int N = 64 << 20;  // 256 MiB de float

// region: seno
// El seno de cada número, con tantos términos de su serie como se le diga.
__global__ void seno(const float *x, float *y, int terminos) {
    for (int i = blockIdx.x * blockDim.x + threadIdx.x; i < N; i += gridDim.x * blockDim.x) {
        float termino = x[i], suma = x[i];
        const float menos_x2 = -x[i] * x[i];
        for (int k = 1; k < terminos; ++k) {
            termino *= menos_x2 / float(2 * k * (2 * k + 1));
            suma += termino;
        }
        y[i] = suma;
    }
}
// endregion

double milis(auto &&hacer) {
    cudaDeviceSynchronize();
    auto antes = std::chrono::steady_clock::now();
    hacer();
    cudaDeviceSynchronize();
    std::chrono::duration<double, std::milli> t = std::chrono::steady_clock::now() - antes;
    return t.count();
}

int main() {
    float *x, *y, *gpu_x, *gpu_y;
    cudaMallocHost(&x, N * sizeof(float));
    cudaMallocHost(&y, N * sizeof(float));
    cudaMalloc(&gpu_x, N * sizeof(float));
    cudaMalloc(&gpu_y, N * sizeof(float));
    for (int i = 0; i < N; ++i) x[i] = float(i % 6283) / 1000 - 3.1415f;
    auto llevar = [&] { cudaMemcpy(gpu_x, x, N * sizeof(float), cudaMemcpyHostToDevice); };
    auto traer = [&] { cudaMemcpy(y, gpu_y, N * sizeof(float), cudaMemcpyDeviceToHost); };

    std::printf("%10s %10s %10s %10s %10s %12s\n", "terminos", "llevar", "calcular", "traer", "todo", "calculando");
    for (int terminos : {8, 64, 512, 4096}) {
        double a = 1e9, b = 1e9, c = 1e9;
        for (int vez = 0; vez < 15; ++vez) {
            a = std::min(a, milis(llevar));
            b = std::min(b, milis([&] { seno<<<1024, 256>>>(gpu_x, gpu_y, terminos); }));
            c = std::min(c, milis(traer));
        }
        std::printf("%10d %7.1f ms %7.1f ms %7.1f ms %7.1f ms %10.0f %%\n", terminos, a, b, c, a + b + c,
                    100 * b / (a + b + c));
    }

    double yendo = 1e9, sin_salir = 1e9;
    for (int vez = 0; vez < 10; ++vez) {
        yendo = std::min(yendo, milis([&] {
            // region: yendo
            for (int paso = 0; paso < 10; ++paso) {
                llevar();
                seno<<<1024, 256>>>(gpu_x, gpu_y, 8);
                traer();
            }
            // endregion
        }));
        sin_salir = std::min(sin_salir, milis([&] {
            // region: sin-salir
            llevar();
            for (int paso = 0; paso < 10; ++paso) seno<<<1024, 256>>>(gpu_x, gpu_y, 8);
            traer();
            // endregion
        }));
    }
    std::printf("\ndiez kernels de 8 terminos, con los datos de ida y vuelta cada vez %6.0f ms\n", yendo);
    std::printf("los mismos diez, sin salir de la GPU                               %6.0f ms\n", sin_salir);
}
