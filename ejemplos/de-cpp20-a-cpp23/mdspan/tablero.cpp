// region: tablero
#include <mdspan>
#include <vector>

int main() {
    std::vector<int> casillas(64);
    std::mdspan tablero(casillas.data(), 8, 8);  // las mismas 64, vistas en filas y columnas
    tablero[1, 4] = 1;
}
// endregion
