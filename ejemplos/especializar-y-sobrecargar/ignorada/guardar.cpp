#include <print>

template <typename T>
void guardar(T) { std::println("guardar(T)"); }

#ifndef DESPUES
template <>
void guardar(int*) { std::println("la escrita para int*"); }
#endif

template <typename T>
void guardar(T*) { std::println("guardar(T*)"); }

#ifdef DESPUES
template <>
void guardar(int*) { std::println("la escrita para int*"); }
#endif

int main() {
    int nota = 7;
    guardar(&nota);
}
