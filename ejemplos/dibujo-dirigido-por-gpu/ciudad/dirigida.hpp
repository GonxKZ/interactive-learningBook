// La ciudad, dibujada por una GPU que decide sola qué se ve.
#pragma once
#include <set>
#include <span>

#include "ciudad.hpp"
#include "gl.hpp"

constexpr unsigned POR_GRUPO = 128;  // triángulos

struct Vec4 {
    float x, y, z, w;
};
struct Orden {  // lo que lee la tarjeta en lugar de los argumentos
    unsigned vertices, copias, primero, primera_copia;
};
struct Visto {
    unsigned objeto, triangulo;
    auto operator<=>(const Visto&) const = default;
};

// Las dos mallas, partidas en grupos de hasta 128 triángulos seguidos.
struct Mallas {
    std::vector<float> puntos;
    std::vector<unsigned> indices;  // 384 por grupo, haya los que haya
    std::vector<Vec4> cajas;        // dos por grupo
    std::vector<unsigned> tramos;   // por malla, el primero y cuántos

    void mete(const Malla& m, std::initializer_list<int> caras) {
        const auto base = static_cast<unsigned>(puntos.size() / 3);
        for (const Punto& p : m.puntos) puntos.insert(puntos.end(), {p.x, p.y, p.z});
        tramos.push_back(cuantos());
        std::size_t i = 0;
        for (const int cara : caras)  // un grupo no pasa de una cara a otra
            for (int quedan = cara; quedan > 0; quedan -= POR_GRUPO) {
                const std::size_t n = 3 * std::min<std::size_t>(static_cast<std::size_t>(quedan), POR_GRUPO);
                grupo(m, base, std::span{m.indices}.subspan(i, n));
                i += n;
            }
        tramos.push_back(cuantos() - tramos.back());
    }
    unsigned cuantos() const { return static_cast<unsigned>(cajas.size() / 2); }

private:
    void grupo(const Malla& m, unsigned base, std::span<const unsigned> suyos) {
        Vec4 a{9, 9, 9, 0}, b{-9, -9, -9, 0};
        for (std::size_t k = 0; k < std::size_t{POR_GRUPO} * 3; ++k) {
            // Los que faltan son el mismo punto tres veces, y no pintan nada.
            const unsigned i = suyos[std::min(k, suyos.size() - 1)];
            indices.push_back(base + i);
            const Punto p = m.puntos[i];
            a = {std::min(a.x, p.x), std::min(a.y, p.y), std::min(a.z, p.z), 0};
            b = {std::max(b.x, p.x), std::max(b.y, p.y), std::max(b.z, p.z), 0};
        }
        cajas.push_back(a), cajas.push_back(b);
    }
};

struct Fotograma {
    unsigned de_ayer = 0, nuevos = 0, dudosos = 0;  // grupos
    unsigned asoman = 0;                            // los nuevos con algún píxel
    long ordenes = 0, bytes = 0;                    // lo que ha puesto la CPU
    std::vector<Visto> imagen;
};

class Dirigida {
public:
    Dirigida(int manzanas, int ancho, int alto) : ancho{ancho}, alto{alto}, ciudad{levanta(manzanas)} {
        gl::abre();
        Mallas m;
        m.mete(edificio(8, 10, 5, 6, 0.014F), {160, 160, 160, 160, 60});
        m.mete(mueble(10, 5), {100});
        grupos_de = {m.tramos[1], m.tramos[3]};
        std::vector<Vec4> objetos;
        for (const Objeto& o : ciudad) {
            objetos.push_back({o.pie.x, o.pie.y, o.pie.z, static_cast<float>(o.clase)});
            objetos.push_back({o.talla.x, o.talla.y, o.talla.z, 0});
            caben += grupos_de[static_cast<std::size_t>(o.clase)];
        }
        const auto sube = [](gl::nombre sitio, const auto& v) {
            return gl::almacen(sitio, static_cast<long>(v.size() * sizeof v[0]), v.data());
        };
        sube(0, objetos), sube(1, m.cajas), sube(2, m.tramos), sube(6, m.puntos), sube(7, m.indices);
        ordenes = gl::almacen(3, 2 * sizeof(Orden));
        visibles = gl::almacen(4, 2L * caben * 8);
        dudosos = gl::almacen(5, 16 + 8L * caben);
        gl::nombre vao = 0;
        gl::glGenVertexArrays(1, &vao);
        gl::glBindVertexArray(vao);
        descarta = gl::programa({{gl::CALCULO, "descarte.comp"}});
        reduce = gl::programa({{gl::CALCULO, "piramide.comp"}});
        pinta = gl::programa({{gl::VERTICES, "pinta.vert"}, {gl::FRAGMENTOS, "pinta.frag"}});
        gl::glGenFramebuffers(1, &lienzo);
        gl::glBindFramebuffer(gl::LIENZO, lienzo);
        color = gl::textura(gl::DOS_ENTEROS, ancho, alto, 1);
        fondo = gl::textura(gl::PROFUNDIDAD, ancho, alto, 1);
        gl::glFramebufferTexture2D(gl::LIENZO, gl::COLOR0, gl::PLANA, color, 0);
        gl::glFramebufferTexture2D(gl::LIENZO, gl::FONDO, gl::PLANA, fondo, 0);
        piramide = gl::textura(gl::UN_REAL, 512, 256, NIVELES);
        gl::glViewport(0, 0, ancho, alto);
        gl::glEnable(gl::PRUEBA_DE_FONDO);
    }

