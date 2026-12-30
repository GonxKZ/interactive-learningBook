#include "estadistica.hpp"
#include "medir.hpp"
#include <algorithm>
#include <cstdint>
#include <cstdio>
#include <fstream>
#include <random>
#include <string>
#include <vector>

constexpr int N = 1024;
alignas(64) float entran[N], salen[N];

// region: versiones
[[gnu::noipa]] void entre_ocho(float* salen, const float* entran) {
    for (int i = 0; i < N; i++) salen[i] = entran[i] / 8.0f;
}
[[gnu::noipa]] void por_un_octavo(float* salen, const float* entran) {
    for (int i = 0; i < N; i++) salen[i] = entran[i] * 0.125f;
}
[[gnu::noipa]] void entre_siete(float* salen, const float* entran) {
    for (int i = 0; i < N; i++) salen[i] = entran[i] / 7.0f;
}
// endregion

// region: banco
using Version = void (*)(float*, const float*);

double medir(Version version) {
    std::uint64_t antes = ciclos();
    for (int i = 0; i < 1000; i++) version(salen, entran);
    return (ciclos() - antes) / 1000.0;
}

void comparar(const char* titulo, Version a, Version b) {
    std::vector<int> orden(60);
    for (int i = 0; i < 60; i++) orden[i] = i % 2;
    std::mt19937 azar(7);
    std::shuffle(orden.begin(), orden.end(), azar);

    medir(a), medir(b);  // la primera de cada una no se apunta
    std::vector<double> x[2];
    for (int cual : orden) x[cual].push_back(medir(cual ? b : a));

    Intervalo ia = de_la_mediana(x[0]), ib = de_la_mediana(x[1]);
    std::printf("\n%s\n", titulo);
    for (int cual : {0, 1}) {
        auto [desde, hasta] = cual ? ib : ia;
        std::printf("%c  %6.1f a %6.1f  |", "AB"[cual], desde, hasta);
        for (double una : x[cual]) std::printf(" %.0f", una);
        std::puts("");
    }
    std::puts(separados(ia, ib) ? "se distinguen" : "no se distinguen");
}
// endregion

// region: informe
int main() {
    fijar();
    std::string carga;
    std::getline(std::ifstream("/proc/loadavg"), carga);
    std::printf("GCC %s, procesador %d, carga %s\n", __VERSION__,
                sched_getcpu(), carga.c_str());
    comparar("A: x / 8     B: x * 0.125", entre_ocho, por_un_octavo);
    comparar("A: x / 8     B: x / 7", entre_ocho, entre_siete);
}
// endregion
