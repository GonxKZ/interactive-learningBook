// Una trampa envenena a quien la pisa, y el veneno hiere. Son dos sistemas, y
// el primero no puede cambiar las tablas mientras las recorre.
#include <functional>
#include <print>
#include <span>

#include "tablas.hpp"

using std::uint32_t;

struct Etapa {
    std::vector<std::function<void(Tablas&)>> pedidos;
    void cierra(Tablas& t) {
        for (const auto& pedido : pedidos) pedido(t);
        pedidos.clear();
    }
};

struct Sistema {
    const char* nombre;
    Mascara lee, pide_cambios_en;
    void (*haz)(Tablas&, Etapa&);
};

// region: dos
void trampa(Tablas& t, Etapa& etapa) {
    t.cada<Posicion>(t.consultas[0], [&](uint32_t e, Posicion& p) {
        if (p.x == 5 && !(t.de(e) & BIT<Veneno>))
            etapa.pedidos.push_back([e](Tablas& luego) {
                luego.pon<Veneno>(e, {3});
            });
        p.x += 1;
    });
}
void enferma(Tablas& t, Etapa&) {
    t.cada<Vida, Veneno>(t.consultas[1], [](uint32_t, Vida& v, Veneno& n) {
        if (n.turnos > 0) --n.turnos, --v.puntos;
    });
}
// endregion

// region: cierre
void fotograma(std::span<const Sistema> sistemas, Tablas& t) {
    Etapa etapa;
    Mascara pendiente = 0;
    for (const Sistema& s : sistemas) {
        if (s.lee & pendiente) {  // va a leer algo pedido y sin hacer
            etapa.cierra(t);
            pendiente = 0;
        }
        s.haz(t, etapa);
        pendiente |= s.pide_cambios_en;
    }
    etapa.cierra(t);
}
// endregion

void prueba(const char* que, Mascara declara) {
    const Sistema sistemas[] = {
        {"trampa", BIT<Posicion>, declara, trampa},
        {"enferma", LAS_DE<Vida, Veneno>, 0, enferma},
    };
    Tablas t;
    t.consultas.push_back({LAS_DE<Posicion, Vida>, {}});
    t.consultas.push_back({LAS_DE<Vida, Veneno>, {}});
    t.crea();
    t.pon<Posicion>(0, {2, 0});
    t.pon<Vida>(0, {10});
    std::print("{:<13}", que);
    for (int f = 1; f <= 8; ++f) {
        fotograma(sistemas, t);
        const auto [tabla, fila] = t.sitio[0];
        std::print("{:>4}", t.tablas[tabla].columna<Vida>()[fila].puntos);
    }
    std::println("");
}

int main() {
    std::println("fotograma       1   2   3   4   5   6   7   8");
    prueba("lo declara", BIT<Veneno>);
    prueba("no lo declara", 0);
}
