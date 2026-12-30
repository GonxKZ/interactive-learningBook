#pragma once
#include <deque>
#include <istream>
#include <optional>
#include <sstream>
#include <stdexcept>
#include <string>

// region: tipo
struct Tipo {
    std::string nombre;
    const Tipo* padre = nullptr;
    std::optional<int> vida, velocidad;  // lo que no ponga lo dice el padre
    std::optional<std::string> grito;
};

struct Dron {
    const Tipo* tipo;
    int vida;  // la que le queda a este
};
// endregion

// region: pregunta
int velocidad(const Tipo& t) {  // subiendo por los padres cada vez
    return t.velocidad ? *t.velocidad : velocidad(*t.padre);
}
// endregion

// region: copia
void hereda(Tipo& t) {  // una sola vez, al cargar
    if (t.padre == nullptr) return;
    if (!t.vida) t.vida = t.padre->vida;
    if (!t.velocidad) t.velocidad = t.padre->velocidad;
    if (!t.grito) t.grito = t.padre->grito;
}
// endregion

// region: lee
// Una línea por tipo. Un guion es lo que se deja como en el padre.
std::deque<Tipo> lee(std::istream& archivo, bool copia) {
    std::deque<Tipo> tipos;  // no se mudan al crecer, y se les apunta
    std::string linea;
    while (std::getline(archivo, linea)) {
        std::istringstream l{linea};
        std::string nombre, padre, vida, velocidad, grito;
        l >> nombre >> padre >> vida >> velocidad >> grito;
        Tipo t;
        t.nombre = nombre;
        for (const Tipo& otro : tipos)
            if (otro.nombre == padre) t.padre = &otro;
        if (padre != "-" && t.padre == nullptr)
            throw std::runtime_error{nombre + " sale de " + padre +
                                     ", que no existe"};
        if (vida != "-") t.vida = std::stoi(vida);
        if (velocidad != "-") t.velocidad = std::stoi(velocidad);
        if (grito != "-") t.grito = grito;
        if (copia) hereda(t);
        tipos.push_back(t);
    }
    return tipos;
}
// endregion
