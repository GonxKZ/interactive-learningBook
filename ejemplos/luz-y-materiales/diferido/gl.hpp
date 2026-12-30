// OpenGL sin ventana ni tarjeta: se dibuja en memoria con llvmpipe, la GPU por software de Mesa.
#pragma once
#include <dlfcn.h>

#include <array>
#include <cstdint>
#include <print>
#include <stdexcept>
#include <string>
#include <vector>

namespace gl {

using entero = int;
using nombre = unsigned int;

// Los valores salen del registro de OpenGL (gl.xml).
constexpr unsigned TRIANGULOS = 0x0004, FLOTANTE = 0x1406, ENTERO = 0x1405, FALSO = 0;
constexpr unsigned DATOS = 0x8892, INDICES = 0x8893, FIJO = 0x88E4;
constexpr unsigned VERTICES = 0x8B31, FRAGMENTOS = 0x8B30, COMPILADO = 0x8B81, ENLAZADO = 0x8B82;
constexpr unsigned LIENZO = 0x8D40, ALMACEN = 0x8D41, COLOR0 = 0x8CE0, FONDO = 0x8D00;
constexpr unsigned RGBA8 = 0x8058, RGBA = 0x1908, BYTE = 0x1401, PROFUNDIDAD24 = 0x81A6;
constexpr unsigned PRUEBA_DE_FONDO = 0x0B71, BORRAR_COLOR = 0x4000, BORRAR_FONDO = 0x0100;
constexpr unsigned MUESTRAS = 0x8914, RESULTADO = 0x8866, MENOR_O_IGUAL = 0x0203;

inline void* (*busca)(const char*) = nullptr;

// Una función de OpenGL que se busca por su nombre la primera vez.
template <typename Firma>
struct Orden;
template <typename R, typename... A>
struct Orden<R(A...)> {
    const char* nombre;
    R (*donde)(A...) = nullptr;
    R operator()(A... a) {
        if (donde == nullptr) donde = reinterpret_cast<R (*)(A...)>(busca(nombre));
        if (donde == nullptr) throw std::runtime_error(std::string("no hay ") + nombre);
        return donde(a...);
    }
};

inline Orden<void(entero, nombre*)> glGenBuffers{"glGenBuffers"};
inline Orden<void(nombre, nombre)> glBindBuffer{"glBindBuffer"};
inline Orden<void(nombre, long, const void*, nombre)> glBufferData{"glBufferData"};
inline Orden<void(entero, nombre*)> glGenVertexArrays{"glGenVertexArrays"};
inline Orden<void(nombre)> glBindVertexArray{"glBindVertexArray"};
inline Orden<void(nombre)> glEnableVertexAttribArray{"glEnableVertexAttribArray"};
inline Orden<void(nombre, entero, nombre, unsigned char, entero, const void*)> glVertexAttribPointer{
    "glVertexAttribPointer"};
inline Orden<void(nombre, nombre)> glVertexAttribDivisor{"glVertexAttribDivisor"};
inline Orden<nombre(nombre)> glCreateShader{"glCreateShader"};
inline Orden<void(nombre, entero, const char**, const entero*)> glShaderSource{"glShaderSource"};
inline Orden<void(nombre)> glCompileShader{"glCompileShader"};
inline Orden<nombre()> glCreateProgram{"glCreateProgram"};
inline Orden<void(nombre, nombre)> glAttachShader{"glAttachShader"};
inline Orden<void(nombre)> glLinkProgram{"glLinkProgram"};
inline Orden<void(nombre, nombre, entero*)> glGetProgramiv{"glGetProgramiv"};
inline Orden<void(nombre, entero, entero*, char*)> glGetProgramInfoLog{"glGetProgramInfoLog"};
inline Orden<void(nombre)> glUseProgram{"glUseProgram"};
inline Orden<entero(nombre, const char*)> glGetUniformLocation{"glGetUniformLocation"};
inline Orden<void(entero, entero, const float*)> glUniform4fv{"glUniform4fv"};
inline Orden<void(entero, entero, unsigned char, const float*)> glUniformMatrix4fv{"glUniformMatrix4fv"};
inline Orden<void(entero, nombre*)> glGenFramebuffers{"glGenFramebuffers"};
inline Orden<void(nombre, nombre)> glBindFramebuffer{"glBindFramebuffer"};
inline Orden<void(entero, nombre*)> glGenRenderbuffers{"glGenRenderbuffers"};
inline Orden<void(nombre, nombre)> glBindRenderbuffer{"glBindRenderbuffer"};
inline Orden<void(nombre, nombre, entero, entero)> glRenderbufferStorage{"glRenderbufferStorage"};
inline Orden<void(nombre, nombre, nombre, nombre)> glFramebufferRenderbuffer{"glFramebufferRenderbuffer"};
inline Orden<void(entero, entero, entero, entero)> glViewport{"glViewport"};
inline Orden<void(nombre)> glEnable{"glEnable"};
inline Orden<void(float, float, float, float)> glClearColor{"glClearColor"};
inline Orden<void(nombre)> glClear{"glClear"};
inline Orden<void(nombre, entero, entero)> glDrawArrays{"glDrawArrays"};
inline Orden<void(nombre, entero, nombre, const void*)> glDrawElements{"glDrawElements"};
inline Orden<void(nombre, entero, nombre, const void*, entero)> glDrawElementsInstanced{
    "glDrawElementsInstanced"};
inline Orden<void(entero, entero, entero, entero, nombre, nombre, void*)> glReadPixels{"glReadPixels"};
inline Orden<void()> glFinish{"glFinish"};
inline Orden<void(entero, nombre*)> glGenQueries{"glGenQueries"};
inline Orden<void(nombre, nombre)> glBeginQuery{"glBeginQuery"};
inline Orden<void(nombre)> glEndQuery{"glEndQuery"};
inline Orden<void(nombre, nombre, nombre*)> glGetQueryObjectuiv{"glGetQueryObjectuiv"};
inline Orden<void(unsigned char, unsigned char, unsigned char, unsigned char)> glColorMask{"glColorMask"};
inline Orden<void(unsigned char)> glDepthMask{"glDepthMask"};
inline Orden<void(nombre)> glDepthFunc{"glDepthFunc"};
inline Orden<void(entero, entero, const float*)> glUniform3fv{"glUniform3fv"};
inline Orden<nombre()> glGetError{"glGetError"};
inline Orden<const unsigned char*(nombre)> glGetString{"glGetString"};

// Pide a EGL un contexto de OpenGL 3.3 que no necesita ventana.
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
    const int version[] = {0x3098, 3, 0x30FB, 3, 0x30FD, 1, 0x3038};
    if (!empieza(d, nullptr, nullptr) || !api(0x30A2)) throw std::runtime_error("EGL no arranca");
    elige(d, pide, &config, 1, &cuantas);
    void* c = contexto(d, config, nullptr, version);
    if (c == nullptr || !usa(d, nullptr, nullptr, c)) throw std::runtime_error("sin contexto");
}

