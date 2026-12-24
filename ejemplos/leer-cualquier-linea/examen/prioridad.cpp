// Las líneas 6 y 7 son de JSON for Modern C++ 3.12.0, de Niels Lohmann (licencia MIT).
#include <cstring>
#include <print>
#include <vector>

template<unsigned N> struct priority_tag : priority_tag < N - 1 > {};
template<> struct priority_tag<0> {};

auto largo(auto const& x, priority_tag<2>) -> decltype(x.size()) { return x.size(); }
auto largo(auto const& x, priority_tag<1>) -> decltype(std::strlen(x)) { return std::strlen(x); }
auto largo(auto const&, priority_tag<0>) { return 1; }

int main() {
    std::println("{}", largo(std::vector{7, 8, 9}, priority_tag<2>{}));
    std::println("{}", largo("hola", priority_tag<2>{}));
    std::println("{}", largo(2.5, priority_tag<2>{}));
}
