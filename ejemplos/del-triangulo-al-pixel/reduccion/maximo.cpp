// El mayor de un millón de números, buscado con triángulos.
#include <algorithm>
#include <print>
#include <random>
#include <vector>

#include "gl.hpp"
using namespace gl;

constexpr unsigned TEXTURA = 0x0DE1, R32F = 0x822E, ROJO = 0x1903, CERCANO = 0x2600;
constexpr unsigned AL_REDUCIR = 0x2801, AL_AMPLIAR = 0x2800, EJECUCIONES = 0x82F4;

inline Orden<void(entero, nombre*)> glGenTextures{"glGenTextures"};
inline Orden<void(nombre, nombre)> glBindTexture{"glBindTexture"};
inline Orden<void(nombre, entero, entero, entero, entero, entero, nombre, nombre, const void*)> glTexImage2D{
    "glTexImage2D"};
inline Orden<void(nombre, nombre, entero)> glTexParameteri{"glTexParameteri"};
inline Orden<void(nombre, nombre, nombre, nombre, entero)> glFramebufferTexture2D{"glFramebufferTexture2D"};

constexpr const char* TAPA = R"(#version 330 core
layout(location = 0) in vec2 esquina;
void main() { gl_Position = vec4(esquina, 0, 1); })";

// region: el-mayor
constexpr const char* EL_MAYOR = R"(#version 330 core
uniform sampler2D datos;
out float mayor;
void main() {
    ivec2 p = 2 * ivec2(gl_FragCoord.xy);
    float a = texelFetch(datos, p, 0).r;
    float b = texelFetch(datos, p + ivec2(1, 0), 0).r;
    float c = texelFetch(datos, p + ivec2(0, 1), 0).r;
    float d = texelFetch(datos, p + ivec2(1, 1), 0).r;
    mayor = max(max(a, b), max(c, d));
})";
// endregion

// region: textura
nombre textura(int lado, const float* datos) {
    nombre t = 0;
    glGenTextures(1, &t);
    glBindTexture(TEXTURA, t);
    glTexImage2D(TEXTURA, 0, R32F, lado, lado, 0, ROJO, FLOTANTE, datos);
    glTexParameteri(TEXTURA, AL_REDUCIR, CERCANO);
    glTexParameteri(TEXTURA, AL_AMPLIAR, CERCANO);
    return t;
}
// endregion

int main() {
    constexpr int LADO = 1024;
    std::mt19937 azar(2004);
    std::vector<float> datos(LADO * LADO);
    for (float& d : datos) d = static_cast<float>(azar() % 10'000'000) / 1000;

    abre();
    glUseProgram(programa(TAPA, EL_MAYOR));
    nombre vao = 0, marco = 0, consulta = 0;
    glGenVertexArrays(1, &vao);
    glBindVertexArray(vao);
    bufer(DATOS, std::vector<float>{-1, -1, 3, -1, -1, 3});
    glEnableVertexAttribArray(0);
    glVertexAttribPointer(0, 2, FLOTANTE, FALSO, 8, nullptr);
    glGenQueries(1, &consulta);
    glGenFramebuffers(1, &marco);
    glBindFramebuffer(LIENZO, marco);

    int pasadas = 0;
    glBeginQuery(EJECUCIONES, consulta);
    // region: pasadas
    nombre de = textura(LADO, datos.data());
    for (int lado = LADO / 2; lado >= 1; lado /= 2) {
        const nombre a = textura(lado, nullptr);
        glFramebufferTexture2D(LIENZO, COLOR0, TEXTURA, a, 0);
        glViewport(0, 0, lado, lado);
        glBindTexture(TEXTURA, de);
        glDrawArrays(TRIANGULOS, 0, 3);  // un fragmento por casilla
        de = a;  // lo que se acaba de dibujar se lee en la siguiente
        ++pasadas;
    }
    float mayor = 0;
    glReadPixels(0, 0, 1, 1, ROJO, FLOTANTE, &mayor);
    // endregion
    glEndQuery(EJECUCIONES);
    nombre veces = 0;
    glGetQueryObjectuiv(consulta, RESULTADO, &veces);
    std::println("{} números, {} pasadas, {} fragmentos", datos.size(), pasadas, veces);
    std::println("el mayor es {:.3f}, y la CPU dice {:.3f}", mayor, std::ranges::max(datos));
    if (glGetError() != 0) return 1;
}
