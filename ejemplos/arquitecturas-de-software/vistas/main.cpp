#include <unistd.h>
#include <cstdio>
#include <filesystem>
#include <fstream>
#include <iostream>
#include <set>
#include "guardar.hpp"

// Lo que dice el núcleo de este programa mientras está en marcha.
void quien_hay() {
    std::set<std::string> hilos;
    for (const auto& h : std::filesystem::directory_iterator("/proc/self/task")) {
        std::string nombre;
        std::getline(std::ifstream(h.path() / "comm"), nombre);
        hilos.insert(nombre);
    }
    for (const std::string& h : hilos) std::cout << "  hilo     " << h << '\n';
    std::cout << std::flush;
}

int main() {
    Mundo mundo{{{1, 1}, {1.5f, 1}, {4, 4}}};
    std::jthread disco = guardar(mundo);
    std::FILE* pantalla = popen("exec ./dibujo", "w");  // otro programa
    mundo.paso();
    std::this_thread::sleep_for(std::chrono::milliseconds(50));
    std::cout << "en marcha\n";
    quien_hay();
    for (Vec v : mundo.p) std::fprintf(pantalla, "%g %g\n", double(v.x), double(v.y));
    pclose(pantalla);
}
