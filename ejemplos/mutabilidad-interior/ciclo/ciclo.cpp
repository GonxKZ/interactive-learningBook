#include <iostream>
#include <memory>

struct Estacion {
    const char* nombre;
    std::shared_ptr<Estacion> siguiente;
    ~Estacion() { std::cout << "se destruye " << nombre << '\n'; }
};

int main() {
    auto sol = std::make_shared<Estacion>("Sol");
    auto opera = std::make_shared<Estacion>("Ópera");
    sol->siguiente = opera;
    opera->siguiente = sol;
    std::cout << "fuertes: " << sol.use_count() << " y " << opera.use_count() << '\n';
}
