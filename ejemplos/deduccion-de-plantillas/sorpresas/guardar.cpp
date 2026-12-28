#include <print>
#include <type_traits>
#include <vector>

template <typename... Ts>
auto guardar(Ts... cosas) { return std::vector{cosas...}; }

template <typename... Ts>
auto guardar_bien(Ts... cosas) {
    return std::vector<std::common_type_t<Ts...>>{cosas...};
}

int main() {
    std::vector notas{7, 9, 4};
    std::println("{} {}", guardar(notas, notas).size(), guardar(notas).size());
    std::println("{} {}", guardar_bien(notas, notas).size(), guardar_bien(notas).size());
}
