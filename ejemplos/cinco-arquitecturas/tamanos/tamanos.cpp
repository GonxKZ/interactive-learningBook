#include <malloc.h>

#include <algorithm>
#include <array>
#include <cstdint>
#include <memory>
#include <print>
#include <variant>

template <int BYTES>
struct De {
    std::array<float, BYTES / 4> datos;
};
using Pequena = De<20>;
using Mediana = De<28>;
using Grande = De<36>;

template <class T>
struct Objeto : T {  // la versión con herencia, con su puntero a la tabla
    virtual ~Objeto() = default;
};
template <class T>
std::size_t del_monton() {  // lo que gasta malloc, con su cabecera, y el puntero
    const auto p = std::make_unique<Objeto<T>>();
    return malloc_usable_size(p.get()) + sizeof(std::size_t) + sizeof(void*);
}

struct ConClase {
    std::uint32_t clase;
    union {
        Pequena p;
        Mediana m;
        Grande g;
    };
};

// region: jefe
struct Jefe {  // uno por nivel, con todo lo suyo
    std::array<float, 500> datos;
};
using ConJefe = std::variant<Pequena, Mediana, Grande, Jefe>;
using ConJefeAparte = std::variant<Pequena, Mediana, Grande, std::unique_ptr<Jefe>>;
// endregion

int main() {
    std::println("{:<34}{:>4}{:>4}{:>4}", "bytes de datos", 20, 28, 36);
    const auto fila = [](const char* que, auto a, auto b, auto c) {
        std::println("{:<34}{:>4}{:>4}{:>4}", que, a, b, c);
    };
    fila("objeto con función virtual", sizeof(Objeto<Pequena>), sizeof(Objeto<Mediana>), sizeof(Objeto<Grande>));
    fila("  con el montón y su puntero", del_monton<Pequena>(), del_monton<Mediana>(), del_monton<Grande>());
    fila("clase y unión, en C", sizeof(ConClase), sizeof(ConClase), sizeof(ConClase));
    using Variante = std::variant<Pequena, Mediana, Grande>;
    fila("std::variant", sizeof(Variante), sizeof(Variante), sizeof(Variante));
    fila("un array por campo", 20, 28, 36);
    fila("ECS, con el número de entidad", 24, 32, 40);
    std::println("");
    std::println("variant con un jefe de 2000 bytes  {:>5}", sizeof(ConJefe));
    std::println("y con el jefe aparte               {:>5}", sizeof(ConJefeAparte));
}
