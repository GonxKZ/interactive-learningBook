#include <print>

template <typename T>
void guardar(T) { std::println("guardar(T)"); }

void guardar(int*) { std::println("la escrita para int*"); }

template <typename T>
void guardar(T*) { std::println("guardar(T*)"); }

int main() {
    int nota = 7;
    guardar(&nota);
}
