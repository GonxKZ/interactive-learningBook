#include <print>

template <typename T>
concept Mediano = sizeof(T) <= 8;
#ifdef DICHO
template <typename T>
concept Corto = Mediano<T> && (sizeof(T) <= 4);
#else
template <typename T>
concept Corto = sizeof(T) <= 4;
#endif

void ver(Mediano auto) { std::println("la de Mediano"); }
void ver(Corto auto) { std::println("la de Corto"); }

int main() { ver(7); }