inline nombre programa(const char* vertices, const char* fragmentos) {
    const nombre p = glCreateProgram();
    for (auto [tipo, texto] : {std::pair{VERTICES, vertices}, std::pair{FRAGMENTOS, fragmentos}}) {
        const nombre s = glCreateShader(tipo);
        glShaderSource(s, 1, &texto, nullptr);
        glCompileShader(s);
        glAttachShader(p, s);
    }
    glLinkProgram(p);
    entero bien = 0;
    glGetProgramiv(p, ENLAZADO, &bien);
    if (bien == 0) {
        std::array<char, 1024> queja{};
        glGetProgramInfoLog(p, 1024, nullptr, queja.data());
        throw std::runtime_error(queja.data());
    }
    return p;
}

// Un lienzo de ancho por alto, con su búfer de profundidad.
inline void lienzo(entero ancho, entero alto) {
    nombre marco = 0;
    std::array<nombre, 2> almacen{};
    glGenFramebuffers(1, &marco);
    glBindFramebuffer(LIENZO, marco);
    glGenRenderbuffers(2, almacen.data());
    for (auto [i, formato, sitio] : {std::tuple{0, RGBA8, COLOR0}, std::tuple{1, PROFUNDIDAD24, FONDO}}) {
        glBindRenderbuffer(ALMACEN, almacen[i]);
        glRenderbufferStorage(ALMACEN, formato, ancho, alto);
        glFramebufferRenderbuffer(LIENZO, sitio, ALMACEN, almacen[i]);
    }
    glViewport(0, 0, ancho, alto);
    glEnable(PRUEBA_DE_FONDO);
}

template <typename T>
nombre bufer(nombre clase, const std::vector<T>& datos) {
    nombre b = 0;
    glGenBuffers(1, &b);
    glBindBuffer(clase, b);
    glBufferData(clase, static_cast<long>(datos.size() * sizeof(T)), datos.data(), FIJO);
    return b;
}

inline std::uint64_t huella(entero ancho, entero alto) {
    std::vector<std::uint8_t> puntos(static_cast<std::size_t>(ancho) * alto * 4);
    glReadPixels(0, 0, ancho, alto, RGBA, BYTE, puntos.data());
    std::uint64_t h = 14695981039346656037U;
    for (std::uint8_t b : puntos) h = (h ^ b) * 1099511628211U;
    return h;
}

}  // namespace gl
