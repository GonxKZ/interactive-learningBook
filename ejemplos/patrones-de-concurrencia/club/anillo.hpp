// Lo justo para hablar con io_uring sin biblioteca.
#pragma once
#include <linux/io_uring.h>
#include <sys/mman.h>
#include <sys/syscall.h>

#include "club.hpp"

class Anillo {
public:
    explicit Anillo(unsigned sitios = 4096) {
        io_uring_params p{};
        fd_ = int(syscall(SYS_io_uring_setup, sitios, &p));
        comprueba(fd_ >= 0, "io_uring_setup");
        char* a = mapa(p.sq_off.array + p.sq_entries * sizeof(unsigned),
                       IORING_OFF_SQ_RING);
        char* c = mapa(p.cq_off.cqes + p.cq_entries * sizeof(io_uring_cqe),
                       IORING_OFF_CQ_RING);
        encargos_ = reinterpret_cast<io_uring_sqe*>(
            mapa(p.sq_entries * sizeof(io_uring_sqe), IORING_OFF_SQES));
        sq_cola_ = reinterpret_cast<unsigned*>(a + p.sq_off.tail);
        sq_mascara_ = p.sq_entries - 1;
        auto* indices = reinterpret_cast<unsigned*>(a + p.sq_off.array);
        for (unsigned i = 0; i < p.sq_entries; ++i) indices[i] = i;
        cq_cabeza_ = reinterpret_cast<unsigned*>(c + p.cq_off.head);
        cq_cola_ = reinterpret_cast<unsigned*>(c + p.cq_off.tail);
        cq_mascara_ = p.cq_entries - 1;
        hechos_ = reinterpret_cast<io_uring_cqe*>(c + p.cq_off.cqes);
    }
    void encarga(int que, int fd, void* donde, std::size_t cuanto, void* de) {
        const unsigned t = *sq_cola_;
        io_uring_sqe& e = encargos_[t & sq_mascara_];
        e = {};
        e.opcode = std::uint8_t(que);
        e.fd = fd;
        e.addr = std::uint64_t(donde);
        e.len = unsigned(cuanto);
        e.user_data = std::uint64_t(de);
        __atomic_store_n(sq_cola_, t + 1, __ATOMIC_RELEASE);
        ++por_enviar_;
    }
    // Entrega lo encargado, espera a que acabe algo y llama por cada cosa.
    void espera(auto&& hecho) {
        const long n = syscall(SYS_io_uring_enter, fd_, por_enviar_, 1,
                               IORING_ENTER_GETEVENTS, nullptr, 0);
        if (n > 0) por_enviar_ -= unsigned(n);
        unsigned c = *cq_cabeza_;
        while (c != __atomic_load_n(cq_cola_, __ATOMIC_ACQUIRE)) {
            const io_uring_cqe e = hechos_[c & cq_mascara_];
            __atomic_store_n(cq_cabeza_, ++c, __ATOMIC_RELEASE);
            hecho(reinterpret_cast<void*>(e.user_data), e.res);
        }
    }

private:
    char* mapa(std::size_t n, unsigned long donde) {
        void* p = mmap(nullptr, n, PROT_READ | PROT_WRITE,
                       MAP_SHARED | MAP_POPULATE, fd_, off_t(donde));
        comprueba(p != MAP_FAILED, "mmap");
        return static_cast<char*>(p);
    }
    int fd_ = -1;
    unsigned por_enviar_ = 0, sq_mascara_ = 0, cq_mascara_ = 0;
    unsigned *sq_cola_ = nullptr, *cq_cabeza_ = nullptr, *cq_cola_ = nullptr;
    io_uring_sqe* encargos_ = nullptr;
    io_uring_cqe* hechos_ = nullptr;
};
