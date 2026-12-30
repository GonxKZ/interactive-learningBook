// Un hilo escribe cuatro números iguales, cada vez otros, y tres los leen.
#include "seqlock.h"
#include <print>
#include <thread>
#include <vector>

constexpr int lecturas = 1'000'000;

bool a_medias(const Datos& d) {
    return d[0] != d[1] || d[1] != d[2] || d[2] != d[3];
}

int main() {
    Seqlock seqlock;
    std::atomic<int> leen = 3;
    std::atomic<long> sueltas = 0, malas = 0, repite = 0;
    std::jthread escritor{[&] {
        for (long n = 1; leen > 0; n++) seqlock.escribe({n, n, n, n});
    }};
    std::vector<std::jthread> lectores;
    for (int i = 0; i < 3; i++) lectores.emplace_back([&] {
        Datos d;
        for (int k = 0; k < lecturas; k++) {
            seqlock.copia_sin_mirar(d);
            sueltas += a_medias(d);
        }
        for (int k = 0; k < lecturas; k++) {
            while (!seqlock.intenta(d)) repite++;
            malas += a_medias(d);
        }
        leen--;
    });
    lectores.clear();
    escritor.join();
    std::println("tres millones de lecturas de cada clase");
    std::println("sin mirar el número: {} a medias", sueltas.load());
    std::println("mirándolo: {} a medias, y {} intentos de más",
                 malas.load(), repite.load());
}
