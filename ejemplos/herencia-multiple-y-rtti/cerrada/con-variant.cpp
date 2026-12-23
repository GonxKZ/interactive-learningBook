#include <cstdio>
#include <variant>
#include <vector>

// region: clases
struct Numero { double n = 1; };
struct Celda { double guardado = 2; bool al_dia = false; };
struct Texto { const char* letras = "total"; };
using Nodo = std::variant<Numero, Celda, Texto>;
// endregion

// region: escribir
struct Escribir {
    void operator()(const Numero& numero) const { std::printf("%g\n", numero.n); }
    void operator()(const Celda& celda) const { std::printf("%g%s\n", celda.guardado, celda.al_dia ? "" : " (vieja)"); }
#ifndef OLVIDO
    void operator()(const Texto& texto) const { std::puts(texto.letras); }
#endif
};
// endregion

int main() {
    // region: usar
    std::vector<Nodo> nodos{Numero{}, Celda{}, Texto{}};
    for (const Nodo& nodo : nodos) std::visit(Escribir{}, nodo);
    // endregion
}
