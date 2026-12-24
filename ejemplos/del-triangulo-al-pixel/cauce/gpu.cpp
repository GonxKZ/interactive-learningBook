// El mismo triángulo, dibujado por OpenGL en la GPU por software de Mesa.
#include <cstddef>
#include <cstdlib>
#include <print>
#include <vector>

#include "gl.hpp"
#include "raster.hpp"
#include "triangulo.hpp"
using namespace gl;

constexpr int LADO = 16;

// region: sombreadores
constexpr const char* VERTICE = R"(#version 330 core
layout(location = 0) in vec3 posicion;
layout(location = 1) in vec4 color;
uniform mat4 modelo, vista, proyeccion;
out vec4 tinte;
void main() {
    tinte = color;
    gl_Position = proyeccion * vista * modelo * vec4(posicion, 1);
})";
constexpr const char* FRAGMENTO = R"(#version 330 core
in vec4 tinte;
out vec4 pixel;
void main() { pixel = tinte; })";
// endregion

inline Orden<void(nombre, entero*)> glGetIntegerv{"glGetIntegerv"};

using Imagen = std::vector<std::array<std::uint8_t, 4>>;

Imagen con_opengl() {
    abre();
    lienzo(LADO, LADO);
    const nombre p = programa(VERTICE, FRAGMENTO);
    glUseProgram(p);
    for (auto [n, m] : {std::pair{"modelo", modelo()}, std::pair{"vista", vista()},
                        std::pair{"proyeccion", proyeccion()}})
        glUniformMatrix4fv(glGetUniformLocation(p, n), 1, 0, &m[0].x);
    nombre vao = 0;
    glGenVertexArrays(1, &vao);
    glBindVertexArray(vao);
    // region: atributos
    bufer(DATOS, std::vector(triangulo.begin(), triangulo.end()));
    const auto a_bytes = [](std::size_t n) {
        return reinterpret_cast<const void*>(n);
    };
    constexpr int paso = sizeof(Vertice);
    glVertexAttribPointer(0, 3, FLOTANTE, 0, paso,
                          a_bytes(offsetof(Vertice, x)));
    glVertexAttribPointer(1, 4, BYTE, 1, paso,
                          a_bytes(offsetof(Vertice, r)));
    // endregion
    glEnableVertexAttribArray(0);
    glEnableVertexAttribArray(1);
    glClearColor(0, 0, 0, 0);
    glClear(BORRAR_COLOR | BORRAR_FONDO);
    glDrawArrays(TRIANGULOS, 0, 3);
    Imagen imagen(LADO * LADO);
    glReadPixels(0, 0, LADO, LADO, RGBA, BYTE, imagen.data());
    if (glGetError() != 0) throw std::runtime_error("OpenGL se ha quejado");
    return imagen;
}

Imagen a_mano() {
    std::array<Esquina, 3> e{};
    for (std::size_t i = 0; i < 3; ++i) {
        const Vertice& v = triangulo[i];
        const Punto q = por(proyeccion(), por(vista(), por(modelo(), {v.x, v.y, v.z, 1})));
        const float columna = (q.x / q.w + 1) / 2 * LADO, fila = (q.y / q.w + 1) / 2 * LADO;
        e[i] = {std::llround(columna * 256), std::llround(fila * 256), 0, q.w};
    }
    Imagen imagen(LADO * LADO);
    rellenar(e, LADO, LADO, [&](const Trozo& t) {
        std::array<double, 4> suma{};
        double pesos = 0;
        for (std::size_t i = 0; i < 3; ++i) {
            const double peso = t.peso[i] / e[i].w;
            const Vertice& v = triangulo[i];
            pesos += peso;
            for (auto [k, canal] : {std::pair{0, v.r}, std::pair{1, v.v}, std::pair{2, v.a}, std::pair{3, v.alfa}})
                suma[std::size_t(k)] += peso * canal;
        }
        auto& pixel = imagen[std::size_t(t.fila * LADO + t.columna)];
        for (std::size_t k = 0; k < 4; ++k) pixel[k] = std::uint8_t(std::lround(suma[k] / pesos));
    });
    return imagen;
}

int main() {
    const Imagen suya = con_opengl(), nuestra = a_mano();
    int pintados = 0, distintos = 0, lejos = 0;
    for (std::size_t i = 0; i < suya.size(); ++i) {
        pintados += suya[i][3] != 0;
        distintos += (suya[i][3] != 0) != (nuestra[i][3] != 0);
        for (std::size_t k = 0; k < 4; ++k) lejos = std::max(lejos, std::abs(suya[i][k] - nuestra[i][k]));
    }
    std::println("OpenGL pinta {} píxeles, y {} no coinciden", pintados, distintos);
    std::println("la mayor diferencia de color es de {} entre 255", lejos);
    entero cifras = 0;
    glGetIntegerv(0x0D50, &cifras);  // GL_SUBPIXEL_BITS
    std::println("cada vértice se redondea a 1/{} de píxel", 1 << cifras);
}
