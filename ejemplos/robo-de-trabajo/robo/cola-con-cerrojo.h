#pragma once
#include <cstdint>
#include <deque>
#include <mutex>

template <class T>
class ColaConCerrojo {
    std::deque<T*> dentro;
    std::mutex cerrojo;
    T* quita(bool por_arriba) {
        std::scoped_lock l(cerrojo);
        if (dentro.empty()) return nullptr;
        T* dato = por_arriba ? dentro.front() : dentro.back();
        if (por_arriba) dentro.pop_front();
        else dentro.pop_back();
        return dato;
    }

public:
    void mete(T* dato) {
        std::scoped_lock l(cerrojo);
        dentro.push_back(dato);
    }
    T* saca() { return quita(false); }
    T* roba() { return quita(true); }
};
