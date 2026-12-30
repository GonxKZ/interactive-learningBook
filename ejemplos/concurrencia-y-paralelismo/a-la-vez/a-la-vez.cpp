// Cada hilo sube su contador y mira a menudo si el del otro se ha movido.
#include <algorithm>
#include <array>
#include <atomic>
#include <print>
#include <sched.h>
#include <thread>

constexpr int tramos = 200, miradas = 1000;
constexpr int pasos = 200;  // lo que sube el suyo entre una mirada y otra

struct alignas(64) Contador {
    std::atomic<long> valor;
};
std::array<Contador, 2> contador;
std::atomic<int> dentro;

void quedate_en(int cpu) {
    cpu_set_t esta;
    CPU_ZERO(&esta);
    CPU_SET(cpu, &esta);
    sched_setaffinity(0, sizeof esta, &esta);
}

// region: mirar
void mira(int yo, int cpu, int& mejor) {
    quedate_en(cpu);
    dentro++;
    while (dentro < 2) std::this_thread::yield();
    long antes = contador[1 - yo].valor;
    for (int t = 0; t < tramos; t++) {
        int se_movio = 0;
        for (int i = 0; i < miradas; i++) {
            for (int j = 0; j < pasos; j++)
                contador[yo].valor.fetch_add(1, std::memory_order_relaxed);
            long ahora = contador[1 - yo].valor;
            if (ahora != antes) se_movio++;
            antes = ahora;
        }
        mejor = std::max(mejor, se_movio);
    }
}
// endregion

void probar(const char* donde, int una, int otra) {
    int a = 0, b = 0;
    dentro = 0;
    {
        std::jthread uno{mira, 0, una, std::ref(a)};
        std::jthread dos{mira, 1, otra, std::ref(b)};
    }
    std::println("{}: {} de {}", donde, std::max(a, b), miradas);
}

int main() {
    probar("en un procesador", 2, 2);
    probar("en dos", 2, 4);
}
