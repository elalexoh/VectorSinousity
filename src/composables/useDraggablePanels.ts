import { ref } from "vue";
import type { PanelName } from "../types";

export function useDraggablePanels(windowInnerWidth: number, windowInnerHeight: number) {
  const panels = ref({
    global: { x: 45, y: 45 },
    editor: { x: windowInnerWidth - 280, y: 20 },
    import: { x: windowInnerWidth / 2 - 190, y: windowInnerHeight / 2 - 150 }
  });

  const panelsCollapsed = ref({
    global: false,
    editor: false
  });

  const activeDragPanel = ref<PanelName | null>(null);
  const dragOffset = ref({ x: 0, y: 0 });

  const togglePanel = (panelId: "global" | "editor") => {
    panelsCollapsed.value[panelId as keyof typeof panelsCollapsed.value] = !panelsCollapsed.value[panelId as keyof typeof panelsCollapsed.value];
  };

  const startDrag = (e: MouseEvent, panel: PanelName) => {
    activeDragPanel.value = panel;
    dragOffset.value = {
      x: e.clientX - panels.value[panel].x,
      y: e.clientY - panels.value[panel].y,
    };
  };

  const handlePanelDrag = (e: MouseEvent, windowInnerWidth: number, windowInnerHeight: number) => {
    if (activeDragPanel.value) {
      let newX = e.clientX - dragOffset.value.x;
      let newY = e.clientY - dragOffset.value.y;

      const panelWidth = activeDragPanel.value === "import" ? 380 : 260;
      const headerHeight = 40;

      if (newX < 0) newX = 0;
      if (newX > windowInnerWidth - panelWidth) newX = windowInnerWidth - panelWidth;

      if (newY < 0) newY = 0;
      if (newY > windowInnerHeight - headerHeight) newY = windowInnerHeight - headerHeight;

      panels.value[activeDragPanel.value].x = newX;
      panels.value[activeDragPanel.value].y = newY;
    }
  };

  const stopDrag = () => {
    activeDragPanel.value = null;
  };

  const checkPanelsBounds = (windowInnerWidth: number) => {
    // Reposicionar paneles responsivamente si se salen
    if (panels.value.editor.x > windowInnerWidth - 260) {
      panels.value.editor.x = windowInnerWidth - 280;
    }
  };

  return {
    panels,
    panelsCollapsed,
    activeDragPanel,
    dragOffset,
    togglePanel,
    startDrag,
    handlePanelDrag,
    stopDrag,
    checkPanelsBounds
  };
}
