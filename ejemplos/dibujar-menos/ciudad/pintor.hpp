// Dibuja la ciudad con OpenGL, y pregunta qué cajas se verían.
#pragma once
#include <set>

#include "ciudad.hpp"
#include "gl.hpp"

// Una de las versiones de una malla, dentro del búfer que las tiene a todas.
struct Nivel {
    int primero, indices;
    float error;  // lo que se aparta de la buena, con la malla de un metro
    int triangulos() const { return indices / 3; }
};

class Pintor {
public:
    Pintor(int ancho, int alto) : ancho{ancho}, alto{alto} {
        gl::abre();
        gl::lienzo(ancho, alto);
        gl::glDepthFunc(gl::MENOR_O_IGUAL);
        programa = gl::programa(R"(#version 330 core
layout(location = 0) in vec3 v;
uniform mat4 camara;
uniform vec3 pie, talla;
void main() { gl_Position = camara * vec4(pie + v * talla, 1); })",
                                R"(#version 330 core
uniform vec3 tinta;
out vec4 color;
void main() { color = vec4(tinta, 1); })");
        gl::glUseProgram(programa);
        sitios = {gl::glGetUniformLocation(programa, "camara"), gl::glGetUniformLocation(programa, "tinta"),
                  gl::glGetUniformLocation(programa, "pie"), gl::glGetUniformLocation(programa, "talla")};
        gl::nombre vao = 0;
        gl::glGenVertexArrays(1, &vao);
        gl::glBindVertexArray(vao);
        caja = guarda(edificio(1, 1, 1, 1, 0), 0);
        niveles[0] = {guarda(edificio(8, 10, 5, 6, 0.014F), 0), guarda(edificio(1, 1, 1, 1, 0), 0.014F)};
        niveles[1] = {guarda(mueble(10, 5), 0), guarda(mueble(4, 3), 0.18F)};
        gl::bufer(gl::DATOS, todas.puntos);
        gl::glEnableVertexAttribArray(0);
        gl::glVertexAttribPointer(0, 3, gl::FLOTANTE, gl::FALSO, sizeof(Punto), nullptr);
        gl::bufer(gl::INDICES, todas.indices);
    }

    const Nivel& nivel(const Objeto& o, std::size_t n) const {
        return niveles[o.clase][n];
    }

    void empieza(const Camara& c) {
        gl::glClear(gl::BORRAR_COLOR | gl::BORRAR_FONDO);
        const std::array<float, 16> m = c.matriz();
        gl::glUniformMatrix4fv(sitios[0], 1, 0, m.data());
    }

    // Cada objeto va de un color, que dice cuál es.
    void dibuja(int numero, const Objeto& o, const Nivel& n) {
        const int k = numero + 1;
        const std::array<float, 3> tinta{static_cast<float>(k & 255) / 255, static_cast<float>(k >> 8 & 255) / 255,
                                         static_cast<float>(k >> 16) / 255};
        gl::glUniform3fv(sitios[1], 1, tinta.data());
        coloca(o.pie, o.talla, n);
    }

    // region: pregunta
    // ¿Cuántos píxeles se verían si se dibujara esta caja?
    gl::nombre pregunta(const Caja& c) {
        const gl::nombre q = abre();
        gl::glColorMask(0, 0, 0, 0);  // no se pinta nada,
        gl::glDepthMask(0);           // ni se apunta su profundidad
        const Punto talla{c.max.x - c.min.x, c.max.y - c.min.y,
                          c.max.z - c.min.z};
        coloca({c.min.x + talla.x / 2, c.min.y, c.min.z + talla.z / 2},
               talla, caja);
        gl::glColorMask(1, 1, 1, 1);
        gl::glDepthMask(1);
        gl::glEndQuery(gl::MUESTRAS);
        return q;
    }

    // Aquí se espera a que la GPU llegue hasta la pregunta.
    unsigned respuesta(gl::nombre q) {
        unsigned vistos = 0;
        gl::glGetQueryObjectuiv(q, gl::RESULTADO, &vistos);
        libres.push_back(q);
        return vistos;
    }
    // endregion

    // Pregunta con el propio objeto, que de paso queda dibujado.
    gl::nombre dibuja_y_pregunta(int numero, const Objeto& o, const Nivel& n) {
        const gl::nombre q = abre();
        dibuja(numero, o, n);
        gl::glEndQuery(gl::MUESTRAS);
        return q;
    }

    std::vector<std::uint32_t> imagen() const {
        std::vector<std::uint32_t> puntos(static_cast<std::size_t>(ancho * alto));
        gl::glReadPixels(0, 0, ancho, alto, gl::RGBA, gl::BYTE, puntos.data());
        for (std::uint32_t& p : puntos) p &= 0xffffff;
        return puntos;
    }

private:
    Nivel guarda(const Malla& m, float error) {
        const Nivel n{static_cast<int>(todas.indices.size()), static_cast<int>(m.indices.size()), error};
        const auto base = static_cast<unsigned>(todas.puntos.size());
        for (unsigned i : m.indices) todas.indices.push_back(base + i);
        todas.puntos.insert(todas.puntos.end(), m.puntos.begin(), m.puntos.end());
        return n;
    }
    gl::nombre abre() {
        if (libres.empty()) {
            libres.resize(64);
            gl::glGenQueries(64, libres.data());
        }
        const gl::nombre q = libres.back();
        libres.pop_back();
        gl::glBeginQuery(gl::MUESTRAS, q);
        return q;
    }
    void coloca(Punto pie, Punto talla, const Nivel& n) {
        gl::glUniform3fv(sitios[2], 1, &pie.x);
        gl::glUniform3fv(sitios[3], 1, &talla.x);
        gl::glDrawElements(gl::TRIANGULOS, n.indices, gl::ENTERO,
                           reinterpret_cast<const void*>(static_cast<std::size_t>(n.primero) * 4));
    }

    int ancho, alto;
    gl::nombre programa = 0;
    std::array<gl::entero, 4> sitios{};
    Malla todas;
    Nivel caja{};
    std::array<std::array<Nivel, 2>, 2> niveles{};
    std::vector<gl::nombre> libres;
};

inline std::size_t distintos(const std::vector<std::uint32_t>& imagen) {
    std::set<std::uint32_t> cuales(imagen.begin(), imagen.end());
    cuales.erase(0);
    return cuales.size();
}
