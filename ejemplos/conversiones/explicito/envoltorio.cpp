#include <concepts>
#include <string>
#include <utility>

template <class T>
struct Envoltorio {
    T dentro;
    template <class U>
    explicit(!std::convertible_to<U, T>) Envoltorio(U&& u)
        : dentro(std::forward<U>(u)) {}
};

struct Metros {
    double n;
    explicit Metros(double x) : n{x} {}
};

Envoltorio<std::string> nombre = "Ada";
Envoltorio<Metros> largo{3.0};
#ifdef COPIA
Envoltorio<Metros> ancho = 3.0;
#endif
