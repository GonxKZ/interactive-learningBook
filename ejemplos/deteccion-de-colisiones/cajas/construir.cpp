#include <print>

#include "construir.hpp"

int main() {
    const std::vector<Caja> cajas = barrio(1000, 1);
    std::mt19937 azar{2};
    std::vector<Rayo> rayos;
    for (int k = 0; k < 2000; ++k) {
        const float g = entre(azar, 0, 6.2831853f);
        rayos.push_back({{entre(azar, 0, 200), 1.6f, entre(azar, 0, 200)},
                         {50 * std::cos(g), entre(azar, -2, 6), 50 * std::sin(g)}});
    }
    const auto contar = [&](const char* nombre, const Arbol& a, long cuentas) {
        long miradas = 0;
        for (const Rayo& r : rayos) {
            std::vector<int> pila{a.raiz};
            while (!pila.empty()) {
                const Nodo& n = a.en(pila.back());
                pila.pop_back();
                ++miradas;
                if (n.esHoja || !toca(r, n.caja)) continue;
                pila.push_back(n.hijo1);
                pila.push_back(n.hijo2);
            }
        }
        std::println("{:<28} {:>8.0f} {:>7} {:>9.1f} {:>12}", nombre, a.coste(),
                     a.altura(), static_cast<double>(miradas) / 2000, cuentas);
    };
    std::println("{:<28} {:>8} {:>7} {:>9} {:>12}", "1000 cosas", "m2 dentro",
                 "altura", "por rayo", "cuentas");

    std::vector<int> quien(cajas.size());
    std::iota(quien.begin(), quien.end(), 0);
    for (const bool porArea : {false, true}) {
        Arbol a;
        long cuentas = 0;
        a.raiz = partir(a, cajas, quien, porArea, cuentas);
        contar(porArea ? "partiendo por el área" : "partiendo por la mitad", a,
               cuentas);
    }
    long cuentas = 0;
    const Arbol b = juntando(cajas, cuentas);
    contar("juntando los más próximos", b, cuentas);
    for (const bool rotar : {false, true}) {
        Arbol a;
        for (std::size_t i = 0; i < cajas.size(); ++i)
            a.insertar(static_cast<int>(i), cajas[i], rotar);
        contar(rotar ? "de una en una, con giros" : "de una en una", a,
               a.miradosAlInsertar);
    }
    Arbol a;
    for (std::size_t i = 0; i < cajas.size(); ++i) {
        const int hoja = a.nuevo(
            {cajas[i], static_cast<int>(i), nadie, nadie, nadie, true});
        a.raiz = a.raiz == nadie ? hoja : unirNodos(a, a.raiz, hoja);
    }
    contar("una lista, sin mirar nada", a, 0);
}
