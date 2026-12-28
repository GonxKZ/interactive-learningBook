// Solo compila con GCC 16 y -std=c++26 -freflection.
#include <array>
#include <cstddef>
#include <meta>
#include <print>
#include <vector>

struct Particula {
    float x, y;
    int vecinas;
    double masa;
};

// region: generar
template <class T, std::size_t N>
struct Tabla {
    struct Columnas;
    consteval {
        std::vector<std::meta::info> nuevos;
        for (std::meta::info m : nonstatic_data_members_of(^^T, std::meta::access_context::current())) {
            auto columna = substitute(^^std::array, {type_of(m), std::meta::reflect_constant(N)});
            nuevos.push_back(data_member_spec(columna, {.name = identifier_of(m)}));
        }
        define_aggregate(^^Columnas, nuevos);
    }
};

using Particulas = Tabla<Particula, 1000>::Columnas;
// endregion

int main() {
    Particulas todas{};
    todas.masa[7] = 0.5;
    std::println("{} {} {} {}, {} bytes", offsetof(Particulas, x), offsetof(Particulas, y), offsetof(Particulas, vecinas),
                 offsetof(Particulas, masa), sizeof(Particulas));
}
