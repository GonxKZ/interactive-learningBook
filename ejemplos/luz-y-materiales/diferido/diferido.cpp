// La misma escena con 64 luces, de una pasada y de dos.
#include <algorithm>
#include <array>
#include <cmath>
#include <print>
#include <random>
#include <string>
#include <vector>

#include "gl.hpp"
using namespace gl;

constexpr int LADO = 256, LUCES = 64, CAJAS = 90;
constexpr unsigned TEXTURA = 0x0DE1, CERCANO = 0x2600, AL_REDUCIR = 0x2801, AL_AMPLIAR = 0x2800;
constexpr unsigned RGBA16F = 0x881A, MEDIO = 0x140B, EJECUCIONES = 0x82F4, UNIDAD0 = 0x84C0;

inline Orden<void(entero, nombre*)> glGenTextures{"glGenTextures"};
inline Orden<void(nombre, nombre)> glBindTexture{"glBindTexture"};
inline Orden<void(nombre, entero, entero, entero, entero, entero, nombre, nombre, const void*)> glTexImage2D{
    "glTexImage2D"};
inline Orden<void(nombre, nombre, entero)> glTexParameteri{"glTexParameteri"};
inline Orden<void(nombre, nombre, nombre, nombre, entero)> glFramebufferTexture2D{"glFramebufferTexture2D"};
inline Orden<void(entero, const nombre*)> glDrawBuffers{"glDrawBuffers"};
inline Orden<void(nombre)> glActiveTexture{"glActiveTexture"};
inline Orden<void(entero, entero)> glUniform1i{"glUniform1i"};
inline Orden<void(nombre)> glDisable{"glDisable"};

constexpr const char* COLOCA = R"(#version 330 core
layout(location = 0) in vec3 sitio;
layout(location = 1) in vec3 normal;
layout(location = 2) in vec3 color;
out vec3 p, n, tinte;
void main() {
    p = sitio, n = normal, tinte = color;
    gl_Position = vec4(1.7 * sitio.xy, (-21.0 * sitio.z - 40.0) / 19.0, -sitio.z);
})";
constexpr const char* TAPA = R"(#version 330 core
layout(location = 0) in vec3 sitio;
void main() { gl_Position = vec4(sitio.xy, 0, 1); })";

// Lo que comparten las dos maneras: una luz, igual que en luz.hpp, y el bucle.
const std::string LUZ = R"(#version 330 core
uniform vec4 luces[64];
// region: luz
vec3 una(vec3 p, vec3 n, vec3 color, float rugosidad, vec4 luz) {
    vec3 hasta = luz.xyz - p, v = normalize(-p);
    vec3 l = normalize(hasta), h = normalize(l + v);
    float nl = max(dot(n, l), 0.0), nv = max(dot(n, v), 0.001);
    float nh = max(dot(n, h), 0.0), vh = max(dot(v, h), 0.0);
    float a = rugosidad * rugosidad, d = nh * nh * (a * a - 1.0) + 1.0;
    float D = a * a / (3.14159 * d * d);
    float G = 1.0 / ((nl + sqrt(a * a + (1.0 - a * a) * nl * nl)) *
                     (nv + sqrt(a * a + (1.0 - a * a) * nv * nv)));
    float F = 0.04 + 0.96 * pow(1.0 - vh, 5.0);
    vec3 sale = (1.0 - F) * color / 3.14159 + D * G * F;
    return sale * luz.w / dot(hasta, hasta) * nl;
}
// endregion
vec3 todas(vec3 p, vec3 n, vec3 color, float rugosidad) {
    vec3 suma = vec3(0);
    for (int i = 0; i < 64; ++i) suma += una(p, n, color, rugosidad, luces[i]);
    return sqrt(suma / (1.0 + suma));
}
)";
const std::string DE_UNA = LUZ + R"(
in vec3 p, n, tinte;
out vec4 pixel;
void main() { pixel = vec4(todas(p, normalize(n), tinte, 0.4), 1); })";

