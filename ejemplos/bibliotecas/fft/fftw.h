// Lo que se usa aquí de FFTW, que está instalada sin su cabecera.
#pragma once
#include <cstddef>

using fftwf_complex = float[2];
using fftwf_plan = struct fftwf_plan_s *;
constexpr int FFTW_FORWARD = -1;
constexpr unsigned FFTW_MEASURE = 0;

extern "C" {
int fftwf_init_threads(void);
void fftwf_plan_with_nthreads(int hilos);
fftwf_plan fftwf_plan_dft_1d(int n, fftwf_complex *entra, fftwf_complex *sale, int signo,
                             unsigned como);
void fftwf_execute(const fftwf_plan plan);
void fftwf_destroy_plan(fftwf_plan plan);
void *fftwf_malloc(size_t bytes);
void fftwf_free(void *donde);
}
