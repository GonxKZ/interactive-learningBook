// Ejecuta casos de la pecera bajo lackey. Lee uno por línea:
// PROGRAMA CUANTAS FOTOGRAMAS SEMILLA CLASES BARAJADOS.
//
// De cada caso escribe dónde empieza la memoria dinámica del programa, y al principio de todo, dónde
// están sus tablas. Una escritura en `marca` separa en la traza lo que hace el programa al mover las
// partículas de lo que hace al crearse y al recibir los empujones. Con el argumento `volcar` escribe además cómo acaban las
// partículas; se pide aparte, sin lackey, porque escribir números cuesta más que moverlas.
#include <cstdint>
#include <cstdlib>
#include <cstring>
#include "programas.hpp"

static volatile int marca;
static void *volatile guardado;
static char salida[1 << 20];

static void anotar_tabla(int clase, const void *entrada) {
    std::printf(" v%d=%lx", clase, reinterpret_cast<unsigned long>(entrada));
}

// La biblioteca de C guarda lo poco que se ha liberado al arrancar para darlo otra vez. Se le pide todo de
// golpe y así, a partir de aquí, cada bloque sale del final de la memoria dinámica.
static void gastar_lo_liberado() {
    for (size_t bytes = 24; bytes <= 1032; bytes += 16)
        for (int k = 0; k < 8; ++k) guardado = std::malloc(bytes);
}

// Deja la memoria dinámica lista para que el siguiente malloc dé una dirección que acabe en 0x10 (mod 64):
// el bloque, con su cabecera, empieza entonces al principio de una línea de caché.
static uintptr_t alinear() {
    const auto anterior = reinterpret_cast<uintptr_t>(std::malloc(24));
    const uintptr_t siguiente = anterior + 32;
    size_t hueco = (16 - siguiente) & 63;
    if (hueco == 0) return siguiente;
    if (hueco < 32) hueco += 64;
    return reinterpret_cast<uintptr_t>(std::malloc(hueco - 8)) + hueco;
}

int main(int argc, char **) {
    const bool volcar_al_final = argc > 1;
    gastar_lo_liberado();
    std::setvbuf(stdout, salida, _IOFBF, sizeof salida);
    char nombre[16];
    int cuantas, fotogramas, clases, barajados;
    unsigned semilla;
    std::printf("marca=%lx", reinterpret_cast<unsigned long>(&marca));
    std::printf(" funciones=%lx", reinterpret_cast<unsigned long>(tabla_funciones()));
    objetos_tablas(anotar_tabla);
    std::printf("\n");
    while (std::scanf("%15s %d %d %u %d %d", nombre, &cuantas, &fotogramas, &semilla, &clases, &barajados) == 6) {
        const float lado = lado_de_caja(cuantas);
        for (const Programa &programa : programas) {
            if (std::strcmp(programa.nombre, nombre) != 0) continue;
            // Nada se libera: así cada bloque sale del final de la memoria y nunca de un hueco.
            auto &por_id = *new std::vector<partida>(partidas(cuantas, semilla, clases));
            auto &vecinas = *new Vecinas(cuantas);
            const uintptr_t primero = alinear();
            programa.crear(por_id.data(), cuantas, barajados, semilla);
            for (int k = 0; k < fotogramas; ++k) {
                empujar(programa, vecinas, por_id);
                marca = 1;
                programa.fotograma(lado);
                marca = 0;
            }
            std::printf("caso primero=%lx\n", static_cast<unsigned long>(primero));
            if (volcar_al_final) volcar(programa, por_id);
        }
    }
}
