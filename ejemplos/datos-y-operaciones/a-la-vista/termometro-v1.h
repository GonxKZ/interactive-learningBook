#pragma once

struct termometro {
    int grados;
};

const struct termometro *termometro_leer(void);
