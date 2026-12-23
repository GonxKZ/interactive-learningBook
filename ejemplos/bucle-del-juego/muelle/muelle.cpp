#include <algorithm>
#include <cmath>
#include <print>

struct Bola {
    double x = 1.0;  // metros desde el centro
    double v = 0.0;  // metros por segundo
};

// region: paso
void paso(Bola& bola, double dt) {
    double aceleracion = -1000.0 * bola.x;  // el muelle tira hacia el centro
    bola.v += aceleracion * dt;
    bola.x += bola.v * dt;
}
// endregion

// region: dos-segundos
// Dos segundos de juego. Devuelve lo más lejos del centro que ha llegado la bola.
double mas_lejos(int imagenes_por_segundo) {
    Bola bola;
    double lejos = bola.x;
    for (int i = 0; i < 2 * imagenes_por_segundo; i++) {
        paso(bola, 1.0 / imagenes_por_segundo);
        lejos = std::max(lejos, std::abs(bola.x));
    }
    return lejos;
}
// endregion

int main(int argc, char**) {
    if (argc == 1) {
        for (int ritmo : {120, 60, 30})
            std::println("{:3} imágenes por segundo: {:.2f} m", ritmo, mas_lejos(ritmo));
        return 0;
    }
    std::println(" 15 imágenes por segundo: {:.0f} m", mas_lejos(15));
}
