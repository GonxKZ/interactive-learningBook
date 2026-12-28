#include <algorithm>
#include <chrono>
#include <cstdio>

__global__ void ocupar(long long ciclos) {
    for (long long antes = clock64(); clock64() - antes < ciclos;) {}
}

double milis(auto &&hacer) {
    double menor = 1e9;
    for (int vez = 0; vez < 10; ++vez) {
        cudaDeviceSynchronize();
        auto antes = std::chrono::steady_clock::now();
        hacer();
        cudaDeviceSynchronize();
        std::chrono::duration<double, std::milli> t = std::chrono::steady_clock::now() - antes;
        menor = std::min(menor, t.count());
    }
    return menor;
}

int main() {
    const long long CICLOS = 20'000'000;
    cudaStream_t uno, otro, suelto, suelto_otro;
    cudaStreamCreate(&uno);
    cudaStreamCreate(&otro);
    cudaStreamCreateWithFlags(&suelto, cudaStreamNonBlocking);
    cudaStreamCreateWithFlags(&suelto_otro, cudaStreamNonBlocking);
    for (int k = 0; k < 100; ++k) ocupar<<<1, 1>>>(20'000'000);  // que la GPU suba de reloj
    // region: tres
    auto tres = [&](cudaStream_t a, cudaStream_t b) {
        ocupar<<<1, 1, 0, a>>>(CICLOS);
        ocupar<<<1, 1>>>(CICLOS);  // no dice stream
        ocupar<<<1, 1, 0, b>>>(CICLOS);
    };
    // endregion
    std::printf("un kernel solo:                 %5.1f ms\n", milis([&] { ocupar<<<1, 1>>>(CICLOS); }));
    std::printf("tres, con cudaStreamCreate:     %5.1f ms\n", milis([&] { tres(uno, otro); }));
    std::printf("tres, con cudaStreamNonBlocking: %4.1f ms\n", milis([&] { tres(suelto, suelto_otro); }));
}
