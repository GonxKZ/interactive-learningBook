#include <array>
#include <concepts>
#include <memory>
#include <print>
#include <ranges>
#include <string>
#include <tuple>
#include <type_traits>
#include <utility>
#include <vector>

template <typename A, typename B>
concept Mismo = std::same_as<A, B>;

// const y alias
using Puntero = int*;
static_assert(Mismo<Puntero const, int* const>);
static_assert(!Mismo<Puntero const, int const*>);

// funciones y arrays
int doble(int n) { return 2 * n; }
static_assert(Mismo<decltype(&doble), int (*)(int)>);
int tres[3] = {1, 2, 3};
static_assert(Mismo<decltype(&tres), int (*)[3]>);
static_assert(Mismo<decltype(+tres), int*>);

// auto, decltype y referencias de reenvío
int numero = 7;
int const& fijo = numero;
auto sin_nada = fijo;
static_assert(Mismo<decltype(sin_nada), int>);
template <typename T>
T forma(T&&);
static_assert(Mismo<decltype(forma(numero)), int&>);
static_assert(Mismo<decltype(forma(7)), int>);

// especialización parcial
template <typename T>
struct SinPuntero { using tipo = T; };
template <typename T>
struct SinPuntero<T*> { using tipo = T; };
static_assert(Mismo<SinPuntero<int**>::tipo, int*>);

// conceptos y subsunción
constexpr int pide(std::integral auto) { return 1; }
constexpr int pide(std::signed_integral auto) { return 2; }
static_assert(pide(1) == 2 && pide(1u) == 1);

// paquetes y lambdas
template <typename... Ts>
constexpr auto suma(Ts... xs) { return (xs + ... + 0); }
static_assert(suma() == 0 && Mismo<decltype(suma(1, 2.5)), double>);
constexpr auto cuantos = []<typename... Ts>(std::tuple<Ts...> const&) { return sizeof...(Ts); };
static_assert(cuantos(std::tuple{1, 'a', 2.5}) == 3);

int main() {
    std::vector<int> v{1, 2, 3, 4};
    auto pares = v | std::views::filter([](int n) { return n % 2 == 0; })
                   | std::views::transform(doble);
    v[0] = 10;
    std::println("{} {}", pares, suma(1, 2, 3));
}
