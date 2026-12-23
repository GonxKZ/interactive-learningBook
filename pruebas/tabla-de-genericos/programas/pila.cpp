#include <cstdio>
#include <string>
#include <typeinfo>
#include <vector>
struct Persona { std::string nombre; int edad; };
template <typename T>
struct Pila {
    std::vector<T> datos;
    [[gnu::noinline]] static void meter(Pila& p, T x) { p.datos.push_back(x); }
};
int main() {
    void* codigos[] = {(void*)&Pila<int>::meter, (void*)&Pila<double>::meter, (void*)&Pila<std::string>::meter,
                       (void*)&Pila<Persona>::meter};
    const std::type_info* clases[] = {&typeid(Pila<int>), &typeid(Pila<double>), &typeid(Pila<std::string>),
                                      &typeid(Pila<Persona>)};
    for (int i = 0; i < 4; ++i)
        for (int j = i + 1; j < 4; ++j)
            std::printf("%d %d %s %s\n", i, j, codigos[i] == codigos[j] ? "mismo" : "otro",
                        *clases[i] == *clases[j] ? "misma" : "otra");
}
