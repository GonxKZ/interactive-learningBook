#include <print>

#include "arbol.hpp"

struct Cosa {
    Vec3 p, v;
    int hoja;
};

constexpr float dt = 1.0f / 60;

Caja cajaDe(const Cosa& c, float margen) {
    return {{c.p.x - 0.5f - margen, c.p.y - margen, c.p.z - 0.5f - margen},
            {c.p.x + 0.5f + margen, c.p.y + 1.8f + margen, c.p.z + 0.5f + margen}};
}

std::vector<Cosa> gente() {
    std::mt19937 azar{5};
    std::vector<Cosa> cosas(1000);
    for (Cosa& c : cosas) {
        const float g = entre(azar, 0, 6.2831853f), v = entre(azar, 0, 3);
        c = {{entre(azar, 0, 100), 0, entre(azar, 0, 100)},
             {v * std::cos(g), 0, v * std::sin(g)}, nadie};
    }
    return cosas;
}

void avanzar(Cosa& c) {
    c.p.x += c.v.x * dt;
    c.p.z += c.v.z * dt;
    if (c.p.x < 0 || c.p.x > 100) c.v.x = -c.v.x;
    if (c.p.z < 0 || c.p.z > 100) c.v.z = -c.v.z;
}

// region: seguir
bool dentro(const Caja& a, const Caja& b) {
    return b.desde.x <= a.desde.x && a.hasta.x <= b.hasta.x &&
           b.desde.y <= a.desde.y && a.hasta.y <= b.hasta.y &&
           b.desde.z <= a.desde.z && a.hasta.z <= b.hasta.z;
}

// Devuelve si ha hecho falta tocar el árbol.
bool seguir(Arbol& arbol, Cosa& c, int quien, float margen) {
    if (dentro(cajaDe(c, 0), arbol.en(c.hoja).caja)) return false;
    arbol.quitar(c.hoja);
    c.hoja = arbol.insertar(quien, cajaDe(c, margen), true);
    return true;
}
// endregion

Arbol plantar(std::vector<Cosa>& cosas, float margen) {
    Arbol a;
    for (std::size_t i = 0; i < cosas.size(); ++i)
        cosas[i].hoja =
            a.insertar(static_cast<int>(i), cajaDe(cosas[i], margen), true);
    return a;
}

void porMargen() {
    std::println("{:>8} {:>18} {:>18} {:>18}", "margen", "tocan el árbol",
                 "cajas miradas", "parejas que pasan");
    for (const float margen : {0.0f, 0.02f, 0.05f, 0.1f, 0.2f, 0.5f, 1.0f, 2.0f}) {
        std::vector<Cosa> cosas = gente();
        Arbol arbol = plantar(cosas, margen);
        long tocan = 0, miradas = 0, parejas = 0;
        constexpr int pasos = 120;
        for (int k = 0; k < pasos; ++k) {
            for (std::size_t i = 0; i < cosas.size(); ++i) {
                avanzar(cosas[i]);
                tocan += seguir(arbol, cosas[i], static_cast<int>(i), margen);
            }
            for (int i = 0; i < 1000; ++i) {
                const Cosa& c = cosas[static_cast<std::size_t>(i)];
                miradas += arbol.consultar(arbol.en(c.hoja).caja,
                                           [&](int j) { parejas += j > i; });
            }
        }
        std::println("{:>6} m {:>13} de 1000 {:>13} {:>18}", margen, tocan / pasos,
                     miradas / pasos, parejas / pasos);
    }
}

void ajustarSolo() {
    // region: ajustar
    // Sin mover ninguna hoja de sitio en el árbol. Solo se rehacen las cajas.
    const auto ajustar = [](Arbol& a, auto& yo, int i) -> Caja {
        Nodo& n = a.en(i);
        if (!n.esHoja) n.caja = unir(yo(a, yo, n.hijo1), yo(a, yo, n.hijo2));
        return n.caja;
    };
    // endregion
    std::println("{:>10} {:>18} {:>22}", "segundos", "solo ajustando",
                 "quitando y poniendo");
    std::vector<Cosa> cosas = gente();
    std::vector<Cosa> otras = cosas;
    Arbol fijo = plantar(cosas, 0.1f), vivo = plantar(otras, 0.1f);
    for (int k = 0; k <= 60 * 60; ++k) {
        if (k == 0 || k == 60 * 1 || k == 60 * 5 || k == 60 * 20 || k == 60 * 60)
            std::println("{:>10} {:>15.0f} m2 {:>19.0f} m2", k / 60, fijo.coste(),
                         vivo.coste());
        for (std::size_t i = 0; i < cosas.size(); ++i) {
            avanzar(cosas[i]);
            fijo.en(cosas[i].hoja).caja = cajaDe(cosas[i], 0.1f);
            avanzar(otras[i]);
            seguir(vivo, otras[i], static_cast<int>(i), 0.1f);
        }
        ajustar(fijo, ajustar, fijo.raiz);
    }
}

int main(int argc, char**) {
    if (argc > 1)
        ajustarSolo();
    else
        porMargen();
}
