// Mover lo que tiene posición y velocidad, con los componentes guardados de
// cinco maneras. Usar: ./recorre MANERA CUANTAS [veces]
#include <any>
#include <cstdlib>
#include <map>
#include <print>
#include <random>
#include <string_view>
#include <typeindex>

#include "almacenes.hpp"
#include "tablas.hpp"

// region: objetos
struct Objeto {
    std::map<std::type_index, std::any> componentes;

    template <typename T> T* busca() {
        const auto donde = componentes.find(typeid(T));
        if (donde == componentes.end()) return nullptr;
        return std::any_cast<T>(&donde->second);
    }
};
// endregion

// region: indices
struct Indices {
    std::vector<Mascara> tiene;  // por entidad, y lo demás también
    std::vector<Posicion> posicion;
    std::vector<Velocidad> velocidad;
    std::vector<Vida> vida;
    std::vector<Dibujo> dibujo;
};
// endregion

using std::uint32_t;
constexpr Mascara AMBAS = LAS_DE<Posicion, Velocidad>;
static long miradas = 0;  // entidades por las que pasa cada fotograma
static long movidas = 0;

static void avanza(Posicion& p, const Velocidad& v) {
    p.x += v.x;
    p.y += v.y;
    ++movidas;
}

[[gnu::noinline]] void recorre(std::vector<Objeto>& objetos) {
    // region: con-objetos
    for (Objeto& o : objetos) {
        ++miradas;
        Posicion* p = o.busca<Posicion>();
        Velocidad* v = o.busca<Velocidad>();
        if (p && v) avanza(*p, *v);
    }
    // endregion
}
[[gnu::noinline]] void recorre(Indices& todo) {
    // region: con-indices
    for (std::size_t e = 0; e < todo.tiene.size(); ++e) {
        ++miradas;
        if ((todo.tiene[e] & AMBAS) == AMBAS)
            avanza(todo.posicion[e], todo.velocidad[e]);
    }
    // endregion
}
[[gnu::noinline]] void recorre(Almacenes& a) {
    preguntas = 0;
    cada(a.de<Velocidad>(), a.de<Posicion>(),
         [](uint32_t, Velocidad& v, Posicion& p) { avanza(p, v); });
    miradas += preguntas;
}
[[gnu::noinline]] void recorre(Grupo<Posicion, Velocidad>& grupo) {
    grupo.cada([](uint32_t, Posicion& p, Velocidad& v) {
        ++miradas;
        avanza(p, v);
    });
}
[[gnu::noinline]] void recorre(Tablas& t) {
    t.cada<Posicion, Velocidad>(t.consultas[0],
                                [](uint32_t, Posicion& p, Velocidad& v) {
                                    ++miradas;
                                    avanza(p, v);
                                });
}

int main(int argc, char** argv) {
    if (argc < 3) return std::println("uso: recorre MANERA CUANTAS"), 2;
    const std::string_view manera = argv[1];
    const auto n = static_cast<uint32_t>(std::atoi(argv[2]));
    const int veces = argc > 3 ? std::atoi(argv[3]) : 1;

    // Seis de cada diez son decorado; dos, duendes; una, barriles, y otra,
    // flechas. Están mezclados.
    constexpr Mascara DECORADO = LAS_DE<Posicion, Dibujo>;
    constexpr Mascara DUENDE = DECORADO | LAS_DE<Velocidad, Vida>;
    constexpr Mascara BARRIL = DECORADO | LAS_DE<Vida>;
    constexpr Mascara FLECHA = DECORADO | LAS_DE<Velocidad>;
    constexpr Mascara CLASES[] = {DECORADO, DECORADO, DECORADO, DECORADO,
                                  DECORADO, DECORADO, DUENDE,   DUENDE,
                                  BARRIL,   FLECHA};
    std::mt19937 azar{2026};
    std::vector<Objeto> objetos(n);
    Indices indices{std::vector<Mascara>(n), std::vector<Posicion>(n),
                    std::vector<Velocidad>(n), std::vector<Vida>(n),
                    std::vector<Dibujo>(n)};
    Almacenes almacenes;
    Grupo<Posicion, Velocidad> grupo{almacenes.de<Posicion>(),
                                     almacenes.de<Velocidad>()};
    const bool conGrupo = manera == "grupo";
    Tablas tablas;
    tablas.consultas.push_back({AMBAS, {}});
    const auto numero = [&] { return static_cast<float>(azar() % 1024); };

    const auto empuja = [&](uint32_t e, Velocidad v) {
        objetos[e].componentes[typeid(Velocidad)] = v;
        indices.tiene[e] |= BIT<Velocidad>;
        indices.velocidad[e] = v;
        almacenes.de<Velocidad>().pon(e, v);
        if (conGrupo) grupo.entra(e);
        tablas.pon<Velocidad>(e, v);
    };
    const auto frena = [&](uint32_t e) {
        objetos[e].componentes.erase(typeid(Velocidad));
        indices.tiene[e] &= ~BIT<Velocidad>;
        if (conGrupo) grupo.sale(e);
        almacenes.de<Velocidad>().quita(e);
        tablas.quita<Velocidad>(e);
    };
    for (uint32_t e = 0; e < n; ++e) {
        const Mascara lleva = CLASES[azar() % 10];
        const Posicion p{numero(), numero()};
        tablas.crea();
        objetos[e].componentes[typeid(Posicion)] = p;
        objetos[e].componentes[typeid(Dibujo)] = Dibujo{};
        indices.tiene[e] = DECORADO | (lleva & BIT<Vida>);
        indices.posicion[e] = p;
        almacenes.de<Posicion>().pon(e, p);
        almacenes.de<Dibujo>().pon(e, {});
        tablas.pon<Posicion>(e, p);
        tablas.pon<Dibujo>(e, {});
        if (lleva & BIT<Vida>) {
            objetos[e].componentes[typeid(Vida)] = Vida{};
            almacenes.de<Vida>().pon(e, {});
            tablas.pon<Vida>(e, {});
        }
        if (lleva & BIT<Velocidad>) empuja(e, {numero(), numero()});
    }
    // Y un rato de partida: a unos los empujan y otros se paran.
    for (uint32_t i = 0; i < n; ++i) {
        const auto e = static_cast<uint32_t>(azar() % n);
        if (indices.tiene[e] & BIT<Velocidad>)
            frena(e);
        else if (azar() % 7 < 3)
            empuja(e, {numero(), numero()});
    }

    for (int i = 0; i < veces; ++i) {
        if (manera == "objetos") recorre(objetos);
        if (manera == "indices") recorre(indices);
        if (manera == "almacenes") recorre(almacenes);
        if (manera == "grupo") recorre(grupo);
        if (manera == "tablas") recorre(tablas);
    }
    double suma = 0;
    for (uint32_t e = 0; e < n; ++e) {
        Posicion p = indices.posicion[e];
        if (manera == "objetos") p = *objetos[e].busca<Posicion>();
        if (manera == "almacenes" || conGrupo) p = almacenes.de<Posicion>().de(e);
        if (manera == "tablas") {
            const auto [tabla, fila] = tablas.sitio[e];
            p = tablas.tablas[tabla].columna<Posicion>()[fila];
        }
        suma += static_cast<double>(p.x) * (e % 97) + static_cast<double>(p.y);
    }
    std::println("{} {} {:.0f}", miradas, movidas, suma);
}
