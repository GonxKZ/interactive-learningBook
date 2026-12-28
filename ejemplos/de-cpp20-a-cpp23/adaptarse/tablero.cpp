#include <print>
#include <vector>
#include <version>

// region: adaptarse
#if __cpp_lib_mdspan >= 202207L
#include <mdspan>
using tablero = std::mdspan<int, std::dextents<int, 2>>;
#else
class tablero {  // lo justo para este programa
public:
    tablero(int *primera, int filas, int columnas) : primera_(primera), filas_(filas), columnas_(columnas) {}
    int &operator[](int fila, int columna) const { return primera_[fila * columnas_ + columna]; }
    int extent(int cual) const { return cual == 0 ? filas_ : columnas_; }

private:
    int *primera_;
    int filas_, columnas_;
};
#endif

int main() {
    std::vector<int> casillas(12);
    tablero mesa(casillas.data(), 3, 4);
    mesa[1, 2] = 7;
    for (int fila = 0; fila < mesa.extent(0); fila++) {
        for (int columna = 0; columna < mesa.extent(1); columna++) std::print("{} ", mesa[fila, columna]);
        std::println("");
    }
}
// endregion
