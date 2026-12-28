// Seis cosas del juego guardadas de las dos maneras. Alguien empuja el
// barril. Usar: ./empujon para las tablas, o ./empujon almacenes
#include <print>
#include <string>

#include "almacenes.hpp"
#include "tablas.hpp"

constexpr const char* NOMBRE[] = {"árbol", "duende", "barril",
                                  "duende", "tonel", "flecha"};
constexpr Mascara PIEDRA = LAS_DE<Posicion, Dibujo>;
constexpr Mascara LLEVAN[] = {
    PIEDRA,
    PIEDRA | LAS_DE<Velocidad, Vida>,
    PIEDRA | LAS_DE<Vida>,
    PIEDRA | LAS_DE<Velocidad, Vida>,
    PIEDRA | LAS_DE<Vida>,
    PIEDRA | LAS_DE<Velocidad>,
};

template <typename T> void deja(Tablas& t, Almacenes& a, std::uint32_t e) {
    if (!(LLEVAN[e] & BIT<T>)) return;
    t.pon<T>(e, {});
    a.de<T>().pon(e, {});
}

std::string nombres(Mascara m) {
    std::string todo;
    constexpr const char* DE[] = {"Posicion", "Velocidad", "Vida", "Dibujo",
                                  "Veneno"};
    for (int i = 0; i < 5; ++i)
        if (m >> i & 1) todo += std::string{todo.empty() ? "" : ", "} + DE[i];
    return todo;
}

void escribe(const Tablas& t) {
    for (const Tabla& una : t.tablas) {
        if (una.quien.empty()) continue;
        std::print("  {:<35}", nombres(una.tiene));
        for (const auto e : una.quien) std::print(" {} {}", e, NOMBRE[e]);
        std::println("");
    }
}
void escribe(const char* nombre, const auto& almacen) {
    std::print("  {:<10}", nombre);
    for (const auto e : almacen.quien) std::print(" {}", e);
    std::println("");
}
void escribe(Almacenes& a) {
    escribe("Posicion", a.de<Posicion>());
    escribe("Velocidad", a.de<Velocidad>());
    escribe("Vida", a.de<Vida>());
    escribe("Dibujo", a.de<Dibujo>());
}

int main(int argc, char**) {
    Tablas tablas;
    Almacenes almacenes;
    for (std::uint32_t e = 0; e < 6; ++e) {
        tablas.crea();
        deja<Posicion>(tablas, almacenes, e);
        deja<Vida>(tablas, almacenes, e);
        deja<Velocidad>(tablas, almacenes, e);
        deja<Dibujo>(tablas, almacenes, e);
    }
    if (argc > 1) {
        std::println("almacenes, antes:");
        escribe(almacenes);
        copiados = 0;
        almacenes.de<Velocidad>().pon(2, {3, 0});
        std::println("después, con {} bytes copiados:", copiados);
        escribe(almacenes);
        return 0;
    }
    std::println("tablas, antes:");
    escribe(tablas);
    copiados = 0;
    tablas.pon<Velocidad>(2, {3, 0});
    std::println("después, con {} bytes copiados:", copiados);
    escribe(tablas);
}
