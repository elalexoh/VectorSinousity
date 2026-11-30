import { ref, type Ref } from "vue";
import type { Magnet, Ripple, Flash } from "../types";

export function useMouseEvents(
  canvasRef: Ref<HTMLCanvasElement | null>,
  flashContainer: Ref<HTMLElement | null>,
  magnets: Ref<Magnet[]>,
  selectedMagnet: Ref<Magnet | null>,
  draggedMagnet: Ref<Magnet | null>,
  flashEnabled: Ref<boolean>
) {
  const mouseForce = ref(69);
  const mouseRadius = ref(534);
  const mouseAngle = ref(94);
  const mouseX = ref(-1000);
  const mouseY = ref(-1000);
  let lastMouseMoveTime = performance.now();

  const effectsState = {
    activeRipples: [] as Ripple[],
    activeFlashes: [] as Flash[]
  };

  const onMouseDown = (e: MouseEvent) => {
    // Ignorar clicks si provienen de la UI (paneles) o del botón de salir presentación
    const target = e.target as HTMLElement;
    if (target.closest('.panel-control') || target.closest('.exit-presentation-btn')) {
      return;
    }

    let rect = canvasRef.value?.getBoundingClientRect();
    if (!rect) return;

    const mouseXPos = e.clientX - rect.left;
    const mouseYPos = e.clientY - rect.top;

    let hitMagnet = false;

    for (const m of magnets.value) {
      if (Math.hypot(m.x - mouseXPos, m.y - mouseYPos) < 30) {
        draggedMagnet.value = m;
        selectedMagnet.value = m;
        hitMagnet = true;
        break;
      }
    }

    if (!hitMagnet) {
      selectedMagnet.value = null;
    }

    // Generamos las ondas/flashes incondicionalmente en la coordenada de click (salvo que agarremos un imán)
    if (!hitMagnet) {
      effectsState.activeRipples.push({
        x: mouseXPos,
        y: mouseYPos,
        startTime: performance.now(),
      });

      // Si el destello de cristal está activo, generamos uno
      if (flashEnabled.value && flashContainer.value) {
        const el = document.createElement("div");
        el.className = "glass-flash";

        const innerEl = document.createElement("div");
        innerEl.className = "glass-flash-inner";
        el.appendChild(innerEl);

        flashContainer.value.appendChild(el);

        effectsState.activeFlashes.push({
          el,
          innerEl,
          x: mouseXPos,
          y: mouseYPos,
          startTime: performance.now(),
        });
      }
    }
  };

  const onMouseUp = () => {
    draggedMagnet.value = null;
  };

  const onMouseLeave = () => {
    draggedMagnet.value = null;
    mouseX.value = -1000;
    mouseY.value = -1000;
  };

  const handleGlobalMouseMoveMouseEvents = (e: MouseEvent) => {
    lastMouseMoveTime = performance.now();
    const rect = canvasRef.value?.getBoundingClientRect();
    if (rect) {
      mouseX.value = e.clientX - rect.left;
      mouseY.value = e.clientY - rect.top;
    }

    if (draggedMagnet.value) {
      draggedMagnet.value.x = mouseX.value;
      draggedMagnet.value.y = mouseY.value;
    }
  };

  const handleGlobalMouseUpMouseEvents = () => {
    draggedMagnet.value = null;
  };

  const updateMouseMoveTime = () => {
    lastMouseMoveTime = performance.now();
  };

  const getLastMouseMoveTime = () => lastMouseMoveTime;

  return {
    mouseForce,
    mouseRadius,
    mouseAngle,
    mouseX,
    mouseY,
    effectsState,
    onMouseDown,
    onMouseUp,
    onMouseLeave,
    handleGlobalMouseMoveMouseEvents,
    handleGlobalMouseUpMouseEvents,
    updateMouseMoveTime,
    getLastMouseMoveTime
  };
}
