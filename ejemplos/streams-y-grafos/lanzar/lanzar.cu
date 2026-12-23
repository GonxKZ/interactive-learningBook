#include <algorithm>
#include <chrono>
#include <cstdio>

__global__ void ocupar(long long ciclos) {
    for (long long antes = clock64(); clock64() - antes < ciclos;) {}
}

const int PASOS = 5, KERNELS = 20;

double por_kernel(auto &&hacer) {
    double menor = 1e9;
    for (int vez = 0; vez < 1000; ++vez) {
        cudaDeviceSynchronize();
        auto antes = std::chrono::steady_clock::now();
        hacer();
        cudaDeviceSynchronize();
        std::chrono::duration<double, std::micro> t = std::chrono::steady_clock::now() - antes;
        menor = std::min(menor, t.count() / (PASOS * KERNELS));
    }
    return menor;
}

int main() {
    cudaStream_t cola;
    cudaStreamCreateWithFlags(&cola, cudaStreamNonBlocking);
    for (int k = 0; k < 100; ++k) ocupar<<<1, 1, 0, cola>>>(20'000'000);  // que la GPU suba de reloj
    std::printf("%8s %20s %14s %12s\n", "ciclos", "esperando a cada uno", "seguidos", "en un grafo");
    for (long long ciclos : {0, 5'000, 25'000, 125'000}) {
        const double esperando = por_kernel([&] {
            // region: esperando
            for (int k = 0; k < PASOS * KERNELS; ++k) {
                ocupar<<<1, 1, 0, cola>>>(ciclos);
                cudaStreamSynchronize(cola);
            }
            // endregion
        });
        const double seguidos = por_kernel([&] {
            // region: seguidos
            for (int k = 0; k < PASOS * KERNELS; ++k) ocupar<<<1, 1, 0, cola>>>(ciclos);
            // endregion
        });
        // region: grafo
        cudaGraph_t dibujo;
        cudaGraphExec_t grafo;
        cudaStreamBeginCapture(cola, cudaStreamCaptureModeGlobal);
        for (int k = 0; k < KERNELS; ++k) ocupar<<<1, 1, 0, cola>>>(ciclos);
        cudaStreamEndCapture(cola, &dibujo);
        cudaGraphInstantiate(&grafo, dibujo, 0);
        // endregion
        const double en_grafo = por_kernel([&] {
            // region: lanzar-el-grafo
            for (int p = 0; p < PASOS; ++p) cudaGraphLaunch(grafo, cola);
            // endregion
        });
        std::printf("%8lld %17.2f us %11.2f us %9.2f us\n", ciclos, esperando, seguidos, en_grafo);
        cudaGraphExecDestroy(grafo);
        cudaGraphDestroy(dibujo);
    }
}
