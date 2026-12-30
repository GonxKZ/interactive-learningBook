#include <memory>

void guardar(int* dato);
void guardar(std::unique_ptr<int> dato);

void con_puntero(int* dato) {
    guardar(dato);
}

void con_dueno(std::unique_ptr<int> dato) {
    guardar(std::move(dato));
}
