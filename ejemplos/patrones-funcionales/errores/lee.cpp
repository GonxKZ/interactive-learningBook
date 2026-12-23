#include <cstdlib>
#include <format>
#include <print>
#include <string>
#include <vector>

#include "marca.hpp"

int main(int, char** argv) {
    // De cada mil líneas, `malas` tienen una letra donde iba un número.
    const int malas = std::atoi(argv[2]), vueltas = std::atoi(argv[3]);
    std::vector<std::string> lineas;
    for (int i = 0; i < 1000; ++i) {
        const int s = 9000 + i * 7919 % 9000;
        lineas.push_back(std::format("{}:{:02}:{:02}", s / 3600,
                                     s / 60 % 60, s % 60));
        if (i * 617 % 1000 < malas) lineas.back()[2] = 'x';
    }
    long suma = 0;
    int fallan = 0;
    const auto un_codigo = [&](const std::string& t) {
        int s;
        Fallo f;
        if (con_codigo::segundos(t, s, f)) suma += s;
        else ++fallan;
    };
    const auto una_excepcion = [&](const std::string& t) {
        try {
            suma += con_excepcion::segundos(t);
        } catch (const con_excepcion::Error&) {
            ++fallan;
        }
    };
    const auto un_expected = [&](const std::string& t) {
        if (const auto s = con_expected::segundos(t)) suma += *s;
        else ++fallan;
    };
    for (int v = 0; v < vueltas; ++v)
        for (const std::string& t : lineas) {
            if (argv[1][0] == 'c') un_codigo(t);
            else if (argv[1][0] == 'l') una_excepcion(t);
            else un_expected(t);
        }
    std::println("{} {}", suma / vueltas, fallan / vueltas);
}
