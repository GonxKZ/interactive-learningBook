#include <cstring>
#include <print>
#include <span>

#include "gruas.hpp"

// region: otras
// Sin guardar nada: se calcula al pintar, bajando desde la raíz.
void pinta(const Puerto& p, int cual, const Matriz& encima, Matriz& suma) {
    const Matriz m = p[cual].de < 0 ? p[cual].suya : por(encima, p[cual].suya);
    suma.m[3] += m.m[3];
    for (const int otra : p[cual].lleva) pinta(p, otra, m, suma);
}
// Al moverla: se rehace en el acto, con todo lo que lleva.
void rehace(Puerto& p, int cual) {
    const Pieza& esta = p[cual];
    p[cual].mundo =
        esta.de < 0 ? esta.suya : por(p[esta.de].mundo, esta.suya);
    for (const int otra : p[cual].lleva) rehace(p, otra);
}
// endregion

struct Cuenta {
    long al_pintar, al_mover, con_bandera;
};
Cuenta un_fotograma(std::span<const int> se_mueven) {
    Puerto p = monta(), q = monta();
    rehace(p, 0);
    for (int i = 0; i < int(q.size()); ++i) mundo(q, i);
    Cuenta r{};
    productos = 0;
    for (const int cual : se_mueven) p[cual].suya = lleva(1, 5, 2), rehace(p, cual);
    r.al_mover = productos, productos = 0;
    for (const int cual : se_mueven) mueve(q, cual, lleva(1, 5, 2));
    for (int i = 0; i < int(q.size()); ++i) mundo(q, i);
    r.con_bandera = productos, productos = 0;
    Matriz suma;
    pinta(p, 0, {}, suma);
    r.al_pintar = productos;
    for (int i = 0; i < int(q.size()); ++i)
        if (p[i].mundo.m != q[i].mundo.m) std::println("no coinciden en {}", i);
    return r;
}

int main() {
    std::println("{} piezas", monta().size());
    std::println("{:<30}{:>10}{:>9}{:>12}", "", "al pintar", "al mover", "con bandera");
    const auto fila = [](const char* que, std::vector<int> se_mueven) {
        const auto [a, b, c] = un_fotograma(se_mueven);
        std::println("{:<30}{:>10}{:>9}{:>12}", que, a, b, c);
    };
    std::vector<int> todas;
    for (int i = 0; i < int(monta().size()); ++i) todas.push_back(i);
    fila("nada se mueve", {});
    fila("un gancho", {5});
    fila("una grúa, por la torre", {1});
    fila("las cinco piezas de una grúa", {1, 2, 3, 4, 5});
    fila("las mismas, del gancho arriba", {5, 4, 3, 2, 1});
    fila("todas las piezas", todas);
}
