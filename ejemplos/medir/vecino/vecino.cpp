#include "medir.hpp"
#include <atomic>
#include <cstdint>
#include <cstdio>
#include <fstream>
#include <map>
#include <string>
#include <thread>

constexpr int N = 1024;
alignas(64) float entran[N], salen[N];

[[gnu::noipa]] void sumar_uno(float* salen, const float* entran) {
    for (int i = 0; i < N; i++) salen[i] = entran[i] + 1.0f;
}

void ir_a(int procesador) {
    cpu_set_t uno;
    CPU_ZERO(&uno);
    CPU_SET(procesador, &uno);
    sched_setaffinity(0, sizeof uno, &uno);
}

// region: hermano
// El otro procesador del mismo núcleo, según Linux.
int hermano(int procesador) {
    std::ifstream lista("/sys/devices/system/cpu/cpu" +
                        std::to_string(procesador) +
                        "/topology/thread_siblings_list");
    int uno, otro;
    char separa;
    lista >> uno >> separa >> otro;
    return uno == procesador ? otro : uno;
}
// endregion

// region: contar
// Cuántas veces ha salido cada tiempo, de diez en diez ciclos.
std::map<int, int> contar() {
    std::map<int, int> veces;
    for (int vez = 0; vez < 100'000; vez++) {
        std::uint64_t antes = ciclos();
        for (int i = 0; i < 20; i++) sumar_uno(salen, entran);
        veces[(ciclos() - antes) / 20 / 10]++;
    }
    return veces;
}
// endregion

void pintar(const char* titulo, const std::map<int, int>& veces) {
    std::puts(titulo);
    int resto = 0;
    for (auto [decena, cuantas] : veces) {
        if (cuantas < 1000) resto += cuantas;
        else std::printf("%4d %6d %s\n", decena * 10, cuantas,
                         std::string(cuantas / 1500, '#').c_str());
    }
    std::printf("otro %6d\n", resto);
}

// region: main
int main() {
    int este = sched_getcpu();
    ir_a(este);
    pintar("sin tocar nada", contar());

    std::atomic<bool> basta = false;
    std::thread vecino([&] {
        ir_a(hermano(este));
        for (long i = 0; !basta; i++) usar(i);
    });
    pintar("con un hilo al lado", contar());
    basta = true;
    vecino.join();
}
// endregion
