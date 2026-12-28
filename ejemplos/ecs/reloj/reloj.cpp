// Lo que tarda en cada ECS buscar a las que se mueven y cambiar el veneno de
// unas cuantas, y a partir de cuántos cambios sale a cuenta uno u otro.
#include <algorithm>
#include <chrono>
#include <print>
#include <random>

#include "almacenes.hpp"
#include "tablas.hpp"

using std::uint32_t;
using Quienes = std::vector<uint32_t>;

// El mejor de unos cuantos intentos, en nanosegundos.
double mejor(int intentos, auto haz) {
    double menos = 1e18;
    for (int i = 0; i < intentos; ++i) {
        const auto antes = std::chrono::steady_clock::now();
        haz();
        const std::chrono::duration<double, std::nano> tarda =
            std::chrono::steady_clock::now() - antes;
        menos = std::min(menos, tarda.count());
    }
    return menos;
}

struct Mundo {
    Tablas tablas;
    Almacenes almacenes;
    uint32_t cuantas;

    explicit Mundo(uint32_t n) : cuantas(n) {
        std::mt19937 azar{2026};
        tablas.consultas.push_back({LAS_DE<Posicion, Velocidad>, {}});
        const auto deja = [&]<typename T>(uint32_t e, T valor) {
            tablas.pon<T>(e, valor);
            almacenes.de<T>().pon(e, valor);
        };
        // Se crean sin orden, y tres de cada diez se mueven.
        Quienes orden(n);
        for (uint32_t e = 0; e < n; ++e) orden[e] = e, tablas.crea();
        std::ranges::shuffle(orden, azar);
        for (const uint32_t e : orden) deja(e, Posicion{1, 1});
        std::ranges::shuffle(orden, azar);
        for (const uint32_t e : orden) deja(e, Vida{20}), deja(e, Dibujo{});
        std::ranges::shuffle(orden, azar);
        for (uint32_t i = 0; i < n / 10 * 3; ++i)
            deja(orden[i], Velocidad{1, 1});
        std::ranges::shuffle(orden, azar);
        for (uint32_t i = 0; i < n / 2; ++i) deja(orden[i], Veneno{3});
    }
};

void cambia(Tablas& t, const Quienes& quienes) {
    for (const uint32_t e : quienes)
        if (t.de(e) & BIT<Veneno>)
            t.quita<Veneno>(e);
        else
            t.pon<Veneno>(e, {3});
}
void cambia(Almacen<Veneno>& a, const Quienes& quienes) {
    for (const uint32_t e : quienes)
        if (a.tiene(e))
            a.quita(e);
        else
            a.pon(e, {3});
}

int main() {
    std::println("               recorrer (ns)        cambiar (ns)    se cruzan en");
    std::println("entidades   tablas  almacenes   tablas  almacenes   (cambios)");
    for (const uint32_t n : {10'000u, 100'000u, 1'000'000u}) {
        Mundo m{n};
        std::mt19937 azar{7};
        Quienes quienes(1000);
        for (uint32_t& e : quienes) e = static_cast<uint32_t>(azar() % n);
        const double mueven = n / 10 * 3;
        const int intentos = 200;
        const double recorreTablas = mejor(intentos, [&] {
            m.tablas.cada<Posicion, Velocidad>(
                m.tablas.consultas[0], [](uint32_t, Posicion& p, Velocidad& v) {
                    p.x += v.x, p.y += v.y;
                });
        });
        const double recorreAlmacenes = mejor(intentos, [&] {
            cada(m.almacenes.de<Velocidad>(), m.almacenes.de<Posicion>(),
                 [](uint32_t, Velocidad& v, Posicion& p) {
                     p.x += v.x, p.y += v.y;
                 });
        });
        const double cambiaTablas =
            mejor(intentos, [&] { cambia(m.tablas, quienes); }) / 1000;
        const double cambiaAlmacenes = mejor(intentos, [&] {
            cambia(m.almacenes.de<Veneno>(), quienes);
        }) / 1000;
        std::println("{:<10}{:>8.2f}{:>11.2f}{:>9.0f}{:>11.0f}{:>14.0f}", n,
                     recorreTablas / mueven, recorreAlmacenes / mueven,
                     cambiaTablas, cambiaAlmacenes,
                     (recorreAlmacenes - recorreTablas) /
                         (cambiaTablas - cambiaAlmacenes));
    }
}
