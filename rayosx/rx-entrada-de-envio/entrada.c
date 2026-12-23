#include <linux/types.h>

struct entrada {
    __u8  opcode;       // qué hay que hacer
    __u8  flags;        // cómo tratar la petición
    __u16 ioprio;       // con qué prioridad
    __s32 fd;           // con qué descriptor
    __u64 off;          // desde qué byte del archivo
    __u64 addr;         // dónde están los datos
    __u32 len;          // cuántos bytes
    __u32 rw_flags;     // opciones de esa operación
    __u64 user_data;    // lo que vuelve en la respuesta
    __u16 buf_index;    // qué búfer registrado
    __u16 personality;  // con los permisos de quién
    __u32 file_index;   // para algunas operaciones
    __u64 reserva[2];   // para algunas operaciones
};

struct respuesta {
    __u64 user_data;    // lo mismo que se puso al pedir
    __s32 res;          // el resultado, o un error negativo
    __u32 flags;        // avisos sobre la respuesta
};

void escribir(struct entrada *hueco, __s32 fd, __u64 letras) {
    *hueco = (struct entrada){
        .opcode = 23, .fd = fd, .addr = letras, .len = 5, .user_data = 2019,
    };
}

int lo_escrito(const struct respuesta *r) { return r->res; }
