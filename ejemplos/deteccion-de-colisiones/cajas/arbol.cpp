#include <print>

#include "arbol.hpp"

int main() {
    const std::vector<Caja> cajas = barrio(9000, 1);
    Arbol arbol;
    for (int i = 0; i < static_cast<int>(cajas.size()); ++i)
        arbol.insertar(i, cajas[static_cast<std::size_t>(i)], true);

    // Cada caja pregunta con quién se solapa. Se cuentan las de número mayor
    // para no contar dos veces la misma pareja.
    long pruebas = 0, solapadas = 0;
    for (int i = 0; i < static_cast<int>(cajas.size()); ++i)
        pruebas += arbol.consultar(cajas[static_cast<std::size_t>(i)],
                                   [&](int otra) { solapadas += otra > i; });
    std::println("nodos: {}, de ellos {} hojas", arbol.nodos.size(), cajas.size());
    std::println("de la raíz a la hoja más honda: {} pasos", arbol.altura());
    std::println("parejas solapadas: {}", solapadas);
    std::println("cajas probadas:    {}, {} por cosa", pruebas,
                 pruebas / static_cast<long>(cajas.size()));

    std::mt19937 azar{2};
    long conArbol = 0, tocadas = 0, aMano = 0;
    constexpr int rayos = 1000;
    for (int k = 0; k < rayos; ++k) {
        const Vec3 p{entre(azar, 0, 200), 1.6f, entre(azar, 0, 200)};
        const float g = entre(azar, 0, 6.2831853f);
        const Rayo r{p, {50 * std::cos(g), entre(azar, -2, 6), 50 * std::sin(g)}};
        // region: pila
        std::vector<int> pila{arbol.raiz};
        while (!pila.empty()) {
            const Nodo& n = arbol.en(pila.back());
            pila.pop_back();
            ++conArbol;
            if (!toca(r, n.caja)) continue;
            if (n.esHoja) {
                ++tocadas;  // aquí se miraría la forma de verdad
            } else {
                pila.push_back(n.hijo1);
                pila.push_back(n.hijo2);
            }
        }
        // endregion
        for (const Caja& c : cajas) aMano += toca(r, c);
    }
    std::println("un disparo de 50 m: {} cajas miradas y {:.1f} tocadas",
                 conArbol / rayos, static_cast<double>(tocadas) / rayos);
    if (tocadas != aMano) std::println("ERROR: {} y {}", tocadas, aMano);
}
