#!/usr/bin/env bash
# A partir de cuántos bytes deja memcpy de escribir a través de las cachés, y cuánto mide la última de ellas.
cargador=$(ldd /bin/true | grep -o '/[^ ]*ld-linux[^ ]*')
"$cargador" --list-tunables | grep -E 'x86_non_temporal_threshold|x86_shared_cache_size' | cut -d' ' -f1,2
