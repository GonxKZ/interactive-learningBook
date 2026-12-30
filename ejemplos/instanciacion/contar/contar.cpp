#include <print>

template <typename T>
int veces(T) {
    static int llamadas = 0;
    return ++llamadas;
}

int main() {
    veces(1);
    veces(2);
    veces('a');
    std::println("{} {} {}", veces(3), veces('b'), veces(2.5));
}
