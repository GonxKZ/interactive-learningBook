#include <type_traits>

int nota = 7;
int const fija = 10;
int& otra = nota;
int datos[3]{4, 6, 8};

template <class A, class B>
constexpr bool es = std::is_same_v<A, B>;

auto a1 = fija;            static_assert(es<decltype(a1), int>);
auto& a2 = fija;           static_assert(es<decltype(a2), int const&>);
auto const& a3 = fija;     static_assert(es<decltype(a3), int const&>);
auto&& a4 = fija;          static_assert(es<decltype(a4), int const&>);
decltype(auto) a5 = fija;  static_assert(es<decltype(a5), int const>);

auto b1 = otra;            static_assert(es<decltype(b1), int>);
auto& b2 = otra;           static_assert(es<decltype(b2), int&>);
auto const& b3 = otra;     static_assert(es<decltype(b3), int const&>);
auto&& b4 = otra;          static_assert(es<decltype(b4), int&>);
decltype(auto) b5 = otra;  static_assert(es<decltype(b5), int&>);

auto c1 = datos;           static_assert(es<decltype(c1), int*>);
auto& c2 = datos;          static_assert(es<decltype(c2), int (&)[3]>);
auto const& c3 = datos;    static_assert(es<decltype(c3), int const (&)[3]>);
auto&& c4 = datos;         static_assert(es<decltype(c4), int (&)[3]>);

auto d1 = 7;               static_assert(es<decltype(d1), int>);
auto const& d3 = 7;        static_assert(es<decltype(d3), int const&>);
auto&& d4 = 7;             static_assert(es<decltype(d4), int&&>);
decltype(auto) d5 = 7;     static_assert(es<decltype(d5), int>);

int main() {}
