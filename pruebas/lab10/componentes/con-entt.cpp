// Le da a EnTT las órdenes de cada caso y, después de cada una, escribe cómo ha dejado sus conjuntos y cuánto
// ha copiado hasta entonces.
//
// Un caso empieza con «C grupo consulta» y sigue con una orden por línea: «+ índice componente»,
// «- índice componente», «n componentes» (crear, con una máscara) y «d índice» (destruir).
#include <array>
#include <cstdint>
#include <iostream>
#include <memory>
#include <print>
#include <sstream>
#include <string>
#include <type_traits>
#include <vector>
#include <entt.hpp>

static long copias = 0, bytes = 0;

// Los componentes apuntan ellos mismos cada vez que pasan de un sitio de su almacén a otro. EnTT los cambia con una
// variable temporal: lo que sale de ella cuenta como venido de donde estaba, y volver al mismo sitio no es copiar.
template <typename Suyo>
struct Apunta {
    Apunta() = default;
    Apunta(const Apunta &) = default;
    Apunta &operator=(const Apunta &) = default;
    Apunta(Apunta &&otro) noexcept { temporal = this, origen = &otro; }
    Apunta &operator=(Apunta &&otro) noexcept {
        const Apunta *de = &otro == temporal ? origen : &otro;
        if (&otro != this && de != this) ++copias, bytes += sizeof(Suyo);
        return *this;
    }
    inline static const Apunta *temporal = nullptr, *origen = nullptr;
};

template <int Numero, int Bytes>
struct Dato : Apunta<Dato<Numero, Bytes>> {
    std::uint32_t valor;
    std::array<std::byte, Bytes - 4> resto{};
    explicit Dato(std::uint32_t v) : valor{v} {}
};
template <int Numero>
struct Dato<Numero, 4> : Apunta<Dato<Numero, 4>> {
    std::uint32_t valor;
    explicit Dato(std::uint32_t v) : valor{v} {}
};

using Posicion = Dato<0, 8>;
using Velocidad = Dato<1, 8>;
using Vida = Dato<2, 4>;
using Dibujo = Dato<3, 16>;
using Veneno = Dato<4, 4>;
static_assert(sizeof(Posicion) == 8 && sizeof(Vida) == 4 && sizeof(Dibujo) == 16);

template <typename F>
static void con_el_componente(int cual, F &&hacer) {
    switch (cual) {
        case 0: return hacer(std::type_identity<Posicion>{});
        case 1: return hacer(std::type_identity<Velocidad>{});
        case 2: return hacer(std::type_identity<Vida>{});
        case 3: return hacer(std::type_identity<Dibujo>{});
        default: return hacer(std::type_identity<Veneno>{});
    }
}

// Las consultas que se prueban, por su máscara de componentes.
template <typename F>
static void con_la_consulta(int mascara, F &&hacer) {
    switch (mascara) {
        case 0b00011: return hacer(entt::type_list<Posicion, Velocidad>{});
        case 0b10011: return hacer(entt::type_list<Posicion, Velocidad, Veneno>{});
        case 0b01100: return hacer(entt::type_list<Vida, Dibujo>{});
        default: return hacer(entt::type_list<Velocidad, Vida, Dibujo, Veneno>{});
    }
}

struct Caso {
    entt::registry registro;
    std::vector<entt::entity> por_indice;
    bool con_grupo = false;
    int consulta = 0;
    std::uint32_t escritos = 0;

    void poner(entt::entity e, int cual) {
        con_el_componente(cual, [&]<typename T>(std::type_identity<T>) { registro.emplace<T>(e, T{escritos++}); });
    }

    void crear(int mascara) {
        const entt::entity e = registro.create();
        const auto indice = entt::to_entity(e);
        if (indice >= por_indice.size()) por_indice.resize(indice + 1, entt::null);
        por_indice[indice] = e;
        for (int cual = 0; cual < 5; ++cual)
            if (mascara >> cual & 1) poner(e, cual);
    }

    static void escribir(entt::entity e) { std::print(" {}:{}", entt::to_entity(e), entt::to_version(e)); }

    void contar() {
        for (int cual = 0; cual < 5; ++cual) {
            con_el_componente(cual, [&]<typename T>(std::type_identity<T>) {
                auto &suyo = registro.storage<T>();
                std::print("{}", cual);
                // De delante atrás: los iteradores de EnTT van al revés.
                for (auto it = suyo.rbegin(); it != suyo.rend(); ++it) std::print(" {}", it->valor);
                std::print(" |");
                for (std::size_t lugar = 0; lugar < suyo.size(); ++lugar) escribir(suyo.data()[lugar]);
                std::println("");
            });
        }
        std::print("consulta");
        con_la_consulta(consulta, [&]<typename... T>(entt::type_list<T...>) {
            if (con_grupo) {
                for (const entt::entity e : registro.group<T...>()) escribir(e);
            } else {
                for (const entt::entity e : registro.view<T...>()) escribir(e);
            }
        });
        std::println("");
        std::println("copiado {} {}", copias, bytes);
    }
};

int main() {
    std::unique_ptr<Caso> caso;
    for (std::string linea; std::getline(std::cin, linea);) {
        std::istringstream entrada{linea};
        char orden = 0;
        int uno = 0, otro = 0;
        entrada >> orden >> uno >> otro;
        if (orden == 'C') {
            if (caso) std::println("fin");
            caso = std::make_unique<Caso>();
            copias = bytes = 0;
            caso->con_grupo = uno != 0;
            caso->consulta = otro;
            for (int cual = 0; cual < 5; ++cual)
                con_el_componente(cual, [&]<typename T>(std::type_identity<T>) { caso->registro.storage<T>(); });
            if (caso->con_grupo)
                con_la_consulta(otro, [&]<typename... T>(entt::type_list<T...>) { caso->registro.group<T...>(); });
            continue;
        }
        const auto indice = static_cast<std::size_t>(uno);
        if (orden == '+') caso->poner(caso->por_indice.at(indice), otro);
        if (orden == '-')
            con_el_componente(otro, [&]<typename T>(std::type_identity<T>) {
                caso->registro.erase<T>(caso->por_indice.at(indice));
            });
        if (orden == 'n') caso->crear(uno);
        if (orden == 'd') caso->registro.destroy(caso->por_indice.at(indice));
        caso->contar();
    }
    std::println("fin");
}
