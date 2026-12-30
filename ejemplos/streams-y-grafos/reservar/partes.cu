#include <chrono>
#include <cstdio>

__global__ void usar(char *memoria) { memoria[0] = 1; }

int main() {
    cudaStream_t cola;
    cudaStreamCreateWithFlags(&cola, cudaStreamNonBlocking);
    const int VUELTAS = 300;
    const size_t BYTES = 1 << 20;
    char *memoria;
    double partes[4];
    // Lo que tarda cada llamada, sumado en todas las vueltas.
    auto cronometrar = [&](int parte, auto &&llamada) {
        auto antes = std::chrono::steady_clock::now();
        llamada();
        std::chrono::duration<double, std::micro> t = std::chrono::steady_clock::now() - antes;
        partes[parte] += t.count();
    };
    std::printf("%-10s %12s %12s %12s %12s\n", "", "pedir", "lanzar", "soltar", "esperar");
    for (bool async : {false, true}) {
        for (double &parte : partes) parte = 0;
        cudaDeviceSynchronize();
        for (int vuelta = 0; vuelta < VUELTAS; ++vuelta) {
            cronometrar(0, [&] { async ? cudaMallocAsync(&memoria, BYTES, cola) : cudaMalloc(&memoria, BYTES); });
            cronometrar(1, [&] { usar<<<1, 1, 0, cola>>>(memoria); });
            cronometrar(2, [&] { async ? cudaFreeAsync(memoria, cola) : cudaFree(memoria); });
            cronometrar(3, [&] { cudaStreamSynchronize(cola); });
        }
        std::printf("%-10s", async ? "Async" : "cudaMalloc");
        for (double parte : partes) std::printf(" %9.1f us", parte / VUELTAS);
        std::printf("\n");
    }
}
