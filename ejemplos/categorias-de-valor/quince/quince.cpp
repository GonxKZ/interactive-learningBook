#include <cstdio>
#include <string>
#include <utility>
#include <vector>

template <class T> constexpr const char* categoria      = "prvalue";
template <class T> constexpr const char* categoria<T&>  = "lvalue";
template <class T> constexpr const char* categoria<T&&> = "xvalue";

#define VER(...) std::printf("%-26s %s\n", #__VA_ARGS__, categoria<decltype((__VA_ARGS__))>)

// region: programa
struct Alumno {
    std::string nombre;
    int nota = 0;
};

std::vector<Alumno> leer(const char* archivo);

void repasar(std::vector<Alumno>& clase, Alumno&& nuevo) {
    clase.push_back(std::move(nuevo));
    int mejor = -1;
    for (auto it = clase.begin(); it != clase.end(); ++it)
        if (it->nota > mejor) mejor = it->nota;
    const std::string saludo = "Hola, " + clase[0].nombre;
    std::puts(saludo.c_str());
}
// endregion

int main() {
    std::vector<Alumno> clase{{"Ada", 9}};
    Alumno nueva;
    Alumno&& nuevo = std::move(nueva);
    auto it = clase.begin();
    int mejor = 0;
    // region: preguntas
    VER(clase);
    VER(nuevo);
    VER(std::move(nuevo));
    VER(std::move(nuevo).nombre);
    VER(-1);
    VER(clase.begin());
    VER(++it);
    VER(it++);
    VER(it->nota);
    VER(it->nota > mejor);
    VER(mejor = it->nota);
    VER("Hola, ");
    VER(clase[0].nombre);
    VER("Hola, " + clase[0].nombre);
    VER(leer("clase.txt"));
    // endregion
}
