#include <algorithm>
#include <array>
#include <bitset>
#include <cstdint>
#include <print>
#include <random>
#include <vector>

// El puerto son 256 por 256 casillas de 16 bytes, y hay que mandar al disco
// las que cambian. Cada envío lleva 32 bytes que dicen qué trozo es.
constexpr int LADO = 256, CASILLA = 16, SOBRE = 32;

// region: trozos
struct Resultado {
    long envios = 0, bytes = 0, banderas = 0;
};
// Una bandera por cada cuadro de `trozo` por `trozo` casillas.
Resultado manda(const std::vector<int>& cambian, int trozo) {
    const int por_lado = LADO / trozo;
    std::vector<bool> sucio(std::size_t(por_lado * por_lado));
    for (const int casilla : cambian) {
        const int x = casilla % LADO / trozo, y = casilla / LADO / trozo;
        sucio[std::size_t(y * por_lado + x)] = true;
    }
    Resultado r{.banderas = long(sucio.size() + 7) / 8};
    r.envios = std::ranges::count(sucio, true);
    r.bytes = r.envios * (SOBRE + trozo * trozo * CASILLA);
    return r;
}
// endregion

// region: cuando
// En cada fotograma cambian unas pocas casillas. `cada` dice cuántos
// fotogramas se deja pasar antes de mandar lo sucio.
void espera(int cada) {
    std::mt19937 azar{60};
    std::bitset<LADO * LADO> sucio;
    long total = 0, mayor = 0, perdidos = 0;
    int grua = LADO * LADO / 2;
    for (int f = 1; f <= 3600; ++f) {
        for (int i = 0; i < 4; ++i) {
            grua += int(azar() % 3) - 1 + (int(azar() % 3) - 1) * LADO;
            sucio.set(std::size_t(std::clamp(grua, 0, LADO * LADO - 1)));
        }
        if (f % cada == 0) {
            const long ahora = long(sucio.count()) * (SOBRE + CASILLA);
            total += ahora;
            mayor = std::max(mayor, ahora);
            sucio.reset();
        }
        perdidos = std::max(perdidos, long(sucio.count()));
    }
    std::println("{:>6}{:>16}{:>14}{:>18}", cada, total, mayor, perdidos);
}
// endregion

int main() {
    std::mt19937 azar{256};
    std::vector<int> juntas, sueltas;
    for (int i = 0; i < 400; ++i) {
        juntas.push_back((100 + i / 20) * LADO + 100 + i % 20);
        sueltas.push_back(int(azar() % (LADO * LADO)));
    }
    std::println("400 casillas cambian      juntas                sueltas");
    std::println("cada bandera vigila    envíos   bytes      envíos    bytes   banderas");
    for (const int trozo : {1, 4, 16, 64, 256}) {
        const auto a = manda(juntas, trozo), b = manda(sueltas, trozo);
        std::println("{:>7} x {:<7}{:>11}{:>8}{:>12}{:>9}{:>11}", trozo, trozo,
                     a.envios, a.bytes, b.envios, b.bytes, a.banderas);
    }
    std::println("");
    std::println("{:>6}{:>16}{:>14}{:>18}", "espera", "bytes en total",
                 "de una vez", "se pueden perder");
    for (const int cada : {1, 10, 60, 600, 3600}) espera(cada);
}
