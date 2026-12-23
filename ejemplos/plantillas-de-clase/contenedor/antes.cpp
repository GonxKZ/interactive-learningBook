#include <array>
#include <vector>

template <typename T, template <typename> class Contenedor>
struct Pila {
    Contenedor<T> datos;
};

#ifdef CON_ARRAY
Pila<int, std::array> pila;
#else
Pila<int, std::vector> pila;
#endif
