// Evalúa mil veces, o ninguna, una expresión de mil hojas. O una vez una
// de medio millón.
#include <print>
#include <string_view>
#include "todas.hpp"

int main(int, char** argv) {
    const std::string_view cual = argv[1], cuanto = argv[2];
    const bool grande = std::string_view{argv[3]} == "grande";
    const int veces = cuanto == "nada" ? 0 : grande ? 1 : 1000;
    std::mt19937 azar{11};
    const auto arbol = al_azar(azar, grande ? 500'000 : 1000);
    std::unique_ptr<Nodo> objetos;
    std::unique_ptr<visitado::Nodo> visitado;
    std::unique_ptr<variante::Nodo> variante;
    ordenes::Codigo ordenes;
    if (cual == "objetos") objetos = a_objetos(arbol);
    if (cual == "visitante") visitado = a_visitado(arbol);
    if (cual == "variant") variante = a_variante(arbol);
    if (cual == "ordenes") ordenes = a_ordenes(arbol);

    std::vector<double> aparte(arbol.size());
    double v[] = {0.5, -0.25, 1.5}, suma = 0;
    for (int i = 0; i < veces; ++i) {
        v[0] = i * 0.001;
        if (cual == "objetos") suma += objetos->evalua(v);
        if (cual == "visitante") {
            visitado::Evalua e{v};
            visitado->acepta(e);
            suma += e.valor;
        }
        if (cual == "variant") suma += evalua(*variante, v);
        if (cual == "array") suma += evalua(arbol, v, aparte);
        if (cual == "ordenes") suma += ordenes::ejecuta(ordenes, v, aparte);
    }
    if (veces > 0) std::println("{}", suma);
}
