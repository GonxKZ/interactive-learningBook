#pragma once
#include <vector>

#include "nodo.hpp"

struct Splay {
    Almacen a;
    Nodo* raiz = nullptr;
    long giros = 0;
    bool de_dos_en_dos = true;
    std::vector<Nodo**> camino;  // los punteros por los que se ha bajado

    // Gira el hijo de *sitio que está en ese lado y lo deja en *sitio.
    void girar(Nodo** sitio, bool por_la_izquierda) {
        ++giros;
        *sitio = por_la_izquierda ? rotar_derecha(*sitio) : rotar_izquierda(*sitio);
    }

    // region: subir
    // El último del camino acaba en la raíz.
    void subir() {
        while (camino.size() > 1) {
            const std::size_t i = camino.size() - 1;
            const bool hijo_izq = camino[i] == &(*camino[i - 1])->izq;
            if (i == 1 || !de_dos_en_dos) {  // zig
                girar(camino[i - 1], hijo_izq);
                camino.pop_back();
                continue;
            }
            const bool padre_izq = camino[i - 1] == &(*camino[i - 2])->izq;
            if (hijo_izq == padre_izq) {  // zig-zig, primero el de arriba
                girar(camino[i - 2], padre_izq);
                girar(camino[i - 2], hijo_izq);
            } else {  // zig-zag
                girar(camino[i - 1], hijo_izq);
                girar(camino[i - 2], padre_izq);
            }
            camino.resize(i - 1);
        }
    }
    // endregion

    // region: buscar
    // Baja como en cualquier árbol de búsqueda y sube lo último que ha visto.
    bool buscar(Clave k) {
        camino.clear();
        for (Nodo** sitio = &raiz; *sitio != nullptr;) {
            camino.push_back(sitio);
            if ((*sitio)->clave == k) break;
            sitio = k < (*sitio)->clave ? &(*sitio)->izq : &(*sitio)->der;
        }
        subir();
        return raiz != nullptr && raiz->clave == k;
    }
    // endregion

    void insertar(Clave k) {
        camino.clear();
        Nodo** sitio = &raiz;
        while (*sitio != nullptr) {
            camino.push_back(sitio);
            sitio = k < (*sitio)->clave ? &(*sitio)->izq : &(*sitio)->der;
        }
        *sitio = a.crear(k);
        camino.push_back(sitio);
        subir();
    }
};
