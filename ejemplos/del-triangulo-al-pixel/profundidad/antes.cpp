// Cuántas veces se ejecuta el sombreador de fragmentos, contado por la
// propia GPU por software de Mesa.
#include <algorithm>
#include <array>
#include <print>
#include <string>
#include <vector>

#include "gl.hpp"
using namespace gl;

constexpr int LADO = 256, CAPAS = 10;
constexpr unsigned EJECUCIONES = 0x82F4;  // FRAGMENT_SHADER_INVOCATIONS

constexpr const char* COLOCA = R"(#version 330 core
layout(location = 0) in vec2 esquina;
uniform vec4 capa;
void main() { gl_Position = vec4(esquina, capa.x, 1); })";

// region: normal
constexpr const char* NORMAL = R"(#version 330 core
out vec4 pixel;
void main() { pixel = vec4(gl_FragCoord.z); })";
// endregion

// region: escribe
constexpr const char* ESCRIBE = R"(#version 330 core
out vec4 pixel;
void main() {
    pixel = vec4(gl_FragCoord.z);
    gl_FragDepth = gl_FragCoord.z;  // el mismo valor que ya tenía
})";
// endregion

unsigned contar(const char* fragmentos, bool de_cerca_a_lejos) {
    const nombre p = programa(COLOCA, fragmentos);
    glUseProgram(p);
    glClear(BORRAR_COLOR | BORRAR_FONDO);
    nombre consulta = 0;
    glGenQueries(1, &consulta);
    glBeginQuery(EJECUCIONES, consulta);
    for (int i = 0; i < CAPAS; ++i) {
        const int cual = de_cerca_a_lejos ? i : CAPAS - 1 - i;
        const std::array<float, 4> capa{static_cast<float>(cual) / CAPAS, 0, 0, 0};
        glUniform4fv(glGetUniformLocation(p, "capa"), 1, capa.data());
        glDrawArrays(TRIANGULOS, 0, 3);
    }
    glEndQuery(EJECUCIONES);
    nombre veces = 0;
    glGetQueryObjectuiv(consulta, RESULTADO, &veces);
    return veces;
}

int main() {
    abre();
    lienzo(LADO, LADO);
    nombre vao = 0;
    glGenVertexArrays(1, &vao);
    glBindVertexArray(vao);
    bufer(DATOS, std::vector<float>{-1, -1, 3, -1, -1, 3});  // tapa toda la pantalla
    glEnableVertexAttribArray(0);
    glVertexAttribPointer(0, 2, FLOTANTE, FALSO, 8, nullptr);
    std::println("{} capas de {} píxeles", CAPAS, LADO * LADO);
    for (const auto& [titulo, sombreador] :
         {std::pair{"normal", NORMAL}, std::pair{"escribe la profundidad", ESCRIBE}})
        std::println("{:<24}de cerca a lejos {:>7}, de lejos a cerca {:>7}", titulo, contar(sombreador, true),
                     contar(sombreador, false));
    if (glGetError() != 0) return 1;
}
