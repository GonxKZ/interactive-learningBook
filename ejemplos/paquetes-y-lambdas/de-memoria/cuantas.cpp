#include <print>

template <typename... Ts>
void contar(Ts... valores) {
    std::println("{}", sizeof...(valores));
}

int main() {
    contar(1);
    contar(20);
    contar(1L);
    contar('a', 1);
    contar(1, 'a');
    contar();
}
