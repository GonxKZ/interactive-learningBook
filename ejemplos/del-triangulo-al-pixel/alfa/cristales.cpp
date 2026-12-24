// Dos cristales de color delante de una pared blanca.
#include <algorithm>
#include <array>
#include <print>
#include <string>
#include <vector>

// region: pixel
struct Pixel {
    double r, v, a, alfa;  // premultiplicado
};
Pixel sobre(Pixel d, Pixel f) {
    const double q = 1 - d.alfa;
    return {d.r + f.r * q, d.v + f.v * q, d.a + f.a * q,
            d.alfa + f.alfa * q};
}
// endregion

constexpr Pixel BLANCO{1, 1, 1, 1}, ROJO{0.6, 0, 0, 0.6}, AZUL{0, 0, 0.6, 0.6};

void ensena(std::string_view como, Pixel p) {
    std::println("{:<34}({:3.0f}, {:3.0f}, {:3.0f})", como, 255 * p.r, 255 * p.v, 255 * p.a);
}

// Un cristal es un color y una distancia que cambia con la columna.
struct Cristal {
    Pixel color;
    double izquierda, derecha;
    double z(int c) const { return izquierda + (derecha - izquierda) * (c + 0.5) / 32; }
};

int main() {
    ensena("el rojo delante, pintado al final", sobre(ROJO, sobre(AZUL, BLANCO)));
    ensena("el rojo delante, pintado antes", sobre(AZUL, sobre(ROJO, BLANCO)));
    // region: con-profundidad
    double fondo = 1e9;
    Pixel p = BLANCO;
    for (auto [color, z] : {std::pair{ROJO, 1.0}, std::pair{AZUL, 2.0}})
        if (z < fondo) p = sobre(color, p), fondo = z;
    // endregion
    ensena("lo mismo, y apuntando profundidad", p);

    // Dos cristales que se cruzan. r es rojo delante y a, azul delante.
    const Cristal rojo{ROJO, 1, 3}, azul{AZUL, 3, 1};
    std::string bien, rojo_antes, azul_antes;
    int mal_rojo = 0, mal_azul = 0;
    for (int c = 0; c < 32; ++c) {
        const char delante = rojo.z(c) < azul.z(c) ? 'r' : 'a';
        bien += delante, rojo_antes += 'a', azul_antes += 'r';
        mal_rojo += delante != 'a', mal_azul += delante != 'r';
    }
    std::println("\ncada píxel por su cuenta   {}", bien);
    std::println("primero el rojo entero     {}  {} mal", rojo_antes, mal_rojo);
    std::println("primero el azul entero     {}  {} mal", azul_antes, mal_azul);
}
