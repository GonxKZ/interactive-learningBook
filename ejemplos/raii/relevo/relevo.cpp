#include <cerrno>
#include <cstdio>
#include <fstream>
#include <print>
#include <string>
#include "descriptor.hpp"
#include "guarda.hpp"

void escribir(int numero, const std::string& texto) {
    if (texto.empty()) throw std::invalid_argument{"no hay nada que guardar"};
    if (write(numero, texto.data(), texto.size()) != std::ssize(texto) || fsync(numero) == -1)
        throw std::system_error{errno, std::generic_category(), "al escribir"};
}

// region: guardar
void guardar(const std::string& texto) {
    Guarda borrar{[] { unlink("partida.tmp"); }};
    {
        Descriptor archivo{"partida.tmp", O_WRONLY | O_CREAT | O_TRUNC};
        escribir(archivo.numero(), texto);
    }
    if (std::rename("partida.tmp", "partida.txt") == -1)
        throw std::system_error{errno, std::generic_category(), "partida.txt"};
    borrar.desactivar();
}
// endregion

void ensenar() {
    std::string linea;
    std::getline(std::ifstream{"partida.txt"}, linea);
    std::println("  partida.txt: «{}»", linea);
    std::println("  ¿queda partida.tmp? {}", access("partida.tmp", F_OK) == 0 ? "sí" : "no");
}

int main() {
    std::println("guardar nivel 7");
    guardar("nivel 7");
    ensenar();
    std::println("guardar una partida vacía");
    try {
        guardar("");
    } catch (const std::invalid_argument& e) {
        std::println("  capturada: {}", e.what());
    }
    ensenar();
}
