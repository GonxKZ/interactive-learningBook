#include <cmath>
#include <string_view>

#include <valgrind/callgrind.h>

#include "gl.hpp"
using namespace gl;

struct Vertice {
    float x, y, z;
};

// region: copia
struct Copia {
    float x, z, giro, alto;  // 16 bytes, lo propio de cada árbol
};
// endregion

struct Malla {
    std::vector<Vertice> vertices;
    std::vector<unsigned> indices;
};

// Un árbol de juguete, que se estrecha hacia arriba.
Malla arbol(int lados, int pisos) {
    Malla m;
    for (int p = 0; p <= pisos; ++p)
        for (int l = 0; l < lados; ++l) {
            const double a = 6.283185307 * l / lados, r = 1 - p / (pisos + 0.2);
            m.vertices.push_back({static_cast<float>(r * std::cos(a)), 3.0F * p / pisos,
                                  static_cast<float>(r * std::sin(a))});
        }
    for (unsigned p = 0; p < unsigned(pisos); ++p)
        for (unsigned l = 0, n = unsigned(lados); l < n; ++l) {
            const unsigned a = p * n + l, b = p * n + (l + 1) % n;
            for (unsigned i : {a, b, a + n, b, b + n, a + n}) m.indices.push_back(i);
        }
    return m;
}

// region: sombreador
constexpr const char* COLOCA = R"(
uniform mat4 camara;
out float altura;
void main() {
    float s = sin(copia.z), c = cos(copia.z);
    vec3 p = vec3(c * v.x + s * v.z, v.y * copia.w, c * v.z - s * v.x);
    altura = p.y;
    gl_Position = camara * vec4(p + vec3(copia.x, 0, copia.y), 1);
})";
// endregion
constexpr const char* COLOR = R"(#version 330 core
in float altura;
out vec4 color;
void main() { color = vec4(0.1, 0.3 + 0.2 * altura, 0.1, 1); })";

// region: sueltos
[[gnu::noinline]] int sueltos(entero copia, entero indices,
                              const std::vector<Copia>& bosque) {
    for (const Copia& c : bosque) {
        glUniform4fv(copia, 1, &c.x);
        glDrawElements(TRIANGULOS, indices, ENTERO, nullptr);
    }
    return static_cast<int>(bosque.size());
}
// endregion

// region: juntos
[[gnu::noinline]] int juntos(entero indices,
                             const std::vector<Copia>& bosque) {
    glDrawElementsInstanced(TRIANGULOS, indices, ENTERO, nullptr,
                            static_cast<entero>(bosque.size()));
    return 1;
}
// endregion

int main(int argc, char** argv) {
    const bool todos_a_la_vez = std::string_view{argv[1]} == "juntos";
    const int lado = std::atoi(argv[2]);
    const Malla malla = arbol(std::atoi(argv[3]), std::atoi(argv[4]));
    std::vector<Copia> bosque;
    for (int i = 0; i < lado * lado; ++i)
        bosque.push_back({(i % lado - lado / 2) * 3.0F, (i / lado) * -3.0F - 5, i * 0.7F, 1 + (i % 7) * 0.1F});

    abre();
    lienzo(640, 360);
    const std::string de_donde = todos_a_la_vez ? "layout(location = 1) in vec4 copia;" : "uniform vec4 copia;";
    const nombre p = programa(("#version 330 core\nlayout(location = 0) in vec3 v;\n" + de_donde + COLOCA).c_str(), COLOR);
    glUseProgram(p);
    const float f = 1.5F, n = 0.1F, l = 1000;
    const float camara[16] = {f * 9 / 16, 0, 0, 0, 0, f, 0, 0, 0, 0, (l + n) / (n - l), -1, 0, -4 * f, 2 * l * n / (n - l), 0};
    glUniformMatrix4fv(glGetUniformLocation(p, "camara"), 1, 0, camara);

    nombre vao = 0;
    glGenVertexArrays(1, &vao);
    glBindVertexArray(vao);
    bufer(DATOS, malla.vertices);
    glEnableVertexAttribArray(0);
    glVertexAttribPointer(0, 3, FLOTANTE, FALSO, sizeof(Vertice), nullptr);
    bufer(INDICES, malla.indices);
    if (todos_a_la_vez) {
        // region: por-copia
        bufer(DATOS, bosque);
        glEnableVertexAttribArray(1);
        glVertexAttribPointer(1, 4, FLOTANTE, FALSO, sizeof(Copia),
                              nullptr);
        glVertexAttribDivisor(1, 1);  // uno por árbol, y no por vértice
        // endregion
    }
    glClearColor(0.5F, 0.7F, 0.9F, 1);
    const entero copia = glGetUniformLocation(p, "copia");
    const entero indices = static_cast<entero>(malla.indices.size());
    const auto dibuja = [&](const std::vector<Copia>& cuales) {
        glClear(BORRAR_COLOR | BORRAR_FONDO);
        return todos_a_la_vez ? juntos(indices, cuales) : sueltos(copia, indices, cuales);
    };
    if (argc > 5) {  // precio.sh cuenta lo que se ejecuta en la última vez
        glEnable(0x8C89);  // GL_RASTERIZER_DISCARD, que no rellene píxeles
        for (int i = 0; i < 4; ++i) {
            glFinish();
            if (i == 3) CALLGRIND_TOGGLE_COLLECT;
            dibuja(bosque);
            if (i == 3) CALLGRIND_TOGGLE_COLLECT;
        }
        return 0;
    }
    const int llamadas = dibuja(bosque);
    std::println("{:>6} llamadas, {} triángulos, imagen {:016x}", llamadas,
                 bosque.size() * malla.indices.size() / 3, huella(640, 360));
    if (glGetError() != 0) return 1;
}
