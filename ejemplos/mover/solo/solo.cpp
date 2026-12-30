#include <fstream>
#include <iostream>
#include <memory>
#include <thread>
#include <type_traits>
#include <utility>

// region: preguntar
template <class T>
void contar(const char* nombre) {
    std::cout << nombre << "  se copia: " << std::is_copy_constructible_v<T>
              << "  se mueve: " << std::is_move_constructible_v<T> << '\n';
}
// endregion

int main() {
    std::cout << std::boolalpha;
    contar<std::unique_ptr<int>>("std::unique_ptr");
    contar<std::thread>("std::thread    ");
    contar<std::ofstream>("std::ofstream  ");
#ifdef COPIAR
    // region: copiar
    std::ofstream uno("notas.txt");
    std::ofstream otro = uno;
    // endregion
#endif
}
