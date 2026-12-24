# Lo que el núcleo de Linux sabe de las tarjetas gráficas de este ordenador.
for ficha in /sys/class/drm/card?/device; do
    case $(cat "$ficha/vendor") in
        0x10de) echo "NVIDIA, al otro lado de $(cat "$ficha/max_link_width") carriles de PCIe a $(cat "$ficha/max_link_speed" | cut -d" " -f1-2)" ;;
        0x1002)
            echo "AMD"
            echo "  memoria apartada solo para ella:  $(($(cat "$ficha/mem_info_vram_total") >> 20)) MiB"
            echo "  de la memoria del ordenador:      $(($(cat "$ficha/mem_info_gtt_total") >> 20)) MiB" ;;
    esac
done
