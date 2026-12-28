#include <print>
#include <string>
#include <utility>
#include <vector>

struct Alumno {
    std::string nombre;
    std::vector<int> notas;
    Alumno(std::string n, std::vector<int> v) : nombre(std::move(n)), notas(std::move(v)) {}
};

class Clase {
public:
    template <typename... Args>
    Alumno& apuntar(Args&&... args) {
        return alumnos_.emplace_back(std::forward<Args>(args)...);
    }

private:
    std::vector<Alumno> alumnos_;
};

int main() {
    Clase clase;
    std::vector notas{7, 9, 4};
    int const* antes = notas.data();
    Alumno& ana = clase.apuntar("Ana", std::move(notas));
    std::println("{} {} {}", ana.nombre, ana.notas, ana.notas.data() == antes);
}
