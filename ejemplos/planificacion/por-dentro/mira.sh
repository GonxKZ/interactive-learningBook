uname -r
grep -w -o pick_eevdf /proc/kallsyms
grep -E 'vruntime|weight|slice' /proc/self/sched
