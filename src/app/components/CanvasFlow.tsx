"use client";
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ReactFlow,
  Background,
  MiniMap,
  useNodesState,
  useEdgesState,
  addEdge,
  BackgroundVariant,
  ConnectionLineType,
  SelectionMode,
  ConnectionMode,
} from "@xyflow/react";
import type {
  Connection,
  NodeTypes,
  ReactFlowInstance,
  Edge,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { useCanvasStore } from "@/src/store/canvasStore";
import ResearchNodeComponent from "./ResearchNodeComponent";
import type { ResearchFlowNode } from "@/src/store/canvasStore";
import { getNodeColors } from "@/src/lib/nodeColors";
import { normalizeEdges } from "@/src/lib/canvasEdges";

const nodeTypes: NodeTypes = {
  researchNode: ResearchNodeComponent as React.ComponentType<any>,
};

interface CanvasFlowProps {
  onFlowReady?: (instance: ReactFlowInstance<ResearchFlowNode, Edge>) => void;

  onPaneClick?: () => void;

  onZoomChange: (zoom: number) => void;

  interactionMode: "select" | "pan";
}

export default function CanvasFlow({
  onFlowReady,
  onPaneClick,
  onZoomChange,
  interactionMode,
}: CanvasFlowProps) {
  const {
    selectNode,
    nodes: storeNodes,
    edges: storeEdges,
    setEdges: storeSetEdges,
    removeNode,
  } = useCanvasStore();
  const [nodes, setNodes, onNodesChange] = useNodesState(storeNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(
    normalizeEdges(storeEdges, storeNodes)
  );

  const prevStoreNodeCountRef = useRef(storeNodes.length);
  const prevStoreEdgeCountRef = useRef(storeEdges.length);
  const activeCanvasIdRef = useRef(useCanvasStore.getState().activeCanvasId);
  const [minimapSize, setMinimapSize] = useState({
    width: 160,
    height: 100,
  });

  useEffect(() => {
    const updateMinimapSize = () => {
      const width = window.innerWidth;

      if (width < 640) {
        setMinimapSize({ width: 90, height: 65 });
      } else if (width < 1024) {
        setMinimapSize({ width: 120, height: 80 });
      } else {
        setMinimapSize({ width: 160, height: 100 });
      }
    };

    updateMinimapSize();

    window.addEventListener("resize", updateMinimapSize);

    return () => {
      window.removeEventListener("resize", updateMinimapSize);
    };
  }, []);

  useEffect(() => {
    const prevCount = prevStoreNodeCountRef.current;
    const currCount = storeNodes.length;
    const currentCanvasId = useCanvasStore.getState().activeCanvasId;

    if (
      currCount !== prevCount ||
      currentCanvasId !== activeCanvasIdRef.current
    ) {
      prevStoreNodeCountRef.current = currCount;
      activeCanvasIdRef.current = currentCanvasId;
      setNodes(storeNodes as never);
    }
  }, [storeNodes, setNodes]);

  useEffect(() => {
    const prevCount = prevStoreEdgeCountRef.current;
    const currCount = storeEdges.length;
    const currentCanvasId = useCanvasStore.getState().activeCanvasId;

    if (
      currCount !== prevCount ||
      currentCanvasId !== activeCanvasIdRef.current
    ) {
      prevStoreEdgeCountRef.current = currCount;
      setEdges(normalizeEdges(storeEdges, storeNodes));
    }
  }, [storeEdges, storeNodes, setEdges]);

  const edgeSyncTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    if (edgeSyncTimerRef.current) clearTimeout(edgeSyncTimerRef.current);
    edgeSyncTimerRef.current = setTimeout(() => {
      storeSetEdges(edges);
    }, 100);
    return () => {
      if (edgeSyncTimerRef.current) clearTimeout(edgeSyncTimerRef.current);
    };
  }, [edges, storeSetEdges]);

  const onConnect = useCallback(
    (params: Connection) => {
      if (params.source === params.target) return;

      const sourceNode = nodes.find((node) => node.id === params.source);

      if (!sourceNode) return;

      const colors = getNodeColors(sourceNode.data);

      setEdges((eds) =>
        addEdge(
          {
            ...params,
            type: "smoothstep",
            style: {
              stroke: colors.edge,
              strokeWidth: 1.8,
            },
            interactionWidth: 20,
          },
          eds
        )
      );
    },
    [nodes, setEdges]
  );

  const onNodeClick = useCallback(
    (_: React.MouseEvent, node: { id: string }) => {
      selectNode(node.id);
    },
    [selectNode]
  );

  const onPaneClickHandler = useCallback(() => {
    selectNode(null);
    onPaneClick?.();
  }, [selectNode, onPaneClick]);

  const onKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === "Delete" || e.key === "Backspace") {
        const { selectedNodeId } = useCanvasStore.getState();
        if (selectedNodeId) {
          setNodes((nds) => nds.filter((n) => n.id !== selectedNodeId));
          setEdges((eds) =>
            eds.filter(
              (e) => e.source !== selectedNodeId && e.target !== selectedNodeId
            )
          );
          removeNode(selectedNodeId);
          selectNode(null);
        }
      }
    },
    [setNodes, setEdges, removeNode, selectNode]
  );

  return (
    <div
      className="w-full h-full"
      onKeyDown={onKeyDown}
      tabIndex={0}
      style={{ outline: "none" }}
    >
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        onNodeClick={onNodeClick}
        onPaneClick={onPaneClickHandler}
        onInit={onFlowReady}
        nodeTypes={nodeTypes}
        fitView
        fitViewOptions={{
          padding: 0.15,
          minZoom: 0.1,
          maxZoom: 1.2,
        }}
        minZoom={0.1}
        maxZoom={2}
        zoomOnScroll={true}
        zoomOnPinch={true}
        zoomOnDoubleClick={true}
        // panOnDrag={true}
        panOnScroll={false}
        proOptions={{ hideAttribution: true }}
        style={{ background: "var(--background)" }}
        deleteKeyCode={null}
        connectionLineStyle={{ stroke: "#C4C4F0", strokeWidth: 1.5 }}
        connectionLineType={ConnectionLineType.SmoothStep}
        connectionMode={ConnectionMode.Loose}
        onMove={(_, viewport) => {
          onZoomChange(viewport.zoom);
        }}
        panOnDrag={interactionMode === "pan" ? true : [1, 2]}
        nodesDraggable={interactionMode === "select"}
        selectionOnDrag={interactionMode === "select"}
        selectionMode={SelectionMode.Partial}
        elementsSelectable={interactionMode === "select"}
        nodesConnectable={interactionMode === "select"}
      >
        <Background
          variant={BackgroundVariant.Dots}
          gap={24}
          size={1}
          color="#C8C8C0"
        />
        <MiniMap<ResearchFlowNode>
          style={{
            width: minimapSize.width,
            height: minimapSize.height,
            background: "var(--card)",
            border: "1px solid var(--border)",
            borderRadius: 8,
            overflow: "hidden",
          }}
          nodeColor={(node) => getNodeColors(node.data).edge}
          nodeBorderRadius={3}
          maskColor="rgba(91, 91, 214, 0.06)"
          // maskStrokeColor="#A8A8D6"
          maskStrokeWidth={1}
          pannable
          zoomable
          position="bottom-right"
          className="research-minimap"
        />
      </ReactFlow>
    </div>
  );
}
