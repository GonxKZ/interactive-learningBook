// Dos hilos suman diez millones cada uno leyendo y guardando por separado.
#include <algorithm>
#include <atomic>
#include <print>
#include <sched.h>
#include <sys/resource.h>
#include <thread>

constexpr int cada_uno = 10'000'000;
std::atomic<int> contador;

void quedate_en(int cpu) {
    cpu_set_t esta;
    CPU_ZERO(&esta);
    CPU_SET(cpu, &esta);
    sched_setaffinity(0, sizeof esta, &esta);
}

// region: suma
template <std::memory_order orden>
void suma(int cpu, int& ajenos) {
    quedate_en(cpu);
    int lo_mio = 0;
    for (int i = 0; i < cada_uno; i++) {
        int leido = contador.load(std::memory_order_relaxed);
        if (leido != lo_mio) ajenos++;
        lo_mio = leido + 1;
        contador.store(lo_mio, orden);
    }
}
// endregion

// Las veces que el sistema le ha quitado el turno a este hilo.
long cortes() {
    rusage uso;
    getrusage(RUSAGE_THREAD, &uso);
    return uso.ru_nivcsw;
}

template <std::memory_order orden>
long probar(const char* que, int una, int otra) {
    int menos = 2 * cada_uno, a = 0, b = 0;
    long quitado_a = 0, quitado_b = 0;
    for (int vez = 0; vez < 5; vez++) {
        contador = 0;
        {
            std::jthread uno{[&] {
                suma<orden>(una, a);
                quitado_a += cortes();
            }};
            std::jthread dos{[&] {
                suma<orden>(otra, b);
                quitado_b += cortes();
            }};
        }
        menos = std::min(menos, contador.load());
    }
    std::println("{:26} {:12} {:14}", que, menos, (a + b) / 5);
    return (quitado_a + quitado_b) / 5;
}

int main() {
    std::println("{:26} {:>12} {:>14}", "", "el peor", "ajenos");
    probar<std::memory_order_relaxed>("dos núcleos, relaxed", 2, 4);
    probar<std::memory_order_seq_cst>("dos núcleos, seq_cst", 2, 4);
    long quitado =
        probar<std::memory_order_relaxed>("un procesador, relaxed", 2, 2);
    std::println("  y se quitan el turno {} veces por intento", quitado);
}
