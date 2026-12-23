#include <algorithm>
#include <chrono>
#include <cmath>
#include <print>
#include <thread>

using Reloj = std::chrono::steady_clock;
using Segundos = std::chrono::duration<double>;
using namespace std::chrono_literals;

constexpr double DT = 1.0 / 120;  // lo que avanza el mundo en cada paso

struct Bola {
    double x = 1.0, v = 0.0;
};

void paso(Bola& bola, double dt) {
    bola.v += -1000.0 * bola.x * dt;
    bola.x += bola.v * dt;
}

// region: mezclar
Bola mezclar(const Bola& previo, const Bola& actual, double parte) {
    return {previo.x + (actual.x - previo.x) * parte,
            previo.v + (actual.v - previo.v) * parte};
}
// endregion

int main() {
    Bola previo, actual;
    int imagenes = 0;
    double lejos = 0;
    bool jugando = true;
    auto leer_entrada = [&] { jugando = imagenes < 60; };
    auto dibujar = [&](const Bola& bola) {
        lejos = std::max(lejos, std::abs(bola.x));
        // Una imagen de cada diez se atasca y tarda siete veces más.
        std::this_thread::sleep_for(++imagenes % 10 == 0 ? 100ms : 14ms);
    };

    // region: bucle
    double acumulado = 0;
    auto antes = Reloj::now();
    while (jugando) {
        auto ahora = Reloj::now();
        Segundos dura = ahora - antes;
        antes = ahora;
        acumulado += std::min(dura.count(), 0.25);

        leer_entrada();
        while (acumulado >= DT) {
            previo = actual;
            paso(actual, DT);
            acumulado -= DT;
        }
        double parte = acumulado / DT;
        dibujar(mezclar(previo, actual, parte));
    }
    // endregion
    std::println("60 imágenes, y la bola no ha pasado de {:.1f} m", lejos);
}
