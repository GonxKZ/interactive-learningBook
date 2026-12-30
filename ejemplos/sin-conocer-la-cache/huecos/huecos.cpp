// Un array ordenado que deja huecos. Cuando un trozo se llena se
// reparte de nuevo la ventana más pequeña en la que quede sitio.
#include <algorithm>
#include <bit>
#include <cmath>
#include <print>
#include <random>
#include <vector>

constexpr int HUECO = -1;

struct ConHuecos {
    std::vector<int> casillas = std::vector<int>(16, HUECO);
    int trozo = 4; // casillas de la ventana más pequeña
    long movidos = 0, dentro = 0;

    int alto() const {
        return std::countr_zero(casillas.size() / std::size_t(trozo));
    }
    // region: caben
    // Cuántos admite una ventana del piso `piso`. La más pequeña se
    // puede llenar, y el array entero, solo hasta la mitad.
    int caben(int piso) const {
        int casillas_suyas = trozo << piso;
        return casillas_suyas - casillas_suyas * piso / (2 * alto());
    }
    // endregion

    void reparte(int desde, int cuantas, const std::vector<int>& suyos) {
        std::fill_n(casillas.begin() + desde, cuantas, HUECO);
        for (long i = 0; i < long(suyos.size()); i++)
            casillas[desde + i * cuantas / long(suyos.size())] = suyos[i];
        movidos += long(suyos.size());
    }

    // region: mete
    // `detras` es la casilla del anterior a `clave`, o −1.
    void mete(int clave, int detras) {
        dentro++;
        for (int piso = 0;; piso++) {
            int cuantas = trozo << piso;
            if (piso > alto()) { // ni en el array entero
                casillas.resize(casillas.size() * 2, HUECO);
                trozo = std::bit_ceil(
                    unsigned(std::bit_width(casillas.size()) - 1));
                piso = alto();
                cuantas = int(casillas.size());
            }
            int desde = std::max(detras, 0) / cuantas * cuantas;
            std::vector<int> suyos;
            if (detras < desde) suyos.push_back(clave);
            for (int i = desde; i < desde + cuantas; i++) {
                if (casillas[i] != HUECO) suyos.push_back(casillas[i]);
                if (i == detras) suyos.push_back(clave);
            }
            if (int(suyos.size()) <= caben(piso)) {
                reparte(desde, cuantas, suyos);
                return;
            }
        }
    }
    // endregion

    // Búsqueda dicotómica que se aparta de los huecos.
    int anterior(int clave) const {
        int izquierda = -1, derecha = int(casillas.size());
        while (true) {
            int medio = izquierda + (derecha - izquierda) / 2, i = medio;
            while (i > izquierda && casillas[i] == HUECO) i--;
            if (i == izquierda) {
                i = medio + 1;
                while (i < derecha && casillas[i] == HUECO) i++;
                if (i >= derecha) return izquierda;
            }
            if (casillas[i] < clave) izquierda = i;
            else derecha = i;
        }
    }
};

int main() {
    std::println("elementos movidos por cada uno que se mete");
    std::println("            con huecos             sin huecos");
    std::println(
        "       n    al azar  por delante      al azar   log² n");
    for (int n = 1000; n <= 1'000'000; n *= 10) {
        std::print("{:8}", n);
        for (bool delante : {false, true}) {
            ConHuecos array;
            std::mt19937 azar{2026};
            for (int i = 0; i < n; i++) {
                int clave = delante ? n - i : int(azar() >> 1);
                array.mete(clave, array.anterior(clave));
            }
            int previa = HUECO;
            for (int clave : array.casillas) {
                if (clave == HUECO) continue;
                if (clave < previa) return 1; // desordenado
                previa = clave;
            }
            std::print("{:{}.1f}", double(array.movidos) / n,
                       delante ? 13 : 11);
        }
        // Sin huecos se mueve, de media, la mitad de lo que haya.
        double logaritmo = std::log2(n);
        std::println("{:13}{:9.0f}", n / 4, logaritmo * logaritmo);
    }
}
