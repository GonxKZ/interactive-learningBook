// Lo que cuesta cerrar y abrir si nadie más quiere entrar. El tiempo se
// da en intercambios: 1 es lo que tarda un solo xchg.
#include "cerrojos.h"
#include <algorithm>
#include <chrono>
#include <print>
#include <thread>

template <class Trabajo>
double tarda(Trabajo trabajo) {
    double mejor = 1e9;
    for (int tanda = 0; tanda < 2000; tanda++) {
        auto antes = std::chrono::steady_clock::now();
        for (int i = 0; i < 1000; i++) trabajo();
        std::chrono::duration<double> dura =
            std::chrono::steady_clock::now() - antes;
        mejor = std::min(mejor, dura.count());
    }
    return mejor;
}

double uno; // lo que tarda un xchg
template <class Cerrojo>
void fila(const char* nombre) {
    static Cerrojo c;
    double esto = tarda([] { c.lock(); c.unlock(); });
    std::println("{:14}{:4}{:8.1f}", nombre, sizeof c, esto / uno);
}

int main() {
    // Con un solo hilo en el proceso, std::mutex se ahorra el xchg.
    std::jthread([] {}).join();
    static std::atomic<int> x;
    uno = tarda([] { x.exchange(1); });
    std::println("{:14}{:>4}{:>8}", "", "bytes", "tarda");
    fila<Intercambio>("intercambio");
    fila<LeerAntes>("leer antes");
    fila<Tiquetes>("tiquetes");
    fila<Mcs>("MCS");
    fila<Duerme>("duerme");
    fila<std::mutex>("std::mutex");
}
