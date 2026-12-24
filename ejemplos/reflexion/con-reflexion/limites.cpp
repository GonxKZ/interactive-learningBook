// Solo compila con GCC 16 y -std=c++26 -freflection.
#include <meta>
#include <print>

// region: anotar
struct Entre {
    int minimo, maximo;
};

struct Jugador {
    [[=Entre{0, 100}]] int vida;
    [[=Entre{1, 99}]] int nivel;
    int monedas;
};
// endregion

// region: revisar
template <class T>
bool vale(const T& cosa) {
    constexpr auto permiso = std::meta::access_context::current();
    bool bien = true;
    template for (constexpr auto m : std::define_static_array(nonstatic_data_members_of(^^T, permiso)))
        template for (constexpr auto nota : std::define_static_array(annotations_of_with_type(m, ^^Entre))) {
            constexpr Entre tope = extract<Entre>(nota);
            if (cosa.[:m:] >= tope.minimo && cosa.[:m:] <= tope.maximo) continue;
            std::println("{} es {}, y va de {} a {}", identifier_of(m), cosa.[:m:], tope.minimo, tope.maximo);
            bien = false;
        }
    return bien;
}
// endregion

int main() { std::println("{}", vale(Jugador{120, 5, 3000})); }
