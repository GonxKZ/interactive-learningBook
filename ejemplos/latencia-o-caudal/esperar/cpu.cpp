#include <algorithm>
#include <chrono>
#include <cstdio>
#include <numeric>
#include <random>
#include <vector>

// region: sigue
unsigned sigue(const unsigned* donde, unsigned pasos) {
    unsigned i = 0;
    for (unsigned k = 0; k < pasos; k++) i = donde[i];
    return i;
}
// endregion

// Una casilla de cada 64 bytes, en un orden al azar que pasa por todas.
std::vector<unsigned> revuelve(size_t bytes) {
    constexpr size_t salto = 16;
    std::vector<unsigned> orden(bytes / 4 / salto), donde(bytes / 4);
    std::iota(orden.begin(), orden.end(), 0u);
    std::shuffle(orden.begin(), orden.end(), std::mt19937{7});
    for (size_t k = 0; k < orden.size(); k++)
        donde[orden[k] * salto] = orden[(k + 1) % orden.size()] * salto;
    return donde;
}

int main(int argc, char**) {
    for (size_t kib : {16, 1024, 262144}) {
        std::vector<unsigned> donde = revuelve(kib * 1024);
        if (argc > 1) {  // cuántas casillas se visitan antes de volver a la primera
            unsigned vueltas = 1;
            for (unsigned i = donde[0]; i != 0; i = donde[i]) vueltas++;
            std::printf("%6zu KiB  %7u casillas, una detrás de otra\n", kib, vueltas);
            continue;
        }
        constexpr unsigned pasos = 20'000'000;
        double mejor = 1e30;
        unsigned final = 0;
        for (int vez = 0; vez < 5; vez++) {
            auto antes = std::chrono::steady_clock::now();
            final += sigue(donde.data(), pasos);
            std::chrono::duration<double, std::nano> ns = std::chrono::steady_clock::now() - antes;
            mejor = std::min(mejor, ns.count());
        }
        std::printf("%6zu KiB  %6.1f ns%s\n", kib, mejor / pasos, final == 1 ? "." : "");
    }
}
