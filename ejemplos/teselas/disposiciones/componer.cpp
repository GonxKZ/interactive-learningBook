#include <algorithm>
#include <cstdio>
#include <cstdlib>
#include <string>
#include <vector>

// region: disposicion
/** Un nivel de una disposición: cuántos hay y cuánto se avanza con cada uno. */
struct Nivel {
    int cuantos, paso;
};

/** De coordenada a posición. El primer nivel es el que cambia más deprisa. */
using Disposicion = std::vector<Nivel>;

int posicion(const Disposicion &d, int i) {
    int suma = 0;
    for (auto [cuantos, paso] : d) {
        suma += i % cuantos * paso;
        i /= cuantos;
    }
    return suma;
}
// endregion

// region: componer
/** Lo que sale de recorrer «fuera» con los pasos de un nivel de «dentro». */
Disposicion componer(const Disposicion &fuera, Nivel dentro) {
    Disposicion salida;
    auto [quedan, salto] = dentro;
    for (auto [cuantos, paso] : fuera) {
        if (quedan == 1) break;
        if (salto >= cuantos) {  // este nivel se lo salta entero
            if (salto % cuantos != 0) std::exit(1);
            salto /= cuantos;
            continue;
        }
        if (cuantos % salto != 0) std::exit(1);
        const int caben = std::min(cuantos / salto, quedan);
        salida.push_back({caben, paso * salto});
        quedan /= caben;
        salto = 1;
    }
    return salida;
}
// endregion

std::string escrito(const Disposicion &d, int Nivel::*cual) {
    std::string texto = d.size() > 1 ? "(" : "";
    for (size_t i = 0; i < d.size(); i++) texto += (i > 0 ? ", " : "") + std::to_string(d[i].*cual);
    return texto + (d.size() > 1 ? ")" : "");
}

/** Escribe una disposición como en los artículos, los tamaños a un lado de los dos puntos y los pasos al otro. */
void escribir(const char *que, const Disposicion &d) {
    std::printf("%-16s %10s : %s\n", que, escrito(d, &Nivel::cuantos).c_str(), escrito(d, &Nivel::paso).c_str());
}

int main(int argc, char **) {
    constexpr int N = 8192, HILOS = 128;
    // region: tesela
    // La tesela de A en la memoria global: 16 columnas por 128 filas.
    Disposicion tesela{{16, 1}, {128, N}};
    // Quién la trae: ocho números de una vez, 128 hilos, dos viajes.
    const Nivel numeros{8, 1}, hilos{HILOS, 8}, viajes{2, 8 * HILOS};
    // endregion
    if (argc > 1) tesela = {{128, 1}, {16, N}};  // la de B, tumbada

    escribir("la tesela", tesela);
    const Disposicion de_numeros = componer(tesela, numeros), de_hilos = componer(tesela, hilos),
                      de_viajes = componer(tesela, viajes);
    escribir("ocho numeros", de_numeros);
    escribir("128 hilos", de_hilos);
    escribir("dos viajes", de_viajes);

    // Lo mismo, con la cuenta que hace a mano el kernel.
    int iguales = 0;
    const int por_fila = tesela[0].cuantos / 8;
    for (int hilo = 0; hilo < HILOS; hilo++)
        for (int viaje = 0; viaje < 2; viaje++)
            for (int numero = 0; numero < 8; numero++) {
                const int i = hilo + viaje * HILOS;
                const int a_mano = i / por_fila * N + i % por_fila * 8 + numero;
                iguales += a_mano == posicion(de_numeros, numero) + posicion(de_hilos, hilo) + posicion(de_viajes, viaje);
            }
    std::printf("\n%d direcciones iguales de %d\n", iguales, HILOS * 2 * 8);
}
