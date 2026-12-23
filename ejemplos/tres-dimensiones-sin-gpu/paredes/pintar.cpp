#include <algorithm>
#include <array>
#include <cmath>
#include <iostream>
#include <ranges>

#include "bsp.hpp"
#include "mapas.hpp"

constexpr int ANCHO = 64, ALTO = 20;
constexpr double LENTE = 40, PARED = 5, CERCA = 0.1;
using Veces = std::array<std::array<int, ANCHO>, ALTO>;

struct Vista { Punto ojo; double mirada; };

// region: girar
// Del mundo a la cámara. x queda hacia la derecha, y la y del
// resultado es lo lejos que está, la z.
Punto a_la_camara(const Vista &v, Punto p) {
    double dx = p.x - v.ojo.x, dy = p.y - v.ojo.y;
    double c = std::cos(v.mirada), s = std::sin(v.mirada);
    return {dx * s - dy * c, dx * c + dy * s};
}
// endregion

// region: proyectar
// Llama a poner(columna, z) con cada columna que ocupa la pared.
void proyectar(const Vista &v, const Pared &p, const auto &poner) {
    Punto a = a_la_camara(v, p.a), b = a_la_camara(v, p.b);
    if (a.y < CERCA && b.y < CERCA) return;  // a la espalda
    auto recortar = [](Punto &fuera, Punto dentro) {
        double t = (CERCA - fuera.y) / (dentro.y - fuera.y);
        fuera = {fuera.x + t * (dentro.x - fuera.x), CERCA};
    };
    if (a.y < CERCA) recortar(a, b);
    if (b.y < CERCA) recortar(b, a);
    double xa = ANCHO / 2 + LENTE * a.x / a.y;
    double xb = ANCHO / 2 + LENTE * b.x / b.y;
    if (xa > xb) { std::swap(xa, xb); std::swap(a, b); }
    int desde = std::max(0, int(std::ceil(xa - 0.5)));
    int hasta = std::min(ANCHO - 1, int(std::ceil(xb - 0.5)) - 1);
    for (int c = desde; c <= hasta; c++) {
        double t = (c + 0.5 - xa) / (xb - xa);
        poner(c, 1 / ((1 - t) / a.y + t / b.y));
    }
}
// endregion

int alto_en(double z) {
    return std::min(ALTO, int(PARED * LENTE / z / 2 + 0.5));
}

void columna(Veces &veces, int c, double z) {
    int alto = alto_en(z), arriba = (ALTO - alto) / 2;
    for (int f = 0; f < alto; f++) veces[arriba + f][c]++;
}

// region: pintor
// Primero el suelo y el techo. Después, de lejos a cerca, cada pared
// encima de lo que hubiera.
Veces pintor(const std::vector<Pared> &de_cerca_a_lejos, const Vista &v) {
    Veces veces{};
    for (auto &fila : veces) fila.fill(1);
    for (const Pared &p : de_cerca_a_lejos | std::views::reverse)
        proyectar(v, p, [&](int c, double z) { columna(veces, c, z); });
    return veces;
}
// endregion

// region: ocupadas
// De cerca a lejos, sin volver a tocar una columna que ya tiene pared.
Veces con_lista(const std::vector<Pared> &de_cerca_a_lejos,
                const Vista &v) {
    Veces veces{};
    std::array<bool, ANCHO> ocupada{};
    for (const Pared &p : de_cerca_a_lejos)
        proyectar(v, p, [&](int c, double z) {
            if (ocupada[c]) return;
            ocupada[c] = true;
            columna(veces, c, z);
        });
    // El suelo y el techo van solo donde no hay pared.
    for (auto &fila : veces) std::ranges::replace(fila, 0, 1);
    return veces;
}
// endregion

int suma(const Veces &veces) {
    int total = 0;
    for (const auto &fila : veces)
        for (int n : fila) total += n;
    return total;
}

void ensenar(const Veces &veces) {
    for (const auto &fila : veces) {
        for (int n : fila)
            std::cout << (n > 9 ? '+' : char('0' + n));
        std::cout << "|\n";
    }
}

int main() {
    auto raiz = construir(plaza(12), [](const auto &) { return 0uz; });
    auto ordenar = [&](const Vista &v) {
        std::vector<Pared> salen;
        recorrer(raiz.get(), v.ojo, [&](const Pared &p) {
            if (lado(p, v.ojo) > 0) salen.push_back(p);
        });
        return salen;
    };
    Vista v{{0.5, 6.7}, 0.3};
    Veces vista = pintor(ordenar(v), v);
    ensenar(vista);
    std::cout << "de media, " << suma(vista) / (ANCHO * ALTO / 10) / 10.0
              << " veces cada letra\n\n";

    std::array<int, 2> mas{}, menos{1 << 30, 1 << 30};
    std::array<long, 2> todas{};
    for (int k = 0; k < 100; k++) {
        v.mirada = k * 0.0628318;
        auto salen = ordenar(v);
        std::array veces{suma(pintor(salen, v)),
                         suma(con_lista(salen, v))};
        for (int i = 0; i < 2; i++) {
            mas[i] = std::max(mas[i], veces[i]);
            menos[i] = std::min(menos[i], veces[i]);
            todas[i] += veces[i];
        }
    }
    std::cout << "escrituras por imagen: menos, media y más\n";
    std::cout << "pintor     " << menos[0] << ' ' << todas[0] / 100 << ' '
              << mas[0] << '\n';
    std::cout << "con lista  " << menos[1] << ' ' << todas[1] / 100 << ' '
              << mas[1] << '\n';
}
