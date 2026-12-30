#include <cstddef>
#include <print>
#include <type_traits>

void borrar(int) { std::println("la ficha con ese número"); }
void borrar(char const*) { std::println("la ficha con ese nombre"); }

static_assert(std::is_same_v<decltype(NULL), long>);

int main() {
    borrar(0);
    borrar(nullptr);
#ifdef NULO
    borrar(NULL);
#endif
}
