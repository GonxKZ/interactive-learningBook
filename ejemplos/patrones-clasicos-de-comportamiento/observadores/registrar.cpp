#include "contar.hpp"

#include <print>
#include "enlazado.hpp"

struct Vista : Observador {
    void ha_cambiado(const Zona&) override { ++avisos; }
    int avisos = 0;
};
struct VistaEnlazada : Enlazado {
    void ha_cambiado(const Zona&) override { ++avisos; }
    int avisos = 0;
};

template <class L, class V>
void prueba(const char* nombre) {
    L lienzo;
    static V vistas[1000];
    peticiones = 0;
    for (V& v : vistas) lienzo.apunta(v);
    const long al_apuntar = peticiones;
    peticiones = 0;
    for (int i = 0; i < 100; ++i) lienzo.pinta({0, 0, 8, 8});
    long avisos = 0;
    for (const V& v : vistas) avisos += v.avisos;
    std::println("{:<16}{:>12}{:>12}{:>10}{:>14}", nombre, al_apuntar,
                 peticiones, avisos, sizeof(V));
}

int main() {
    std::println("{:<16}{:>12}{:>12}{:>10}{:>14}", "", "al apuntar",
                 "al avisar", "avisos", "bytes de cada");
    prueba<Lienzo, Vista>("vector");
    prueba<LienzoEnlazado, VistaEnlazada>("lista por dentro");
}
