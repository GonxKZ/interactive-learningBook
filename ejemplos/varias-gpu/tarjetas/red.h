#pragma once
// Unas cuantas tarjetas de mentira. Cada una es un hilo con su memoria, y solo sabe de las demás lo que le mandan.
#include <algorithm>
#include <condition_variable>
#include <deque>
#include <functional>
#include <map>
#include <mutex>
#include <span>
#include <thread>
#include <utility>
#include <vector>

/** Lo que cuesta un mensaje: un rato fijo y otro que depende de los bytes. */
struct Enlace {
    double microsegundos, gigabytes_por_segundo;
    double tarda(size_t bytes) const { return microsegundos + bytes / gigabytes_por_segundo / 1e3; }
};

template <class T>
class Red {
    struct Mensaje {
        std::vector<T> datos;
        double sale;
    };
    std::map<std::pair<int, int>, std::deque<Mensaje>> buzones;
    std::mutex cerrojo;
    std::condition_variable hay_carta;

public:
    Enlace enlace;
    explicit Red(Enlace e) : enlace(e) {}

    void echar(int de, int a, std::span<const T> datos, double sale) {
        {
            std::lock_guard guarda(cerrojo);
            buzones[{de, a}].push_back({{datos.begin(), datos.end()}, sale});
        }
        hay_carta.notify_all();
    }
    Mensaje recoger(int de, int a) {
        std::unique_lock guarda(cerrojo);
        auto &buzon = buzones[{de, a}];
        hay_carta.wait(guarda, [&] { return !buzon.empty(); });
        Mensaje primero = std::move(buzon.front());
        buzon.pop_front();
        return primero;
    }
};

/** Una tarjeta. Lleva la cuenta de los bytes que manda y de la hora que es para ella según lo que cuesta cada mensaje. */
template <class T>
struct Tarjeta {
    Red<T> &red;
    int yo, cuantas;
    double hora = 0;
    size_t bytes = 0;

    void mandar(int a, std::span<const T> datos) {
        red.echar(yo, a, datos, hora);
        hora += red.enlace.tarda(datos.size_bytes());
        bytes += datos.size_bytes();
    }
    std::vector<T> recibir(int de) {
        auto [datos, sale] = red.recoger(de, yo);
        hora = std::max(hora, sale) + red.enlace.tarda(datos.size() * sizeof(T));
        return std::move(datos);
    }
    /** Manda a una y recibe de otra a la vez, que es lo que hace un enlace con dos sentidos. */
    std::vector<T> cambiar(int a, std::span<const T> datos, int de) {
        const double empieza = hora;
        mandar(a, datos);
        const double mandado = std::exchange(hora, empieza);
        std::vector<T> suyos = recibir(de);
        hora = std::max(hora, mandado);
        return suyos;
    }
};

/** Ejecuta lo mismo en todas las tarjetas, cada una en su hilo, y las devuelve cuando han acabado. */
template <class T>
std::vector<Tarjeta<T>> en_todas(int cuantas, Enlace enlace, const std::function<void(Tarjeta<T> &)> &programa) {
    Red<T> red(enlace);
    std::vector<Tarjeta<T>> tarjetas;
    for (int i = 0; i < cuantas; i++) tarjetas.push_back({red, i, cuantas});
    {
        std::vector<std::jthread> hilos;
        for (auto &t : tarjetas) hilos.emplace_back([&] { programa(t); });
    }
    return tarjetas;
}
