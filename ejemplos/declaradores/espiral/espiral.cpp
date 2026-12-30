#include <print>
#include <type_traits>

int main() {
    int* m[2][3]{};
    using ComoElCompilador = std::add_pointer_t<int>[2][3];
    using Fila = int[3];
    using ComoLaEspiral = std::add_pointer_t<Fila>[2];

    std::println("{}", std::is_same_v<decltype(m), ComoElCompilador>);
    std::println("{}", std::is_same_v<decltype(m), ComoLaEspiral>);
    std::println("{} {}", sizeof m, sizeof(ComoLaEspiral));
}
