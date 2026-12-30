#include <utility>

struct Alumno { char letra; int nota; };

int de_struct(Alumno alumno) {
    auto [letra, nota] = alumno;
    return nota;
}

double de_par(std::pair<int, double> par) {
    auto& [primero, segundo] = par;
    return segundo;
}
