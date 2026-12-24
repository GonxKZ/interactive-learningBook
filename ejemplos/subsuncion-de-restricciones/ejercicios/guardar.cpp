#include <print>

template <typename T>
concept DeCuatro = sizeof(T) >= 4;
template <typename T>
concept DeOcho = DeCuatro<T> && sizeof(T) >= 8;

void guardar(DeCuatro auto) { std::println("cuatro o más"); }
void guardar(DeOcho auto) { std::println("ocho o más"); }

int main() {
    guardar(1.5f);
    guardar(1.5);
}
