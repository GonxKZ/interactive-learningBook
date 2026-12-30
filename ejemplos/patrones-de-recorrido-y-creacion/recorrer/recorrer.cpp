#include "contar.hpp"

#include <print>
#include "arbol.hpp"

std::unique_ptr<Nodo> hoja(int v) {
    auto n = std::make_unique<Nodo>();
    n->valor = v;
    return n;
}
std::unique_ptr<Nodo> junta(std::unique_ptr<Nodo> a, std::unique_ptr<Nodo> b) {
    auto n = std::make_unique<Nodo>();
    n->a = std::move(a), n->b = std::move(b);
    return n;
}
// Dos árboles con las mismas hojas, de 0 a mil, menos la que se cambie.
std::unique_ptr<Nodo> cargado(bool a_la_izquierda, int cambiada) {
    auto arbol = hoja(a_la_izquierda ? 0 : 999);
    for (int i = 1; i < 1000; ++i) {
        const int v = a_la_izquierda ? i : 999 - i;
        auto otra = hoja(v == cambiada ? -1 : v);
        arbol = a_la_izquierda ? junta(std::move(arbol), std::move(otra))
                               : junta(std::move(otra), std::move(arbol));
    }
    return arbol;
}

// region: compara
bool iguales(const Nodo& uno, const Nodo& otro, int& miradas) {
    Hojas a{uno}, b{otro};
    for (; a.quedan() && b.quedan(); a.sigue(), b.sigue()) {
        ++miradas;
        if (a.actual() != b.actual()) return false;
    }
    return a.quedan() == b.quedan();
}
// endregion

int main() {
    const auto uno = cargado(true, -1), otro = cargado(false, 2);
    int miradas = 0;
    const bool son = iguales(*uno, *otro, miradas);
    std::println("con dos iteradores externos    {}, tras mirar {} hojas",
                 son ? "iguales" : "distintos", miradas);
    std::vector<int> de_uno, de_otro;
    cada_hoja(*uno, [&](int v) { de_uno.push_back(v); });
    cada_hoja(*otro, [&](int v) { de_otro.push_back(v); });
    std::println("con dos recorridos internos    {}, tras mirar {} de cada uno",
                 de_uno == de_otro ? "iguales" : "distintos", de_uno.size());

    peticiones = 0;
    long suma = 0;
    cada_hoja(*uno, [&](int v) { suma += v; });
    std::println("sumar las hojas, interno       {}, {} peticiones", suma,
                 peticiones);
    peticiones = 0, suma = 0;
    for (Hojas h{*uno}; h.quedan(); h.sigue()) suma += h.actual();
    std::println("con el iterador externo        {}, {} peticiones", suma,
                 peticiones);
    peticiones = 0, suma = 0;
    for (const int v : hojas(*uno)) suma += v;
    std::println("con un generador               {}, {} peticiones", suma,
                 peticiones);
}
