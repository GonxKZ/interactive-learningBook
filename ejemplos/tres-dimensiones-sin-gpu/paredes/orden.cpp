#include <cmath>
#include <iostream>
#include <random>
#include <string>

#include "bsp.hpp"
#include "mapas.hpp"

std::size_t primera(const std::vector<Pared> &) { return 0; }

void dibujar_arbol(const Nodo *n, const std::string &sangria,
                   const char *que) {
    if (n == nullptr) return;
    std::cout << sangria << que << char('A' + n->pared.id) << '\n';
    dibujar_arbol(n->delante.get(), sangria + "  ", "delante ");
    dibujar_arbol(n->detras.get(), sangria + "  ", "detrás ");
}

// Las paredes que dan la espalda al ojo salen entre paréntesis.
void contar_orden(const Nodo *raiz, Punto ojo) {
    std::cout << "desde (" << ojo.x << ", " << ojo.y << "):";
    recorrer(raiz, ojo, [&](const Pared &p) {
        char letra = char('A' + p.id);
        if (lado(p, ojo) > 0) std::cout << ' ' << letra;
        else std::cout << " (" << letra << ')';
    });
    std::cout << '\n';
}

// A qué distancia del ojo corta el rayo a la pared; negativo si no.
double corte(const Pared &p, Punto o, Punto d) {
    double sx = p.b.x - p.a.x, sy = p.b.y - p.a.y;
    double det = d.x * sy - d.y * sx;
    if (std::abs(det) < 1e-12) return -1;
    double t = ((p.a.x - o.x) * sy - (p.a.y - o.y) * sx) / det;
    double u = ((p.a.x - o.x) * d.y - (p.a.y - o.y) * d.x) / det;
    return u >= 0 && u <= 1 ? t : -1;
}

int main() {
    auto pequeno = construir(dos_columnas(), primera);
    dibujar_arbol(pequeno.get(), "", "");
    contar_orden(pequeno.get(), {0, 0});
    contar_orden(pequeno.get(), {16, 5});

    // region: comprobar
    auto raiz = construir(plaza(8), primera);
    std::mt19937 azar(1997);
    std::uniform_real_distribution<double> sitio(0, 40), giro(0, 6.2832);
    long cruces = 0, desorden = 0;
    for (int rayo = 0; rayo < 100'000; rayo++) {
        Punto ojo{sitio(azar), sitio(azar)};
        double a = giro(azar), antes = 0;
        Punto d{std::cos(a), std::sin(a)};
        recorrer(raiz.get(), ojo, [&](const Pared &p) {
            double t = corte(p, ojo, d);
            if (t <= 0) return;
            cruces++;
            if (t < antes - 1e-9) desorden++;
            antes = t;
        });
    }
    // endregion
    std::cout << cruces << " cruces, " << desorden << " fuera de orden\n";
}