// region: guardar
constexpr const char* GUARDA = R"(#version 330 core
in vec3 p, n, tinte;
layout(location = 0) out vec4 sitio;
layout(location = 1) out vec4 normal;
layout(location = 2) out vec4 color;
void main() {
    sitio = vec4(p, 1);
    normal = vec4(normalize(n), 0);
    color = vec4(tinte, 0.4);  // en el alfa va la rugosidad
})";
// endregion

const std::string ALUMBRA = LUZ + R"(
uniform sampler2D sitio, normal, color;
out vec4 pixel;
// region: alumbrar
void main() {
    ivec2 aqui = ivec2(gl_FragCoord.xy);
    vec4 p = texelFetch(sitio, aqui, 0);
    vec3 n = texelFetch(normal, aqui, 0).xyz;
    vec4 c = texelFetch(color, aqui, 0);
    pixel = p.w == 0.0 ? vec4(0) : vec4(todas(p.xyz, n, c.rgb, c.a), 1);
}
// endregion
)";

struct Vertice {
    float x, y, z, nx, ny, nz, r, v, a;
};

void caja(std::vector<Vertice>& malla, std::array<float, 3> centro, std::array<float, 3> medio,
          std::array<float, 3> color) {
    for (std::size_t eje = 0; eje < 3; ++eje)
        for (float signo : {-1.F, 1.F})
            for (auto [s, t] : {std::pair{-1.F, -1.F}, {1.F, -1.F}, {1.F, 1.F}, {-1.F, -1.F}, {1.F, 1.F}, {-1.F, 1.F}}) {
                std::array<float, 3> d{}, n{};
                d[eje] = n[eje] = signo, d[(eje + 1) % 3] = s, d[(eje + 2) % 3] = t;
                malla.push_back({centro[0] + d[0] * medio[0], centro[1] + d[1] * medio[1], centro[2] + d[2] * medio[2],
                                 n[0], n[1], n[2], color[0], color[1], color[2]});
            }
}

nombre textura(entero formato, nombre tipo) {
    nombre t = 0;
    glGenTextures(1, &t);
    glBindTexture(TEXTURA, t);
    glTexImage2D(TEXTURA, 0, formato, LADO, LADO, 0, RGBA, tipo, nullptr);
    glTexParameteri(TEXTURA, AL_REDUCIR, CERCANO);
    glTexParameteri(TEXTURA, AL_AMPLIAR, CERCANO);
    return t;
}

template <typename Dibuja>
unsigned contar(Dibuja dibuja) {
    nombre consulta = 0, veces = 0;
    glGenQueries(1, &consulta);
    glBeginQuery(EJECUCIONES, consulta);
    dibuja();
    glEndQuery(EJECUCIONES);
    glGetQueryObjectuiv(consulta, RESULTADO, &veces);
    return veces;
}

std::vector<std::uint8_t> leer() {
    std::vector<std::uint8_t> puntos(LADO * LADO * 4);
    glReadPixels(0, 0, LADO, LADO, RGBA, BYTE, puntos.data());
    return puntos;
}

