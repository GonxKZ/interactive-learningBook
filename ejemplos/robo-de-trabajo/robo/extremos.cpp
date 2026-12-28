#include <atomic>
#include <deque>
#include <mutex>
#include <optional>
#include <print>
#include <random>
#include <thread>
#include <vector>

#include "dibujo.h"

struct Trozo { int desde, hasta; };

// Una cola con cerrojo, que deja robar por el extremo que se quiera.
struct Cola {
    std::deque<Trozo> dentro;
    std::mutex cerrojo;
    void mete(Trozo t) {
        std::scoped_lock l(cerrojo);
        dentro.push_back(t);
    }
    std::optional<Trozo> coge(bool por_arriba) {
        std::scoped_lock l(cerrojo);
        if (dentro.empty()) return std::nullopt;
        const Trozo t = por_arriba ? dentro.front() : dentro.back();
        if (por_arriba) dentro.pop_front();
        else dentro.pop_back();
        return t;
    }
};

void prueba(const char* nombre, bool por_arriba) {
    constexpr int filas = lado;
    std::vector<Cola> colas(8);
    std::atomic<int> quedan{filas};
    std::atomic<long> robos{0}, robadas{0};
    colas[0].mete({0, filas});
    std::vector<std::jthread> hilos;
    for (unsigned h = 0; h < colas.size(); ++h)
        hilos.emplace_back([&, h] {
            std::minstd_rand dado(h + 1);
            while (quedan > 0) {
                // region: vuelta
                auto trozo = colas[h].coge(false);
                if (!trozo) {
                    const auto victima = dado() % colas.size();
                    trozo = colas[victima].coge(por_arriba);
                    if (!trozo) {
                        std::this_thread::yield();
                        continue;
                    }
                    ++robos;
                    robadas += trozo->hasta - trozo->desde;
                }
                auto [desde, hasta] = *trozo;
                while (hasta - desde > 1) {
                    const int medio = desde + (hasta - desde) / 2;
                    colas[h].mete({medio, hasta});
                    hasta = medio;
                }
                volatile long guarda = pinta(desde, 0, lado);
                (void)guarda;
                --quedan;
                // endregion
            }
        });
    hilos.clear();
    std::println("{:<12}{:>7}{:>17.1f}", nombre, robos.load(),
                 static_cast<double>(robadas) / static_cast<double>(robos));
}

int main() {
    std::println("{:<12}{:>7}{:>17}", "roban", "robos", "filas por robo");
    for (int ronda = 0; ronda < 3; ++ronda) {
        prueba("por arriba", true);
        prueba("por abajo", false);
    }
}
