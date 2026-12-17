"use client";

import React, { useCallback, useEffect, useState } from "react";

import {
  ReactFlow,
  Background,
  MiniMap,
  addEdge,
  BackgroundVariant,
  ConnectionLineType,
  ConnectionMode,
  SelectionMode,
} from "@xyflow/react";

import type {
  Connection,
  NodeTypes,
  ReactFlowInstance,
  Edge,
} from "@xyflow/react";

import "@xyflow/react/dist/style.css";

import { useCanvasStore } from "@/src/store/canvasStore";
import type { ResearchFlowNode } from "@/src/store/canvasStore";
import { getNodeColors } from "@/src/lib/nodeColors";
import {
  getDefaultRelationship,
  validateConnection,
} from "@/src/lib/researchRelationships";
import ResearchNodeComponent from "./ResearchNodeComponent";

const nodeTypes: NodeTypes = {
  researchNode: ResearchNodeComponent,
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
  const nodes = useCanvasStore((state) => state.nodes);
  const edges = useCanvasStore((state) => state.edges);

  const onNodesChange = useCanvasStore((state) => state.onNodesChange);

  const onEdgesChange = useCanvasStore((state) => state.onEdgesChange);

  const selectNode = useCanvasStore((state) => state.selectNode);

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

  const isValidConnection = useCallback((connection: Connection | Edge) => {
    const { nodes, edges } = useCanvasStore.getState();

    return validateConnection(connection, nodes, edges);
  }, []);

  const onConnect = useCallback((connection: Connection) => {
    const { nodes, edges, setEdges } = useCanvasStore.getState();

    if (!validateConnection(connection, nodes, edges)) {
      return;
    }

    const sourceNode = nodes.find((node) => node.id === connection.source);

    const targetNode = nodes.find((node) => node.id === connection.target);

    if (!sourceNode || !targetNode) return;

    const colors = getNodeColors(sourceNode.data);

    const relationship = getDefaultRelationship(sourceNode, targetNode);

    const updatedEdges = addEdge(
      {
        ...connection,
        type: "smoothstep",
        data: {
          relationship,
        },
        style: {
          stroke: colors.edge,
          strokeWidth: 1.8,
        },
        interactionWidth: 20,
      },
      edges
    );

    setEdges(updatedEdges);
  }, []);

  const onNodeClick = useCallback(
    (_: React.MouseEvent, node: ResearchFlowNode) => {
      selectNode(node.id);
    },
    [selectNode]
  );

  const onEdgeClick = useCallback(() => {
    selectNode(null);
  }, [selectNode]);

  const onPaneClickHandler = useCallback(() => {
    selectNode(null);
    onPaneClick?.();
  }, [selectNode, onPaneClick]);

  const isSelectMode = interactionMode === "select";

  return (
    <div className="h-full w-full min-h-0 min-w-0">
      <ReactFlow<ResearchFlowNode, Edge>
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        isValidConnection={isValidConnection}
        onNodeClick={onNodeClick}
        onEdgeClick={onEdgeClick}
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
        zoomOnScroll
        zoomOnPinch
        zoomOnDoubleClick
        panOnScroll={false}
        proOptions={{ hideAttribution: true }}
        style={{ background: "var(--background)" }}
        deleteKeyCode={isSelectMode ? ["Backspace", "Delete"] : null}
        multiSelectionKeyCode={["Meta", "Control"]}
        connectionMode={ConnectionMode.Loose}
        connectionLineStyle={{
          stroke: "#C4C4F0",
          strokeWidth: 1.5,
        }}
        connectionLineType={ConnectionLineType.SmoothStep}
        onMove={(_, viewport) => {
          onZoomChange(viewport.zoom);
        }}
        panOnDrag={isSelectMode ? [1, 2] : true}
        nodesDraggable={isSelectMode}
        selectionOnDrag={isSelectMode}
        selectionMode={SelectionMode.Partial}
        elementsSelectable={isSelectMode}
        nodesConnectable={isSelectMode}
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
