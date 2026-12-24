#include <algorithm>
#include <print>
#include <string>
#include <vector>

struct Persona {
    std::string nombre;
    int edad;
};

int main() {
    std::vector<Persona> gente{{"Ana", 31}, {"Zoe", 19}, {"Leo", 40}};
    std::ranges::sort(gente, {}, &Persona::edad);
    for (Persona const& p : gente) std::print("{} ", p.nombre);
    std::ranges::sort(gente, std::greater{}, &Persona::nombre);
    for (Persona const& p : gente) std::print("{} ", p.nombre);
    std::println("");
}
