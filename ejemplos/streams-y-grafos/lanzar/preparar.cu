#include <algorithm>
#include <chrono>
#include <cstdio>

__global__ void nada() {}

double micros(auto &&hacer) {
    auto antes = std::chrono::steady_clock::now();
    hacer();
    std::chrono::duration<double, std::micro> t = std::chrono::steady_clock::now() - antes;
    return t.count();
}

int main() {
    cudaStream_t cola;
    cudaStreamCreateWithFlags(&cola, cudaStreamNonBlocking);
    std::printf("%8s %14s %14s %16s %16s %14s\n", "kernels", "capturar", "instanciar", "primera vez", "las demas", "uno a uno");
    for (int kernels : {1, 20, 200}) {
        double mejor[5];
        std::fill_n(mejor, 5, 1e9);
        for (int vez = 0; vez < 300; ++vez) {
            cudaGraph_t dibujo;
            cudaGraphExec_t grafo;
            const double estos[] = {
                micros([&] {
                    cudaStreamBeginCapture(cola, cudaStreamCaptureModeGlobal);
                    for (int k = 0; k < kernels; ++k) nada<<<1, 1, 0, cola>>>();
                    cudaStreamEndCapture(cola, &dibujo);
                }),
                micros([&] { cudaGraphInstantiate(&grafo, dibujo, 0); }),
                micros([&] { cudaGraphLaunch(grafo, cola), cudaStreamSynchronize(cola); }),
                micros([&] { cudaGraphLaunch(grafo, cola), cudaStreamSynchronize(cola); }),
                micros([&] {
                    for (int k = 0; k < kernels; ++k) nada<<<1, 1, 0, cola>>>();
                    cudaStreamSynchronize(cola);
                }),
            };
            for (int c = 0; c < 5; ++c) mejor[c] = std::min(mejor[c], estos[c]);
            cudaGraphExecDestroy(grafo);
            cudaGraphDestroy(dibujo);
        }
        std::printf("%8d %11.0f us %11.0f us %13.0f us %13.0f us %11.0f us\n", kernels, mejor[0], mejor[1], mejor[2], mejor[3], mejor[4]);
    }
}
