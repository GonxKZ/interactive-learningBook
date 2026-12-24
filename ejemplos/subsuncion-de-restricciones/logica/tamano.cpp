#include <print>

template <typename T>
    requires (sizeof(T) >= 4)
void guardar(T) { std::println("cuatro o más"); }

template <typename T>
    requires (sizeof(T) >= 8)
void guardar(T) { std::println("ocho o más"); }

int main() {
    guardar(1.5f);
#ifdef CON_DOUBLE
    guardar(1.5);
#endif
}