int main() {
    std::mt19937 azar(1986);
    const auto al_azar = [&azar](double a, double b) { return float(a + (b - a) * (azar() / 4294967296.0)); };
    std::vector<Vertice> malla;
    caja(malla, {0, 0, -18}, {12, 12, 1}, {0.6F, 0.6F, 0.6F});  // la pared del fondo
    for (int i = 0; i < CAJAS; ++i) {
        const float z = al_azar(-15, -6), m = al_azar(0.3, 1.2);
        const float x = al_azar(-0.5, 0.5) * -z, y = al_azar(-0.5, 0.5) * -z;
        const float r = al_azar(0.1, 0.9), v = al_azar(0.1, 0.9), a = al_azar(0.1, 0.9);
        caja(malla, {x, y, z}, {m, m, m}, {r, v, a});
    }
    std::vector<float> luces;
    for (int i = 0; i < LUCES; ++i)
        for (auto [de, a] : {std::pair{-6.0, 6.0}, {-6.0, 6.0}, {-16.0, -3.0}, {1.2, 1.2}}) luces.push_back(al_azar(de, a));

    abre();
    nombre vao = 0, tapa = 0;
    glGenVertexArrays(1, &tapa);
    glBindVertexArray(tapa);
    bufer(DATOS, std::vector<float>{-1, -1, 0, 3, -1, 0, -1, 3, 0});
    glEnableVertexAttribArray(0);
    glVertexAttribPointer(0, 3, FLOTANTE, FALSO, 12, nullptr);
    glGenVertexArrays(1, &vao);
    glBindVertexArray(vao);
    bufer(DATOS, malla);
    for (nombre i = 0; i < 3; ++i) {
        glEnableVertexAttribArray(i);
        glVertexAttribPointer(i, 3, FLOTANTE, FALSO, sizeof(Vertice), reinterpret_cast<const void*>(std::size_t{i} * 12));
    }
    const auto usa = [&luces](const char* vertices, const char* fragmentos) {
        const nombre p = programa(vertices, fragmentos);
        glUseProgram(p);
        glUniform4fv(glGetUniformLocation(p, "luces"), LUCES, luces.data());
        return p;
    };

    // De una pasada: cada fragmento que pasa la prueba calcula sus 64 luces.
    lienzo(LADO, LADO);
    glClear(BORRAR_COLOR | BORRAR_FONDO);
    usa(COLOCA, DE_UNA.c_str());
    const unsigned directo = contar([&] { glDrawArrays(TRIANGULOS, 0, entero(malla.size())); });
    const auto imagen = leer();

    // De dos: primero se guarda, y después se alumbra.
    nombre marco = 0, fondo = 0;
    glGenFramebuffers(1, &marco);
    glBindFramebuffer(LIENZO, marco);
    glGenRenderbuffers(1, &fondo);
    glBindRenderbuffer(ALMACEN, fondo);
    glRenderbufferStorage(ALMACEN, PROFUNDIDAD24, LADO, LADO);
    glFramebufferRenderbuffer(LIENZO, FONDO, ALMACEN, fondo);
    const std::array<nombre, 3> guardado{textura(RGBA16F, MEDIO), textura(RGBA16F, MEDIO), textura(RGBA8, BYTE)};
    for (nombre i = 0; i < 3; ++i) glFramebufferTexture2D(LIENZO, COLOR0 + i, TEXTURA, guardado[i], 0);
    const std::array<nombre, 3> salidas{COLOR0, COLOR0 + 1, COLOR0 + 2};
    glDrawBuffers(3, salidas.data());
    glClear(BORRAR_COLOR | BORRAR_FONDO);
    usa(COLOCA, GUARDA);
    const unsigned guarda = contar([&] { glDrawArrays(TRIANGULOS, 0, entero(malla.size())); });

    lienzo(LADO, LADO);
    glDisable(PRUEBA_DE_FONDO);
    const nombre p = usa(TAPA, ALUMBRA.c_str());
    nombre n = 0;
    for (const char* cual : {"sitio", "normal", "color"}) {
        glActiveTexture(UNIDAD0 + n);
        glBindTexture(TEXTURA, guardado[n]);
        glUniform1i(glGetUniformLocation(p, cual), entero(n));
        ++n;
    }
    glBindVertexArray(tapa);
    const unsigned alumbra = contar([] { glDrawArrays(TRIANGULOS, 0, 3); });
    const auto otra = leer();

    int lejos = 0;
    for (std::size_t i = 0; i < imagen.size(); ++i) lejos = std::max(lejos, std::abs(imagen[i] - otra[i]));
    std::println("{} píxeles, {} luces y {} cajas sin ordenar\n", LADO * LADO, LUCES, CAJAS);
    std::println("{:<26}{:>12}{:>16}", "", "fragmentos", "luces sumadas");
    std::println("{:<26}{:>12}{:>16}", "de una pasada", directo, directo * LUCES);
    std::println("{:<26}{:>12}{:>16}", "de dos, al guardar", guarda, 0);
    std::println("{:<26}{:>12}{:>16}", "de dos, al alumbrar", alumbra, alumbra * LUCES);
    std::println("\nentre las dos imágenes, {} de 255 como mucho", lejos);
    if (glGetError() != 0) return 1;
}
