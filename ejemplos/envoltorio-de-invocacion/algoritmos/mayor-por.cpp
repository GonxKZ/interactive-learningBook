#include <functional>
#include <print>
#include <string>
#include <vector>

struct Persona {
    std::string nombre;
    int edad;
};

template <typename T, typename Proy>
T const& mayor_por(std::vector<T> const& v, Proy proy) {
    T const* mejor = &v.front();
    for (T const& x : v)
        if (std::invoke(proy, *mejor) < std::invoke(proy, x)) mejor = &x;
    return *mejor;
}

int main() {
    std::vector<Persona> gente{{"Ana", 31}, {"Leonor", 19}, {"Leo", 40}};
    auto largo = [](Persona const& p) { return p.nombre.size(); };
    std::println("{}", mayor_por(gente, &Persona::edad).nombre);
    std::println("{}", mayor_por(gente, largo).nombre);
}
