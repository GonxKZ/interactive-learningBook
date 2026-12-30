#include <print>
#include <random>
#include <span>
#include <string_view>
#include <vector>

long con_vistas(std::span<int const> v);
long a_mano(std::span<int const> v);

int main(int, char* argumentos[]) {
    std::mt19937 azar{7};
    std::vector<int> v(1'000'000);
    for (int& n : v) n = int(azar() % 1000);
    std::string_view que = argumentos[1];
    if (que == "vista") std::println("{}", con_vistas(v));
    if (que == "bucle") std::println("{}", a_mano(v));
}
