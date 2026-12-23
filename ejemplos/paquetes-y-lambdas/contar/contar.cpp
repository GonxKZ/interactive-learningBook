#include <print>

template <typename... Ts>
void contar(Ts const&... valores) {
    std::println("{} y {}", sizeof...(Ts), sizeof...(valores));
}

int main() {
    contar();
    contar(7);
    contar(7, 2.5, 'x');
}
