#include <map>
#include <print>
#include <string>
#include <type_traits>
#include <vector>

template <typename T>
using PorNombre = std::map<std::string, T>;

int main() {
    PorNombre<int> edades{{"Ana", 31}};
    PorNombre<std::vector<int>> notas{{"Ana", {7, 9}}};
    std::println("{} {}", edades.at("Ana"), notas.at("Ana"));
    static_assert(std::is_same_v<PorNombre<int>, std::map<std::string, int>>);
}
