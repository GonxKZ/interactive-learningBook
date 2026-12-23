#include <bit>
#include <cmath>
#include <cstdint>
#include <iostream>
#include <random>
#include <vector>

// Un nivel de 32 × 32 habitaciones de 6 × 6 casillas. Cada habitación es
// una hoja, y entre dos vecinas hay a veces una puerta de 2.
constexpr int LADO = 32, PASO = 7, MIDE = LADO * PASO + 1;
constexpr int HOJAS = LADO * LADO;

struct Nivel {
    std::vector<bool> pared = std::vector<bool>(MIDE * MIDE);
    bool hay(int x, int y) const { return pared[y * MIDE + x]; }
};

Nivel hacer_nivel() {
    Nivel n;
    for (int y = 0; y < MIDE; y++)
        for (int x = 0; x < MIDE; x++)
            n.pared[y * MIDE + x] = x % PASO == 0 || y % PASO == 0;
    std::mt19937 azar(1996);
    for (int f = 0; f < LADO; f++)
        for (int c = 0; c < LADO; c++) {
            int este = azar() % 10, a = 1 + azar() % 5;
            int sur = azar() % 10, b = 1 + azar() % 5;
            int x = c * PASO, y = f * PASO;
            for (int i = 0; i < 2; i++) {
                if (este < 8 && c + 1 < LADO)
                    n.pared[(y + a + i) * MIDE + x + PASO] = false;
                if (sur < 8 && f + 1 < LADO)
                    n.pared[(y + PASO) * MIDE + x + b + i] = false;
            }
        }
    return n;
}

using Bytes = std::vector<std::uint8_t>;

// region: marcar
// Apunta en `ve` las hojas por las que pasa el rayo hasta dar en pared.
void marcar(const Nivel &n, double x, double y, double a, Bytes &ve) {
    double dx = std::cos(a) / 8, dy = std::sin(a) / 8;
    for (; !n.hay(int(x), int(y)); x += dx, y += dy) {
        int hoja = int(y) / PASO * LADO + int(x) / PASO;
        ve[hoja / 8] |= 1 << (hoja % 8);
    }
}
// endregion

// region: comprimir
// Un byte que no es 0 se copia. De los ceros seguidos se guarda un 0 y
// cuántos son.
Bytes comprimir(const Bytes &bits) {
    Bytes sale;
    for (std::size_t i = 0; i < bits.size(); i++) {
        sale.push_back(bits[i]);
        if (bits[i] != 0) continue;
        std::uint8_t ceros = 1;
        while (i + 1 < bits.size() && bits[i + 1] == 0 && ceros < 255) {
            ceros++;
            i++;
        }
        sale.push_back(ceros);
    }
    return sale;
}
// endregion

Bytes descomprimir(const Bytes &corto) {
    Bytes bits;
    for (std::size_t i = 0; i < corto.size(); i++)
        if (corto[i] != 0) bits.push_back(corto[i]);
        else bits.insert(bits.end(), corto[++i], 0);
    return bits;
}

int main() {
    const Nivel nivel = hacer_nivel();
    std::vector<Bytes> ve(HOJAS, Bytes(HOJAS / 8));
    // region: calcular
    for (int hoja = 0; hoja < HOJAS; hoja++)
        for (int punto = 0; punto < 9; punto++) {
            double x = hoja % LADO * PASO + 1.5 + punto % 3 * 2.5;
            double y = hoja / LADO * PASO + 1.5 + punto / 3 * 2.5;
            for (int k = 0; k < 720; k++)
                marcar(nivel, x, y, k * 3.14159265 / 360, ve[hoja]);
        }
    // endregion

    int enteros = 0, cortos = 0, vistas = 0, mas = 0, la_que_mas = 0;
    for (int hoja = 0; hoja < HOJAS; hoja++) {
        Bytes corto = comprimir(ve[hoja]);
        if (descomprimir(corto) != ve[hoja]) return 1;
        enteros += int(ve[hoja].size());
        cortos += int(corto.size());
        int cuantas = 0;
        for (std::uint8_t b : ve[hoja]) cuantas += std::popcount(b);
        if (cuantas > mas) { mas = cuantas; la_que_mas = hoja; }
        vistas += cuantas;
    }
    std::cout << HOJAS << " hojas. Desde una se ven " << vistas / HOJAS
              << " de media, y " << mas << " como mucho\n"
              << enteros << " bytes, y comprimidos, " << cortos << '\n';

    // Alrededor de la que más ve.
    const int fila = la_que_mas / LADO;
    for (int hoja = (fila - 6) * LADO; hoja < (fila + 7) * LADO; hoja++) {
        bool se_ve = ve[la_que_mas][hoja / 8] >> (hoja % 8) & 1;
        std::cout << (hoja == la_que_mas ? '@' : se_ve ? 'o' : '.')
                  << (hoja % LADO == LADO - 1 ? "\n" : "");
    }
}
