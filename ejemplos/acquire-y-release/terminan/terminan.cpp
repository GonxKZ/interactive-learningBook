#include <atomic>
#include <print>
#include <thread>
#include <vector>
using enum std::memory_order;

#ifdef RELAJADO
constexpr auto al_sumar = relaxed, al_mirar = relaxed;
#else
constexpr auto al_sumar = release, al_mirar = acquire;
#endif

constexpr int HILOS = 4;
int parte[HILOS]; // cada hilo escribe la suya, y main las lee todas
std::atomic<int> hechos = 0;

void trabaja(int yo) {
    for (int n = yo; n < 1000; n += HILOS) parte[yo] += n;
    hechos.fetch_add(1, al_sumar);
}

int main() {
    std::vector<std::jthread> hilos;
    for (int yo = 0; yo < HILOS; yo++) hilos.emplace_back(trabaja, yo);
    while (hechos.load(al_mirar) < HILOS) {}
    std::println("{}", parte[0] + parte[1] + parte[2] + parte[3]);
}
