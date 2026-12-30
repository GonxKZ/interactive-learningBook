#include <print>
#include "con_huecos.hpp"
#include "enlazado.hpp"

// region: una-vez
// Se da de baja en cuanto le avisan la primera vez.
template <class L>
struct UnaVez : Observador {
    UnaVez(L& l, const char* n) : lienzo{l}, nombre{n} {}
    void ha_cambiado(const Zona&) override {
        std::print(" {}", nombre);
        lienzo.borra(*this);
    }
    L& lienzo;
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

struct Celosa : Enlazado {  // borra a otra, no a sí misma
    explicit Celosa(Enlazado& o) : otra{o} {}
    void ha_cambiado(const Zona&) override {
        std::print(" ayuda");
        otra.borrate();
    }
    Enlazado& otra;
};

template <class L>
void dos_trazos(const char* nombre, L& lienzo) {
    std::println("{}", nombre);
    for (int trazo = 1; trazo <= 2; ++trazo) {
        std::print("  trazo {}, se enteran:", trazo);
        lienzo.pinta({0, 0, 8, 8});
        std::println("");
    }
}

template <class L>
void con_vector(const char* nombre) {
    L lienzo;
    Vista ventana{"ventana"}, miniatura{"miniatura"}, copia{"copia"};
    UnaVez ayuda{lienzo, "ayuda"};
    lienzo.apunta(ventana), lienzo.apunta(ayuda);
    lienzo.apunta(miniatura), lienzo.apunta(copia);
    dos_trazos(nombre, lienzo);
}

int main(int argc, char**) {
    if (argc == 1) return con_vector<Lienzo>("con el vector"), 0;
    con_vector<LienzoConHuecos>("con el vector y sus huecos");

    LienzoEnlazado lienzo;
    VistaEnlazada ventana{"ventana"}, miniatura{"miniatura"}, copia{"copia"};
    UnaVezEnlazada ayuda{"ayuda"};
    lienzo.apunta(ventana), lienzo.apunta(ayuda);
    lienzo.apunta(miniatura), lienzo.apunta(copia);
    dos_trazos("con la lista por dentro", lienzo);

    LienzoEnlazado otro;
    Celosa celosa{miniatura};
    otro.apunta(ventana), otro.apunta(celosa);
    otro.apunta(miniatura), otro.apunta(copia);
    dos_trazos("con la lista, y la ayuda borra a la miniatura", otro);
}
