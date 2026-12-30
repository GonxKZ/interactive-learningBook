#include <concepts>
#include <utility>
#include <vector>

int numero = 10;
static_assert(std::same_as<decltype(numero), int>);
static_assert(std::same_as<decltype((numero)), int&>);
static_assert(std::same_as<decltype(std::move(numero)), int&&>);

auto&& r = numero;
decltype(auto) con = (numero);
std::vector<int> v{1, 2, 3};
std::vector copia{v.begin(), v.end()};
std::vector<bool> banderas{true};

static_assert(std::same_as<decltype('a' + 'b'), int>);
static_assert(std::same_as<decltype(true ? 1 : 2u), unsigned>);
static_assert(std::same_as<decltype("hola"), char const (&)[5]>);
static_assert(std::same_as<decltype(+"hola"), char const*>);
static_assert(std::same_as<void(int const), void(int)>);
static_assert(std::same_as<decltype(r), int&>);
static_assert(std::same_as<decltype(con), int&>);
static_assert(std::same_as<decltype(copia), std::vector<decltype(v.begin())>>);
static_assert(!std::same_as<decltype(banderas[0]), bool&>);
static_assert(!std::same_as<decltype([] {}), decltype([] {})>);
