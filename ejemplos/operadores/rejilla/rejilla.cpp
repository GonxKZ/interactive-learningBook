#include <iostream>
#include <vector>

// region: clase
class Rejilla {
public:
    Rejilla(int filas, int columnas) : columnas_(columnas), celdas_(filas * columnas) {}

    double& operator[](int fila, int columna) { return celdas_[fila * columnas_ + columna]; }
    double operator[](int fila, int columna) const { return celdas_[fila * columnas_ + columna]; }

private:
    int columnas_;
    std::vector<double> celdas_;
};
// endregion

int main() {
    // region: usar
    Rejilla calor(4, 8);
    calor[2, 5] = 36.5;
    calor[2, 5] += 1;
    const Rejilla& solo_leer = calor;
    std::cout << solo_leer[2, 5] << ' ' << solo_leer[0, 0] << '\n';
    // endregion
}
