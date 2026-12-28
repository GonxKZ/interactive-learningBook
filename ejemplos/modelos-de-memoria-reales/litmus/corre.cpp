// Repite una prueba y cuenta en qué acaba. Cada vuelta usa variables suyas.
#include "pruebas.hpp"

#include <pthread.h>
#include <sched.h>

#include <cstdio>
#include <cstdlib>
#include <map>
#include <string>
#include <thread>
#include <vector>

static constexpr int VUELTAS = 1 << 16, TANDAS = 16;

static void quedate_en(int cpu) {
    cpu_set_t cual;
    CPU_ZERO(&cual);
    CPU_SET(cpu, &cual);
    pthread_setaffinity_np(pthread_self(), sizeof cual, &cual);
}

int main(int cuantos, char** palabras) {
    const Prueba* prueba = &pruebas[0];
    for (const Prueba& una : pruebas)
        if (cuantos > 1 && std::string(palabras[1]) == una.nombre)
            prueba = &una;
    const int hilos = prueba->hilos;
    std::vector<int> cpus{2, 4, 6, 0};
    for (int i = 2; i < cuantos; ++i) cpus[i - 2] = std::atoi(palabras[i]);

    std::map<std::string, long> finales;
    std::string buscado;
    for (int i = 0; i < prueba->registros + prueba->mira_x; ++i)
        buscado += std::to_string(prueba->buscado[i]) + "  ";
    finales[buscado] = 0;

    // region: vueltas
    for (int tanda = 0; tanda < TANDAS; ++tanda) {
        std::vector<Memoria> memoria(VUELTAS);
        std::vector<Lecturas> lecturas(VUELTAS * hilos);
        alignas(64) std::atomic<long> han_llegado{0};
        std::vector<std::jthread> todos;
        for (int h = 0; h < hilos; ++h)
            todos.emplace_back([&, h] {
                quedate_en(cpus[h]);
                unsigned azar = 1 + h + 7 * tanda;
                for (long i = 0; i < VUELTAS; ++i) {
                    han_llegado.fetch_add(1);
                    while (han_llegado.load() < (i + 1) * hilos) {}
                    azar = azar * 1103515245 + 12345;
                    for (unsigned n = azar >> 27; n > 0; --n)
                        asm volatile("");  // un rato distinto cada vez
                    prueba->codigo[h](memoria[i], lecturas[i * hilos + h]);
                }
            });
        todos.clear();  // espera a todos
        // endregion
        for (int i = 0; i < VUELTAS; ++i) {
            std::string final;
            for (int k = 0; k < prueba->registros; ++k) {
                auto [hilo, cual] = prueba->de_quien[k];
                final += std::to_string(lecturas[i * hilos + hilo].r[cual]) +
                         "  ";
            }
            if (prueba->mira_x)
                final += std::to_string(memoria[i].x.load()) + "  ";
            ++finales[final];
        }
    }

    std::printf("%s, %d vueltas\n", prueba->nombre, VUELTAS * TANDAS);
    for (int k = 0; k < prueba->registros; ++k) std::printf("r%d ", k + 1);
    std::printf(prueba->mira_x ? "x\n" : "\n");
    for (const auto& [final, veces] : finales)
        std::printf("%s%8ld%s\n", final.c_str(), veces,
                    final == buscado ? "  <-" : "");
}
