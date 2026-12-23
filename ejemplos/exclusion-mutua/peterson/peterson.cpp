// Peterson de verdad: dos hilos, cuatro maneras de pedir el orden.
#include <atomic>
#include <print>
#include <sched.h>
#include <thread>

constexpr int tandas = 400, por_tanda = 25'000;
alignas(64) std::atomic<int> bandera[2];
alignas(64) std::atomic<int> turno;
alignas(64) std::atomic<int> contador;

void quedate_en(int cpu) {
    cpu_set_t esta;
    CPU_ZERO(&esta);
    CPU_SET(cpu, &esta);
    sched_setaffinity(0, sizeof esta, &esta);
}

// region: entra
template <std::memory_order guardar, std::memory_order mirar, bool valla>
void entra(int yo) {
    int otro = 1 - yo;
    bandera[yo].store(1, guardar);
    turno.store(otro, guardar);
    if (valla) std::atomic_thread_fence(std::memory_order_seq_cst);
    while (bandera[otro].load(mirar) == 1 && turno.load(mirar) == otro) {}
}

template <std::memory_order guardar, std::memory_order mirar, bool valla>
void hilo(int cpu, int yo) {
    quedate_en(cpu);
    for (int i = 0; i < por_tanda; i++) {
        entra<guardar, mirar, valla>(yo);
        int leido = contador.load(std::memory_order_relaxed);
        contador.store(leido + 1, std::memory_order_relaxed);
        bandera[yo].store(0, std::memory_order_release);
    }
}
// endregion

template <std::memory_order guardar, std::memory_order mirar, bool valla>
void probar(const char* que) {
    int perdidas = 0, malas = 0;
    for (int tanda = 0; tanda < tandas; tanda++) {
        contador = 0;
        {
            std::jthread a{hilo<guardar, mirar, valla>, 2, 0};
            std::jthread b{hilo<guardar, mirar, valla>, 4, 1};
        }
        int faltan = 2 * por_tanda - contador;
        perdidas += faltan;
        malas += faltan > 0;
    }
    std::println("{:26} {:9} {:14}", que, perdidas, malas);
}

int main() {
    using enum std::memory_order;
    std::println("{:26} {:>9} {:>14}", "", "perdidas", "tandas malas");
    probar<relaxed, relaxed, false>("relaxed");
    probar<release, acquire, false>("release y acquire");
    probar<seq_cst, seq_cst, false>("seq_cst");
    probar<release, acquire, true>("con una valla");
}
