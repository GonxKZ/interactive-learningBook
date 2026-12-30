// OpenGL sin ventana ni tarjeta: se dibuja en memoria con llvmpipe, la GPU por software de Mesa.
#pragma once
#include <dlfcn.h>

#include <array>
#include <cstdint>
#include <fstream>
#include <initializer_list>
#include <iterator>
#include <stdexcept>
#include <string>
#include <utility>

namespace gl {

using entero = int;
using nombre = unsigned int;

// Los valores salen del registro de OpenGL (gl.xml).
constexpr unsigned TRIANGULOS = 0x0004, CIERTO = 1;
constexpr unsigned VERTICES = 0x8B31, FRAGMENTOS = 0x8B30, CALCULO = 0x91B9, ENLAZADO = 0x8B82;
constexpr unsigned ALMACEN = 0x90D2, ORDEN_DE_DIBUJO = 0x8F3F, ORDEN_DE_CALCULO = 0x90EE, DINAMICO = 0x88E8;
constexpr unsigned LIENZO = 0x8D40, COLOR0 = 0x8CE0, FONDO = 0x8D00, PLANA = 0x0DE1, UNIDAD0 = 0x84C0;
constexpr unsigned DOS_ENTEROS = 0x823C, UN_REAL = 0x822E, PROFUNDIDAD = 0x8CAC;
constexpr unsigned AL_REDUCIR = 0x2801, AL_AMPLIAR = 0x2800, CERCANO = 0x2600, CERCANO_CON_NIVELES = 0x2700;
constexpr unsigned EN_X = 0x2802, EN_Y = 0x2803, PEGADO = 0x812F;
constexpr unsigned LEE = 0x88B8, ESCRIBE = 0x88B9, COLOR = 0x1800, FONDO_SOLO = 0x1801;
constexpr unsigned PAR_DE_ENTEROS = 0x8228, NATURAL = 0x1405, PRUEBA_DE_FONDO = 0x0B71, TODO = 0xFFFFFFFF;

inline long dadas = 0;  // órdenes que ha dado la CPU
inline void* (*busca)(const char*) = nullptr;

// Una función de OpenGL que se busca por su nombre la primera vez.
template <typename Firma>
struct Llamada;
template <typename R, typename... A>
struct Llamada<R(A...)> {
    const char* nombre;
    R (*donde)(A...) = nullptr;
    R operator()(A... a) {
        if (donde == nullptr) donde = reinterpret_cast<R (*)(A...)>(busca(nombre));
        if (donde == nullptr) throw std::runtime_error(std::string("no hay ") + nombre);
        ++dadas;
        return donde(a...);
    }
};

inline Llamada<void(entero, nombre*)> glGenBuffers{"glGenBuffers"};
inline Llamada<void(nombre, nombre)> glBindBuffer{"glBindBuffer"};
inline Llamada<entero(nombre, const char*)> glGetUniformLocation{"glGetUniformLocation"};
inline Llamada<void(nombre, nombre, nombre)> glBindBufferBase{"glBindBufferBase"};
inline Llamada<void(nombre, long, const void*, nombre)> glBufferData{"glBufferData"};
inline Llamada<void(nombre, long, long, const void*)> glBufferSubData{"glBufferSubData"};
inline Llamada<void(nombre, long, long, void*)> glGetBufferSubData{"glGetBufferSubData"};
inline Llamada<void(entero, nombre*)> glGenVertexArrays{"glGenVertexArrays"};
inline Llamada<void(nombre)> glBindVertexArray{"glBindVertexArray"};
inline Llamada<nombre(nombre)> glCreateShader{"glCreateShader"};
inline Llamada<void(nombre, entero, const char**, const entero*)> glShaderSource{"glShaderSource"};
inline Llamada<void(nombre)> glCompileShader{"glCompileShader"};
inline Llamada<nombre()> glCreateProgram{"glCreateProgram"};
inline Llamada<void(nombre, nombre)> glAttachShader{"glAttachShader"};
inline Llamada<void(nombre)> glLinkProgram{"glLinkProgram"};
inline Llamada<void(nombre, nombre, entero*)> glGetProgramiv{"glGetProgramiv"};
inline Llamada<void(nombre, entero, entero*, char*)> glGetProgramInfoLog{"glGetProgramInfoLog"};
inline Llamada<void(nombre)> glUseProgram{"glUseProgram"};
inline Llamada<void(entero, entero)> glUniform1i{"glUniform1i"};
inline Llamada<void(entero, entero, unsigned char, const float*)> glUniformMatrix4fv{"glUniformMatrix4fv"};
inline Llamada<void(entero, nombre*)> glGenTextures{"glGenTextures"};
inline Llamada<void(nombre)> glActiveTexture{"glActiveTexture"};
inline Llamada<void(nombre, nombre)> glBindTexture{"glBindTexture"};
inline Llamada<void(nombre, entero, nombre, entero, entero)> glTexStorage2D{"glTexStorage2D"};
inline Llamada<void(nombre, nombre, entero)> glTexParameteri{"glTexParameteri"};
inline Llamada<void(nombre, nombre, entero, unsigned char, entero, nombre, nombre)> glBindImageTexture{"glBindImageTexture"};
inline Llamada<void(entero, nombre*)> glGenFramebuffers{"glGenFramebuffers"};
inline Llamada<void(nombre, nombre)> glBindFramebuffer{"glBindFramebuffer"};
inline Llamada<void(nombre, nombre, nombre, nombre, entero)> glFramebufferTexture2D{"glFramebufferTexture2D"};
inline Llamada<void(entero, entero, entero, entero)> glViewport{"glViewport"};
inline Llamada<void(nombre)> glEnable{"glEnable"};
inline Llamada<void(nombre, entero, const float*)> glClearBufferfv{"glClearBufferfv"};
inline Llamada<void(nombre, entero, const nombre*)> glClearBufferuiv{"glClearBufferuiv"};
inline Llamada<void(nombre, nombre, nombre)> glDispatchCompute{"glDispatchCompute"};
inline Llamada<void(long)> glDispatchComputeIndirect{"glDispatchComputeIndirect"};
inline Llamada<void(nombre)> glMemoryBarrier{"glMemoryBarrier"};
inline Llamada<void(nombre, const void*)> glDrawArraysIndirect{"glDrawArraysIndirect"};
inline Llamada<void(nombre, entero, entero, entero)> glDrawArraysInstanced{"glDrawArraysInstanced"};
inline Llamada<void(entero, entero, entero, entero, nombre, nombre, void*)> glReadPixels{"glReadPixels"};
inline Llamada<nombre()> glGetError{"glGetError"};

// Pide a EGL un contexto de OpenGL 4.6 que no necesita ventana.
inline void abre() {
    void* egl = dlopen("libEGL.so.1", RTLD_NOW | RTLD_GLOBAL);
    if (egl == nullptr) throw std::runtime_error("no hay EGL");
    const auto de = [egl]<typename F>(F*& f, const char* n) { f = reinterpret_cast<F*>(dlsym(egl, n)); };
    void* (*pantalla)(void*) = nullptr;
    unsigned (*empieza)(void*, int*, int*) = nullptr;
    unsigned (*api)(unsigned) = nullptr;
    unsigned (*elige)(void*, const int*, void**, int, int*) = nullptr;
    void* (*contexto)(void*, void*, void*, const int*) = nullptr;
    unsigned (*usa)(void*, void*, void*, void*) = nullptr;
    de(pantalla, "eglGetDisplay"), de(empieza, "eglInitialize"), de(api, "eglBindAPI");
    de(elige, "eglChooseConfig"), de(contexto, "eglCreateContext"), de(usa, "eglMakeCurrent");
    de(busca, "eglGetProcAddress");
    void* d = pantalla(nullptr);
    void* config = nullptr;
    int cuantas = 0;
    // Superficie de tipo búfer (0x3033, 0x0001) y OpenGL de escritorio (0x3040, 0x0008).
    const int pide[] = {0x3033, 0x0001, 0x3040, 0x0008, 0x3038};
    const int version[] = {0x3098, 4, 0x30FB, 6, 0x30FD, 1, 0x3038};
    if (!empieza(d, nullptr, nullptr) || !api(0x30A2)) throw std::runtime_error("EGL no arranca");
    elige(d, pide, &config, 1, &cuantas);
    void* c = contexto(d, config, nullptr, version);
    if (c == nullptr || !usa(d, nullptr, nullptr, c)) throw std::runtime_error("sin contexto");
}

inline std::string lee(const char* archivo) {
    std::ifstream f{archivo};
    if (!f) throw std::runtime_error(std::string("no hay ") + archivo);
    return {std::istreambuf_iterator<char>{f}, {}};
}

inline nombre programa(std::initializer_list<std::pair<nombre, const char*>> partes) {
    const nombre p = glCreateProgram();
    for (const auto& [tipo, archivo] : partes) {
        const nombre s = glCreateShader(tipo);
        const std::string texto = lee(archivo);
        const char* principio = texto.c_str();
        glShaderSource(s, 1, &principio, nullptr);
        glCompileShader(s);
        glAttachShader(p, s);
    }
    glLinkProgram(p);
    entero bien = 0;
    glGetProgramiv(p, ENLAZADO, &bien);
    if (bien == 0) {
        std::array<char, 2048> queja{};
        glGetProgramInfoLog(p, 2048, nullptr, queja.data());
        throw std::runtime_error(queja.data());
    }
    return p;
}

// Un búfer que los sombreadores ven en ese número de sitio.
inline nombre almacen(nombre sitio, long bytes, const void* datos = nullptr) {
    nombre b = 0;
    glGenBuffers(1, &b);
    glBindBuffer(ALMACEN, b);
    glBufferData(ALMACEN, bytes, datos, DINAMICO);
    glBindBufferBase(ALMACEN, sitio, b);
    return b;
}

inline nombre textura(nombre formato, entero ancho, entero alto, entero niveles) {
    nombre t = 0;
    glGenTextures(1, &t);
    glBindTexture(PLANA, t);
    glTexStorage2D(PLANA, niveles, formato, ancho, alto);
    glTexParameteri(PLANA, AL_REDUCIR, niveles > 1 ? CERCANO_CON_NIVELES : CERCANO);
    glTexParameteri(PLANA, AL_AMPLIAR, CERCANO);
    glTexParameteri(PLANA, EN_X, PEGADO);
    glTexParameteri(PLANA, EN_Y, PEGADO);
    return t;
}

}  // namespace gl
