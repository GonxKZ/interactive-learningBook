// Dos hilos cogen los mismos dos cerrojos en distinto orden. Si el
// segundo está cogido, sueltan el primero y vuelven a empezar.
#include <algorithm>
#include <atomic>
#include <mutex>
#include <print>
#include <random>
#include <sched.h>
#include <string_view>
#include <thread>
#include <vector>
#include <x86intrin.h>

constexpr int CITAS = 1000, BASTANTES = 10'000;
constexpr unsigned long RATO = 2000;  // en tics del reloj del procesador
bool al_azar = false;

void espera(unsigned long tics) {
    for (auto fin = __rdtsc() + tics; __rdtsc() < fin;) _mm_pause();
}

void quedate_en(int cpu) {
    cpu_set_t cual;
    CPU_ZERO(&cual);
    CPU_SET(cpu, &cual);
    sched_setaffinity(0, sizeof cual, &cual);
}

// region: intenta
/** Coge los dos y dice cuántas veces lo ha intentado. */
int coge(std::mutex& primero, std::mutex& segundo, auto& dado) {
    for (int intentos = 1;; intentos++) {
        primero.lock();
        espera(RATO);  // lo que haya que hacer con el primero
        if (segundo.try_lock() || intentos == BASTANTES) return intentos;
        primero.unlock();
        if (al_azar) espera(dado() % (4 * RATO));
    }
}
// endregion

int main(int cuantas, char** palabra) {
    al_azar = cuantas > 1 && std::string_view{palabra[1]} == "azar";
    std::mutex uno, otro;
    std::atomic<int> llegan = 0, salen = 0;
    std::vector<int> intentos[2];
    auto hilo = [&](int yo, std::mutex& primero, std::mutex& segundo) {
        quedate_en(2 + 2 * yo);
        std::minstd_rand dado(yo + 1);
        for (int cita = 1; cita <= CITAS; cita++) {
            llegan++;
            while (llegan.load() < 2 * cita) {}
            int van = coge(primero, segundo, dado);
            intentos[yo].push_back(van);
            if (van < BASTANTES) segundo.unlock();
            primero.unlock();
            salen++;
            while (salen.load() < 2 * cita) {}
        }
    };
    {
        std::jthread x{hilo, 0, std::ref(uno), std::ref(otro)};
        std::jthread y{hilo, 1, std::ref(otro), std::ref(uno)};
    }
    int una = 0, pocas = 0, muchas = 0, ninguna = 0;
    for (int c = 0; c < CITAS; c++) {
        int peor = std::max(intentos[0][c], intentos[1][c]);
        (peor == 1             ? una
         : peor <= 10          ? pocas
         : peor < BASTANTES    ? muchas
                               : ninguna)++;
    }
    std::println("a la primera           {:5}", una);
    std::println("entre 2 y 10 intentos  {:5}", pocas);
    std::println("más de 10              {:5}", muchas);
    std::println("diez mil y nada        {:5}", ninguna);
}
