/** Las obras de las que sale esta lámina, cada una con el nombre corto que se usa aquí. */
import type { Cita } from '#dominio/compartido/identificadores.ts';

const RECURSOS = {
  mapa: '03-especificacion-2025-kdoc-x86_64_mm_memory_map',
  maps: '03-especificacion-2025-man-man5_proc_pid_maps',
  elf: '03-especificacion-2025-man-man5_elf',
  execve: '03-especificacion-2025-man-man2_execve',
  brk: '03-especificacion-2025-man-man2_brk',
  mmap: '03-especificacion-2025-man-man2_mmap',
  mprotect: '03-especificacion-2025-man-man2_mprotect',
  getrlimit: '03-especificacion-2025-man-man2_getrlimit',
  vdso: '03-especificacion-2025-man-man7_vdso',
  madvise: '03-especificacion-2025-man-man2_madvise',
  abi: '03-especificacion-2025-amd64-abi',
  vma: '03-especificacion-2025-kdoc-mm_process_addrs',
  sysctl: '03-especificacion-2025-kdoc-admin_sysctl_vm',
  pti: '03-especificacion-2025-kdoc-x86_pti',
  dso: '03-especificacion-2011-drepper-dsohowto',
  tls: '03-especificacion-2013-drepper-tls',
  mallopt: '04-especificacion-2025-man3-mallopt',
  malloc: '04-especificacion-2025-man3-malloc',
} as const;

export const en = (obra: keyof typeof RECURSOS, lugar: string): Cita => ({ recurso: RECURSOS[obra], lugar });
