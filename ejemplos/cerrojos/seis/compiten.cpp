// Ocho hilos quieren entrar todo el rato. Se cuenta cuántas veces tocan
// el cerrojo para cambiarlo, y a quién le va tocando.
#include "cerrojos.h"
#include <algorithm>
#include <cstdlib>
#include <print>
#include <sched.h>
#include <thread>
#include <vector>

constexpr int hilos = 8;
constexpr long entradas = 400'000;
int fuera = 20; // vueltas que da cada hilo entre salir y volver

void quedate_en(int cpu) {
    cpu_set_t esta;
    CPU_ZERO(&esta);
    CPU_SET(cpu, &esta);
    sched_setaffinity(0, sizeof esta, &esta);
}

template <class Cerrojo>
void fila(const char* nombre) {
    static Cerrojo c;
    // Todo esto solo se toca con el cerrojo cogido.
    alignas(64) long van = 0, repite = 0;
    long tocan = 0, llaman = 0;
    int anterior = -1;
    long de[hilos] = {};
    {
        std::vector<std::jthread> grupo;
        for (int yo = 0; yo < hilos; yo++)
            grupo.emplace_back([&, yo] {
                quedate_en(yo);
                for (bool sigue = true; sigue;) {
                    c.lock();
                    sigue = van < entradas;
                    if (sigue) {
                        van++;
                        de[yo]++;
                        repite += anterior == yo;
                        anterior = yo;
                    } else {
                        tocan += cambios;
                        llaman += llamadas;
                    }
                    c.unlock();
                    for (int i = 0; i < fuera; i++) asm volatile("");
                }
            });
    }
    std::println("{:14}{:10.1f}{:10.2f}{:9.0f} %{:12.0f} %", nombre,
                 1.0 * tocan / entradas, 1.0 * llaman / entradas,
                 100.0 * repite / entradas,
                 100.0 * hilos * std::ranges::min(de) / entradas);
}

int main(int cuantos, char** palabra) {
    if (cuantos > 1) fuera = std::atoi(palabra[1]);
    std::println("{:14}{:>10}{:>10}{:>11}{:>14}", "", "cambios",
                 "llamadas", "repite", "el que menos");
    fila<Intercambio>("intercambio");
    fila<LeerAntes>("leer antes");
    fila<Retroceso>("retroceso");
    fila<Tiquetes>("tiquetes");
    fila<Mcs>("MCS");
    fila<Duerme>("duerme");
    fila<DosFases>("dos fases");
}
