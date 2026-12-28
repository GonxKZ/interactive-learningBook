// Un hilo entra y sale de un cerrojo sin parar. Otro llega de vez en
// cuando y pide entrar una vez. ¿Cuántas veces se le cuela el primero?
#include <algorithm>
#include <atomic>
#include <chrono>
#include <mutex>
#include <print>
#include <sched.h>
#include <thread>
#include <vector>

using namespace std::chrono_literals;

// region: turnos
class PorTurno {
    std::atomic<unsigned> siguiente = 0, toca = 0;

  public:
    void lock() {
        unsigned mio = siguiente.fetch_add(1);
        for (unsigned va = toca; va != mio; va = toca) toca.wait(va);
    }
    void unlock() {
        toca.fetch_add(1);
        toca.notify_all();
    }
};
// endregion

void quedate_en(int cpu) {
    cpu_set_t cual;
    CPU_ZERO(&cual);
    CPU_SET(cpu, &cual);
    sched_setaffinity(0, sizeof cual, &cual);
}

void trabaja() {
    auto fin = std::chrono::steady_clock::now() + 20us;
    while (std::chrono::steady_clock::now() < fin) {}
}

// region: hilos
template <class Cerrojo>
void prueba(const char* nombre) {
    Cerrojo cerrojo;
    std::atomic<bool> basta = false;
    std::atomic<int> entradas = 0;
    std::vector<int> colados;
    std::jthread acapara{[&] {
        quedate_en(2);
        while (!basta) {
            std::lock_guard dentro{cerrojo};
            entradas++;
            trabaja();
        }
    }};
    std::jthread visita{[&] {
        quedate_en(4);
        for (int i = 0; i < 500; i++) {
            std::this_thread::sleep_for(100us);
            int antes = entradas;
            std::lock_guard dentro{cerrojo};
            colados.push_back(entradas - antes);
        }
        basta = true;
    }};
    visita.join();
    // endregion
    std::ranges::sort(colados);
    std::println("{:14}{:8}{:14}{:9}", nombre, colados[250], colados[450],
                 colados.back());
}

int main() {
    std::println("{:14}{:>8}{:>14}{:>9}", "", "la mitad", "9 de cada 10",
                 "la peor");
    prueba<std::mutex>("std::mutex");
    prueba<PorTurno>("por turno");
}
