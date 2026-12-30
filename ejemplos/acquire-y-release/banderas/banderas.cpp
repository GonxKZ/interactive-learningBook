// Las dos banderas, un millón de rondas con cada orden. En cada ronda se
// cuenta si los dos hilos han leído un 0.
#include <atomic>
#include <print>
#include <thread>
#include <vector>
using enum std::memory_order;
using Orden = std::memory_order;

constexpr int RONDAS = 1'000'000;

struct alignas(64) Bandera {
    std::atomic<int> puesta = 0;
};

// region: ronda
template <Orden al_guardar, Orden al_mirar, bool con_valla>
int mira(Bandera &la_mia, Bandera &la_otra) {
    la_mia.puesta.store(1, al_guardar);
    if (con_valla) std::atomic_thread_fence(seq_cst);
    return la_otra.puesta.load(al_mirar);
}
// endregion

template <Orden al_guardar, Orden al_mirar, bool con_valla = false>
int dos_ceros() {
    std::vector<Bandera> x(RONDAS), y(RONDAS);
    std::vector<int> r1(RONDAS), r2(RONDAS);
    std::atomic<int> listos = 0;
    // Los dos salen a la vez en cada ronda.
    auto espera = [&](int ronda) {
        listos.fetch_add(1);
        while (listos.load() < 2 * ronda + 2) {}
    };
    std::jthread otro{[&] {
        for (int i = 0; i < RONDAS; i++) {
            espera(i);
            r2[i] = mira<al_guardar, al_mirar, con_valla>(y[i], x[i]);
        }
    }};
    for (int i = 0; i < RONDAS; i++) {
        espera(i);
        r1[i] = mira<al_guardar, al_mirar, con_valla>(x[i], y[i]);
    }
    otro.join();
    int veces = 0;
    for (int i = 0; i < RONDAS; i++) veces += r1[i] == 0 && r2[i] == 0;
    return veces;
}

int main() {
    std::println("de un millón de rondas, los dos ceros salen en");
    std::println("relaxed            {:7}", dos_ceros<relaxed, relaxed>());
    std::println("release, acquire   {:7}", dos_ceros<release, acquire>());
    std::println("seq_cst, acquire   {:7}", dos_ceros<seq_cst, acquire>());
    std::println("seq_cst            {:7}", dos_ceros<seq_cst, seq_cst>());
    std::println("relaxed y valla    {:7}",
                 dos_ceros<relaxed, relaxed, true>());
}