    // region: fotograma
    void ordena(const Camara& c) {
        prepara(c);  // las matrices y las dos órdenes, con cero copias
        gl::glDispatchCompute((objetos() + 63) / 64, 1, 1);
        espera();
        dibuja(0);  // lo que no tapaba nada de ayer
        levanta_piramide();
        fase(1);
        gl::glDispatchComputeIndirect(0);  // solo lo que quedó en duda
        espera();
        dibuja(1);
        levanta_piramide();  // esta es para mañana
    }
    // endregion

    // region: indirecta
    void dibuja(int cual) {
        gl::glUseProgram(pinta);
        gl::glDrawArraysIndirect(gl::TRIANGULOS, orden_numero(cual));
    }
    // endregion

    Fotograma mira(const Camara& c) {
        const long antes = gl::dadas;
        subidos = 0;
        ordena(c);
        Fotograma f;
        f.ordenes = gl::dadas - antes;
        f.bytes = subidos;
        std::array<Orden, 2> o{};
        std::array<unsigned, 4> d{};
        gl::glBindBuffer(gl::ALMACEN, ordenes);
        gl::glGetBufferSubData(gl::ALMACEN, 0, sizeof o, o.data());
        gl::glBindBuffer(gl::ALMACEN, dudosos);
        gl::glGetBufferSubData(gl::ALMACEN, 0, sizeof d, d.data());
        f.de_ayer = o[0].copias, f.nuevos = o[1].copias, f.dudosos = d[3];
        f.imagen = imagen();
        std::vector<std::array<unsigned, 2>> nuevos(f.nuevos);
        if (!nuevos.empty()) {
            gl::glBindBuffer(gl::ALMACEN, visibles);
            gl::glGetBufferSubData(gl::ALMACEN, 8L * o[1].primera_copia, 8L * f.nuevos, nuevos.data());
        }
        std::set<std::pair<unsigned, unsigned>> salen;
        for (const Visto& v : f.imagen)
            if (v.objeto != 0) salen.emplace(v.objeto - 1, v.triangulo / POR_GRUPO);
        for (const auto& [objeto, grupo] : nuevos) f.asoman += salen.contains({objeto, grupo}) ? 1 : 0;
        return f;
    }

    // La misma cámara sin descartar nada, para comparar.
    std::vector<Visto> todo(const Camara& c) {
        std::vector<std::array<unsigned, 2>> lista;
        for (unsigned i = 0; i < objetos(); ++i) {
            const auto clase = static_cast<std::size_t>(ciudad[i].clase);
            for (unsigned g = 0; g < grupos_de[clase]; ++g) lista.push_back({i, g + (clase == 1 ? grupos_de[0] : 0)});
        }
        prepara(c);
        const Orden o{POR_GRUPO * 3, static_cast<unsigned>(lista.size()), 0, 0};
        gl::glBindBuffer(gl::ALMACEN, ordenes);
        gl::glBufferSubData(gl::ALMACEN, 0, sizeof o, &o);
        gl::glBindBuffer(gl::ALMACEN, visibles);
        gl::glBufferSubData(gl::ALMACEN, 0, static_cast<long>(lista.size() * 8), lista.data());
        espera();
        dibuja(0);
        return imagen();
    }

    unsigned objetos() const { return static_cast<unsigned>(ciudad.size()); }
    unsigned grupos() const { return static_cast<unsigned>(caben); }
    bool por_grupos = true, con_piramide = true;

private:
    static constexpr int NIVELES = 10;  // 512×256, 256×128… 1×1

    static const void* orden_numero(int cual) {
        return reinterpret_cast<const void*>(static_cast<std::size_t>(cual) * sizeof(Orden));
    }
    static void espera() { gl::glMemoryBarrier(gl::TODO); }

