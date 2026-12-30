#include <algorithm>
#include <print>

constexpr double dt = 1.0 / 60, radio = 0.1;

// Devuelve si la pelota acaba debajo del suelo.
// region: discreto
bool aPasos(double y, double v, double grosor, int trozos) {
    while (y > -grosor - radio) {
        for (int k = 0; k < trozos; ++k) {
            y -= v * dt / trozos;
            // Lo que hay que moverla para sacarla por cada lado.
            const double porArriba = radio - y;
            const double porAbajo = y + grosor + radio;
            if (porArriba > 0 && porAbajo > 0) return porAbajo < porArriba;
        }
    }
    return true;
}
// endregion

// region: especulativo
bool especulando(double y, double v) {
    for (int paso = 0; paso < 1000; ++paso) {
        const double hueco = y - radio;
        v = std::min(v, hueco / dt);  // no más deprisa que el hueco
        y -= v * dt;
    }
    return y < radio - 1e-9;
}
// endregion

int main() {
    std::println("de cada 100 pelotas, las que acaban debajo de un suelo de 10 cm");
    std::println("{:>9} {:>10} {:>12} {:>14} {:>14}", "m/s", "tal cual",
                 "de 1 metro", "cuatro trozos", "especulando");
    for (const double v : {5.0, 10.0, 15.0, 20.0, 40.0, 80.0, 300.0}) {
        int cual[4]{};
        constexpr int salidas = 10'000;
        for (int k = 0; k < salidas; ++k) {
            const double y = 10 + v * dt * (k + 0.5) / salidas;
            cual[0] += aPasos(y, v, 0.1, 1);
            cual[1] += aPasos(y, v, 1, 1);
            cual[2] += aPasos(y, v, 0.1, 4);
            cual[3] += especulando(y, v);
        }
        std::println("{:>9} {:>10.0f} {:>12.0f} {:>14.0f} {:>14.0f}", v,
                     100.0 * cual[0] / salidas, 100.0 * cual[1] / salidas,
                     100.0 * cual[2] / salidas, 100.0 * cual[3] / salidas);
    }
}
