#include <print>
#include "enlazado.hpp"

// region: una-vez
// Se da de baja en cuanto le avisan la primera vez.
struct UnaVez : Observador {
    UnaVez(Lienzo& l, const char* n) : lienzo{l}, nombre{n} {}
    void ha_cambiado(const Zona&) override {
        std::print(" {}", nombre);
        lienzo.borra(*this);
    }
    Lienzo& lienzo;
    const char* nombre;
};
// endregion

struct Vista : Observador {
    explicit Vista(const char* n) : nombre{n} {}
    void ha_cambiado(const Zona&) override { std::print(" {}", nombre); }
    const char* nombre;
};

struct UnaVezEnlazada : Enlazado {
    explicit UnaVezEnlazada(const char* n) : nombre{n} {}
    void ha_cambiado(const Zona&) override {
        std::print(" {}", nombre);
        borrate();
    }
    const char* nombre;
};
struct VistaEnlazada : Enlazado {
    explicit VistaEnlazada(const char* n) : nombre{n} {}
    void ha_cambiado(const Zona&) override { std::print(" {}", nombre); }
    const char* nombre;
};

int main() {
    Lienzo lienzo;
    Vista ventana{"ventana"}, miniatura{"miniatura"}, copia{"copia"};
    UnaVez ayuda{lienzo, "ayuda"};
    for (Observador* o : {static_cast<Observador*>(&ventana),
                          static_cast<Observador*>(&ayuda),
                          static_cast<Observador*>(&miniatura),
                          static_cast<Observador*>(&copia)})
        lienzo.apunta(*o);
    std::println("con el vector");
    for (int trazo = 1; trazo <= 2; ++trazo) {
        std::print("  trazo {}, se enteran:", trazo);
        lienzo.pinta({0, 0, 8, 8});
        std::println("");
    }

    LienzoEnlazado otro;
    VistaEnlazada v{"ventana"}, m{"miniatura"}, c{"copia"};
    UnaVezEnlazada a{"ayuda"};
    otro.apunta(v), otro.apunta(a), otro.apunta(m), otro.apunta(c);
    std::println("con la lista por dentro");
    for (int trazo = 1; trazo <= 2; ++trazo) {
        std::print("  trazo {}, se enteran:", trazo);
        otro.pinta({0, 0, 8, 8});
        std::println("");
    }
}
