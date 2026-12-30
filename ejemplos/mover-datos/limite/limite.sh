#!/usr/bin/env bash
# A partir de cuántos bytes cambia memcpy de instrucciones, y cuánto mide la última caché.
cargador=$(ldd /bin/true | grep -o '/[^ ]*ld-linux[^ ]*')
"$cargador" --list-tunables | grep -E 'x86_non_temporal_threshold|x86_rep_movsb_threshold|x86_shared_cache_size' | cut -d' ' -f1,2