    gl::entero sitio(gl::nombre programa, const char* que) { return gl::glGetUniformLocation(programa, que); }

    void prepara(const Camara& c) {
        const std::array<float, 16> hoy = c.matriz();
        const std::array<Orden, 2> cero{{{POR_GRUPO * 3, 0, 0, 0}, {POR_GRUPO * 3, 0, 0, grupos()}}};
        const std::array<unsigned, 4> ninguno{0, 1, 1, 0};
        gl::glBindBuffer(gl::ALMACEN, ordenes);
        gl::glBufferSubData(gl::ALMACEN, 0, sizeof cero, cero.data());
        gl::glBindBuffer(gl::ALMACEN, dudosos);
        gl::glBufferSubData(gl::ALMACEN, 0, sizeof ninguno, ninguno.data());
        gl::glUseProgram(pinta);
        gl::glUniformMatrix4fv(sitio(pinta, "camara"), 1, 0, hoy.data());
        gl::glUseProgram(descarta);
        gl::glUniformMatrix4fv(sitio(descarta, "camara"), 1, 0, hoy.data());
        gl::glUniformMatrix4fv(sitio(descarta, "ayer"), 1, 0, ayer.data());
        gl::glUniform1i(sitio(descarta, "objetos_en_total"), static_cast<int>(objetos()));
        gl::glUniform1i(sitio(descarta, "por_grupos"), por_grupos ? 1 : 0);
        gl::glUniform1i(sitio(descarta, "con_piramide"), con_piramide && hay_ayer ? 1 : 0);
        fase(0);
        gl::glActiveTexture(gl::UNIDAD0);
        gl::glBindTexture(gl::PLANA, piramide);
        gl::glBindBuffer(gl::ORDEN_DE_DIBUJO, ordenes);
        gl::glBindBuffer(gl::ORDEN_DE_CALCULO, dudosos);
        const float lejos = 1;
        const std::array<unsigned, 4> nadie{};
        gl::glClearBufferfv(gl::FONDO_SOLO, 0, &lejos);
        gl::glClearBufferuiv(gl::COLOR, 0, nadie.data());
        subidos += sizeof cero + sizeof ninguno + 3 * sizeof hoy;
        ayer = hoy;
        hay_ayer = true;
    }

    void fase(int cual) {
        gl::glUseProgram(descarta);
        gl::glUniform1i(sitio(descarta, "fase"), cual);
        subidos += 4;
    }

    void levanta_piramide() {
        if (!con_piramide) return;
        gl::glUseProgram(reduce);
        for (int n = 0; n < NIVELES; ++n) {
            gl::glUniform1i(sitio(reduce, "nivel"), n);
            gl::glBindTexture(gl::PLANA, n == 0 ? fondo : piramide);
            gl::glBindImageTexture(0, piramide, n, 0, 0, gl::ESCRIBE, gl::UN_REAL);
            gl::glDispatchCompute(((512U >> n) + 7) / 8, (std::max(256U >> n, 1U) + 7) / 8, 1);
            espera();
        }
    }

    std::vector<Visto> imagen() const {
        std::vector<Visto> puntos(static_cast<std::size_t>(ancho) * static_cast<std::size_t>(alto));
        gl::glReadPixels(0, 0, ancho, alto, gl::PAR_DE_ENTEROS, gl::NATURAL, puntos.data());
        return puntos;
    }

    int ancho, alto;
    std::vector<Objeto> ciudad;
    std::array<unsigned, 2> grupos_de{};
    long caben = 0, subidos = 0;
    gl::nombre ordenes = 0, visibles = 0, dudosos = 0, lienzo = 0, color = 0, fondo = 0, piramide = 0;
    gl::nombre descarta = 0, reduce = 0, pinta = 0;
    std::array<float, 16> ayer{};
    bool hay_ayer = false;
};

struct Hay {
    std::size_t objetos, grupos, triangulos;
};
inline Hay cuenta(const std::vector<Visto>& imagen) {
    std::set<unsigned> objetos;
    std::set<Visto> triangulos;
    std::set<std::pair<unsigned, unsigned>> grupos;
    for (const Visto& v : imagen) {
        if (v.objeto == 0) continue;
        objetos.insert(v.objeto);
        triangulos.insert(v);
        grupos.emplace(v.objeto, v.triangulo / POR_GRUPO);
    }
    return {objetos.size(), grupos.size(), triangulos.size()};
}
inline std::size_t distintos(const std::vector<Visto>& a, const std::vector<Visto>& b) {
    std::size_t n = 0;
    for (std::size_t i = 0; i < a.size(); ++i) n += a[i] != b[i] ? 1 : 0;
    return n;
}
