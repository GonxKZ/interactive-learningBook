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
    auto leo = std::ranges::find(gente, "Leo", &Persona::nombre);
    auto mayor = std::ranges::max(gente, {}, &Persona::edad);
    std::println("{} {} {}", gente.front().nombre, leo->edad,
                 mayor.nombre);
}
