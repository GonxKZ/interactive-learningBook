#include <cstdint>
#include <cstdio>
#include <type_traits>

// region: numeros
struct Nodo {};
struct Observador {};
struct Numero : Nodo {};
struct Escuchado : Nodo, Observador {};
struct Celda : Escuchado {};

// El número de una clase es su primo por los primos de todas sus bases.
template <class T> constexpr std::uint64_t numero = 0;
template <> constexpr std::uint64_t numero<Nodo> = 2;
template <> constexpr std::uint64_t numero<Observador> = 3;
template <> constexpr std::uint64_t numero<Numero> = 5 * numero<Nodo>;
template <> constexpr std::uint64_t numero<Escuchado> = 7 * numero<Nodo> * numero<Observador>;
template <> constexpr std::uint64_t numero<Celda> = 11 * numero<Escuchado>;

constexpr bool deriva(std::uint64_t una, std::uint64_t otra) { return una % otra == 0; }
// endregion

// region: comprobar
template <class Una, class... Otras>
constexpr bool coincide = ((deriva(numero<Una>, numero<Otras>) == std::is_base_of_v<Otras, Una>) && ...);

template <class... Todas>
constexpr bool coinciden = (coincide<Todas, Todas...> && ...);

static_assert(coinciden<Nodo, Observador, Numero, Escuchado, Celda>);
// endregion

int main() {
    std::printf("Celda, %ju\n", std::uintmax_t{numero<Celda>});
    std::printf("Celda entre Observador, resto %ju\n", std::uintmax_t{numero<Celda> % numero<Observador>});
    std::printf("Numero entre Observador, resto %ju\n", std::uintmax_t{numero<Numero> % numero<Observador>});

    // region: tope
    constexpr std::uint64_t primos[] = {2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59};
    std::uint64_t producto = 1;
    int caben = 0;
    while (!__builtin_mul_overflow(producto, primos[caben], &producto)) ++caben;
    std::printf("en 64 bits caben %d primos distintos\n", caben);
    // endregion
}
