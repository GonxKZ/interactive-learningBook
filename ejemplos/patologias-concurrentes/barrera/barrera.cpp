// Unos hilos hacen rondas de un trabajo corto y se esperan al final de
// cada una. Solo pueden usar cuatro procesadores.
#include <algorithm>
#include <atomic>
#include <barrier>
#include <chrono>
#include <print>
#include <sched.h>
#include <thread>
#include <vector>

constexpr int RONDAS = 1000;

// region: gira
class Gira {
    const int cuantos;
    std::atomic<int> faltan, ronda = 0;

  public:
    explicit Gira(int n) : cuantos{n}, faltan{n} {}
    void arrive_and_wait() {
        const int esta = ronda;
        if (faltan.fetch_sub(1) == 1) {
            faltan = cuantos;
            ronda++;
        } else {
            while (ronda == esta) {}
        }
    }
};
// endregion

using Reloj = std::chrono::steady_clock;

void trabaja() {
    for (int i = 0; i < 200'000; i++) asm volatile("");
}

/** Lo que dura la ronda del medio, en microsegundos. */
template <class Barrera>
double dura(int hilos) {
    Barrera juntos(hilos);
    std::vector<double> rondas;
    auto hilo = [&](int yo) {
        auto antes = Reloj::now();
        for (int r = 0; r < RONDAS; r++) {
            trabaja();
            juntos.arrive_and_wait();
            if (yo != 0) continue;
            const auto ahora = Reloj::now();
            rondas.push_back(std::chrono::duration<double>(ahora - antes)
                                 .count() * 1e6);
            antes = ahora;
        }
    };
    {
        std::vector<std::jthread> todos;
        for (int h = 0; h < hilos; h++) todos.emplace_back(hilo, h);
    }
    std::ranges::sort(rondas);
    return rondas[RONDAS / 2];
}

int main() {
    cpu_set_t cuatro;
    CPU_ZERO(&cuatro);
    for (int cpu = 0; cpu < 4; cpu++) CPU_SET(cpu, &cuatro);
    sched_setaffinity(0, sizeof cuatro, &cuatro);
    // Con un hilo no hay a quién esperar, y la ronda es el trabajo.
    const double trabajo = dura<Gira>(1);
    std::println("{:>6}{:>10}{:>11}", "hilos", "girando", "durmiendo");
    for (int hilos : {1, 2, 4, 8, 16})
        std::println("{:>6}{:>10.1f}{:>11.1f}", hilos,
                     dura<Gira>(hilos) / trabajo,
                     dura<std::barrier<>>(hilos) / trabajo);
}
