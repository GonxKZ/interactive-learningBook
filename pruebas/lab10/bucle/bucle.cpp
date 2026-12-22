// El bucle del juego en C++, escrito como lo escribe Fiedler: dos `while` y un acumulador de `double`. En el
// semifijo él guarda en un `float` lo que dura cada paso, y aquí también es `double`. Lo
// único que no es de verdad es la máquina. Su reloj avanza lo que se le dice que cuesta cada cosa, y así
// el motor del libro puede repetir la misma partida y tienen que salir los mismos bits.
//
// Lee una partida por línea y escribe lo que pasa en ella: F, un fotograma que empieza; P, un paso; D, lo
// que se dibuja. Los `double` van con sus 64 bits en hexadecimal.
//
// Compilar: g++ -std=c++23 -O2 -Wall -Wextra -Werror -ffp-contract=off bucle.cpp -o bucle
#include <algorithm>
#include <bit>
#include <cstdint>
#include <iostream>
#include <print>
#include <sstream>
#include <string>
#include <vector>

struct Obstaculo { double desde, hasta, alto; };

struct Tiron { long desde, dura; };

struct Partida {
    std::string politica, nivel;
    double dt, tope;  // con un tope negativo, no hay tope
    long hercios, coste_del_paso, coste_de_dibujar, hasta;
    std::vector<Tiron> tirones;
    std::vector<long> teclas;
};

struct Cuerpo {
    double x = 0.0, y = 0.0, vy = 0.0;
    bool apoyado = true;
};

static std::uint64_t bits(double d) { return std::bit_cast<std::uint64_t>(d); }

// El mundo: una carrera, un salto y, si lo hay, un obstáculo.
static Cuerpo integrar(const Cuerpo &antes, const std::vector<Obstaculo> &nivel, double dt, bool salta) {
    Cuerpo c = antes;
    if (salta && c.apoyado) c.vy = 8.0;
    c.vy -= 20.0 * dt;
    c.x += 5.0 * dt;
    c.y += c.vy * dt;
    c.apoyado = false;
    for (const Obstaculo &o : nivel) {
        if (c.x <= o.desde || c.x >= o.hasta) continue;
        if (c.vy <= 0.0 && antes.y >= o.alto && c.y <= o.alto) {
            c.y = o.alto;
            c.vy = 0.0;
            c.apoyado = true;
        } else if (c.y < o.alto) {
            c.x = o.desde;
        }
    }
    if (c.y <= 0.0) {
        c.y = 0.0;
        c.vy = 0.0;
        c.apoyado = true;
    }
    return c;
}

// Una máquina con su reloj, su teclado y su pantalla.
class Maquina {
public:
    explicit Maquina(const Partida &partida) : p{partida} {}
    double hora_en_segundos() const { return static_cast<double>(reloj) / 1e6; }
    void trabajar(long cuanto) { reloj += cuanto; }
    bool han_pulsado() {
        const std::size_t antes = tecla;
        while (tecla < p.teclas.size() && p.teclas[tecla] <= reloj) ++tecla;
        return tecla != antes;
    }
    // Dibuja, espera a que la pantalla cambie de imagen y dice cuándo ha sido.
    long ensenar() {
        long de_mas = 0;
        const long empieza = reloj;
        while (tiron < p.tirones.size() && p.tirones[tiron].desde <= empieza) de_mas += p.tirones[tiron++].dura;
        reloj += p.coste_de_dibujar + de_mas;
        const long imagen = reloj * p.hercios / 1'000'000 + 1;
        return reloj = imagen * 1'000'000 / p.hercios;
    }
    long reloj = 0;

private:
    const Partida &p;
    std::size_t tecla = 0, tiron = 0;
};

static void jugar(const Partida &p) {
    std::vector<Obstaculo> nivel;
    if (p.nivel == "cornisa") nivel = {{2.5, 5.5, 1.5}};
    if (p.nivel == "muro") nivel = {{1.5, 1.8, 3.0}};

    Maquina maquina{p};
    Cuerpo actual, anterior;
    bool saltar = false;
    long pasos = 0;
    double t = 0.0, acumulador = 0.0, hora = maquina.hora_en_segundos();

    const auto dar_paso = [&](double dt) {
        anterior = actual;
        actual = integrar(actual, nivel, dt, saltar);
        saltar = false;
        t += dt;
        ++pasos;
        maquina.trabajar(p.coste_del_paso);
        std::println("P {:016x} {:016x} {:016x} {:016x} {}", bits(dt), bits(actual.x), bits(actual.y),
                     bits(actual.vy), actual.apoyado ? 1 : 0);
    };

    while (maquina.reloj < p.hasta) {
        const long leido_en = maquina.reloj;
        const double nueva_hora = maquina.hora_en_segundos();
        double lapso = nueva_hora - hora;
        if (p.tope >= 0.0 && lapso > p.tope) lapso = p.tope;
        hora = nueva_hora;
        if (maquina.han_pulsado()) saltar = true;
        std::println("F {} {:016x}", leido_en, bits(lapso));

        if (p.politica == "atado") {
            dar_paso(p.dt);
        } else if (p.politica == "variable") {
            dar_paso(lapso);
        } else if (p.politica == "semifijo") {
            while (lapso > 0.0) {
                const double trozo = std::min(lapso, p.dt);
                dar_paso(trozo);
                lapso -= trozo;
            }
        } else {
            acumulador += lapso;
            while (acumulador >= p.dt) {
                dar_paso(p.dt);
                acumulador -= p.dt;
            }
        }

        double x = actual.x, y = actual.y;
        if (p.politica == "interpolado") {
            const double alfa = acumulador / p.dt;
            x = actual.x * alfa + anterior.x * (1.0 - alfa);
            y = actual.y * alfa + anterior.y * (1.0 - alfa);
        }
        std::println("D {} {:016x} {:016x}", maquina.ensenar(), bits(x), bits(y));
    }
    std::println("fin {} {:016x} {:016x}", pasos, bits(t), bits(acumulador));
}

static double de_bits(std::istream &entrada) {
    std::uint64_t valor = 0;
    entrada >> std::hex >> valor >> std::dec;
    return std::bit_cast<double>(valor);
}

int main() {
    for (std::string linea; std::getline(std::cin, linea);) {
        std::istringstream entrada{linea};
        Partida p;
        entrada >> p.politica >> p.nivel;
        p.dt = de_bits(entrada);
        p.tope = de_bits(entrada);
        std::size_t cuantos = 0;
        entrada >> p.hercios >> p.coste_del_paso >> p.coste_de_dibujar >> p.hasta >> cuantos;
        p.tirones.resize(cuantos);
        for (Tiron &uno : p.tirones) entrada >> uno.desde >> uno.dura;
        entrada >> cuantos;
        p.teclas.resize(cuantos);
        for (long &una : p.teclas) entrada >> una;
        if (!entrada) return std::cerr << "no entiendo la partida: " << linea << '\n', 1;
        jugar(p);
    }
}
