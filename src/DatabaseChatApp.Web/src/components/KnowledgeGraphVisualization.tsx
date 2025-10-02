import React, { useCallback, useEffect, useRef, useState } from "react";
import ReactFlow, {
  Node,
  Edge,
  addEdge,
  Background,
  Controls,
  MiniMap,
  useNodesState,
  useEdgesState,
  Connection,
  ReactFlowProvider,
  Panel,
  useReactFlow,
  ReactFlowInstance,
  MarkerType,
  Position,
} from "reactflow";
import "reactflow/dist/style.css";
import { GraphNode, GraphEdge, GraphLayoutHints } from "../api/knowledge";

interface KnowledgeGraphVisualizationProps {
  nodes: GraphNode[];
  edges: GraphEdge[];
  layoutHints?: GraphLayoutHints;
  onNodeSelect?: (nodeId: string) => void;
  onEdgeSelect?: (edgeId: string) => void;
  onRelationshipCreate?: (sourceId: string, targetId: string) => void;
  className?: string;
  height?: string;
}

// Custom node types
const TableNode = ({ data, selected }: { data: any; selected: boolean }) => {
  return (
    <div
      className={`rounded-lg border-2 bg-white px-4 py-3 shadow-lg transition-all ${
        selected
          ? "border-cyan-500 shadow-cyan-500/50"
          : "border-slate-300 hover:border-slate-400"
      }`}
    >
      <div className="font-semibold text-slate-800">{data.label}</div>
      {data.type && (
        <div className="mt-1 text-xs font-medium text-blue-600 uppercase tracking-wide">
          {data.type}
        </div>
      )}
      {data.description && (
        <div className="mt-2 text-xs text-slate-600 line-clamp-2">
          {data.description}
        </div>
      )}
      {data.confidence && (
        <div className="mt-2 flex items-center gap-1">
          <div className="h-1 w-full rounded bg-slate-200">
            <div
              className="h-1 rounded bg-green-500"
              style={{ width: `${data.confidence * 100}%` }}
            />
          </div>
          <span className="text-xs text-slate-500">
            {Math.round(data.confidence * 100)}%
          </span>
        </div>
      )}
    </div>
  );
};

const ColumnNode = ({ data, selected }: { data: any; selected: boolean }) => {
  return (
    <div
      className={`rounded-full border-2 bg-white px-3 py-2 shadow-md transition-all ${
        selected
          ? "border-emerald-500 shadow-emerald-500/50"
          : "border-slate-300 hover:border-slate-400"
      }`}
    >
      <div className="text-sm font-medium text-slate-800">{data.label}</div>
      {data.dataType && (
        <div className="text-xs text-slate-500">{data.dataType}</div>
      )}
    </div>
  );
};

const BusinessEntityNode = ({ data, selected }: { data: any; selected: boolean }) => {
  return (
    <div
      className={`rounded-xl border-2 bg-gradient-to-br from-purple-50 to-purple-100 px-4 py-3 shadow-lg transition-all ${
        selected
          ? "border-purple-500 shadow-purple-500/50"
          : "border-purple-300 hover:border-purple-400"
      }`}
    >
      <div className="font-semibold text-purple-800">{data.label}</div>
      <div className="mt-1 text-xs font-medium text-purple-600 uppercase tracking-wide">
        Business Entity
      </div>
      {data.description && (
        <div className="mt-2 text-xs text-purple-700 line-clamp-2">
          {data.description}
        </div>
      )}
    </div>
  );
};

const nodeTypes = {
  table: TableNode,
  column: ColumnNode,
  businessEntity: BusinessEntityNode,
};

// Edge styles for different relationship types
const getEdgeStyle = (relationshipType: string) => {
  switch (relationshipType) {
    case "FOREIGN_KEY":
      return {
        stroke: "#3b82f6",
        strokeWidth: 2,
        strokeDasharray: "none",
      };
    case "SEMANTIC":
      return {
        stroke: "#8b5cf6",
        strokeWidth: 2,
        strokeDasharray: "5,5",
      };
    case "HIERARCHICAL":
      return {
        stroke: "#10b981",
        strokeWidth: 2,
        strokeDasharray: "none",
      };
    case "TEMPORAL":
      return {
        stroke: "#f59e0b",
        strokeWidth: 2,
        strokeDasharray: "10,2",
      };
    default:
      return {
        stroke: "#6b7280",
        strokeWidth: 1,
        strokeDasharray: "none",
      };
  }
};

// Layout algorithms
const applyForceDirectedLayout = (nodes: Node[], edges: Edge[]) => {
  // Simple force-directed layout implementation
  const iterations = 100;
  const repulsionForce = 1000;
  const attractionForce = 0.1;
  const centerForce = 0.01;
  
  for (let i = 0; i < iterations; i++) {
    // Apply repulsion between all nodes
    for (let j = 0; j < nodes.length; j++) {
      for (let k = j + 1; k < nodes.length; k++) {
        const node1 = nodes[j];
        const node2 = nodes[k];
        const dx = node2.position.x - node1.position.x;
        const dy = node2.position.y - node1.position.y;
        const distance = Math.sqrt(dx * dx + dy * dy) || 1;
        
        const force = repulsionForce / (distance * distance);
        const fx = (dx / distance) * force;
        const fy = (dy / distance) * force;
        
        node1.position.x -= fx;
        node1.position.y -= fy;
        node2.position.x += fx;
        node2.position.y += fy;
      }
    }
    
    // Apply attraction along edges
    edges.forEach(edge => {
      const sourceNode = nodes.find(n => n.id === edge.source);
      const targetNode = nodes.find(n => n.id === edge.target);
      
      if (sourceNode && targetNode) {
        const dx = targetNode.position.x - sourceNode.position.x;
        const dy = targetNode.position.y - sourceNode.position.y;
        const distance = Math.sqrt(dx * dx + dy * dy) || 1;
        
        const force = attractionForce * distance;
        const fx = (dx / distance) * force;
        const fy = (dy / distance) * force;
        
        sourceNode.position.x += fx;
        sourceNode.position.y += fy;
        targetNode.position.x -= fx;
        targetNode.position.y -= fy;
      }
    });
    
    // Apply center force
    const centerX = 400;
    const centerY = 300;
    nodes.forEach(node => {
      const dx = centerX - node.position.x;
      const dy = centerY - node.position.y;
      node.position.x += dx * centerForce;
      node.position.y += dy * centerForce;
    });
  }
  
  return nodes;
};

const applyHierarchicalLayout = (nodes: Node[], edges: Edge[]) => {
  // Simple hierarchical layout
  const levels: Record<number, Node[]> = {};
  const nodeDepths: Record<string, number> = {};
  
  // Calculate node depths
  const visited = new Set<string>();
  const calculateDepth = (nodeId: string, depth: number = 0) => {
    if (visited.has(nodeId)) return;
    visited.add(nodeId);
    nodeDepths[nodeId] = Math.max(nodeDepths[nodeId] || 0, depth);
    
    edges
      .filter(e => e.source === nodeId)
      .forEach(e => calculateDepth(e.target, depth + 1));
  };
  
  // Find root nodes (nodes with no incoming edges)
  const rootNodes = nodes.filter(node => 
    !edges.some(edge => edge.target === node.id)
  );
  
  rootNodes.forEach(node => calculateDepth(node.id, 0));
  
  // Group nodes by depth
  nodes.forEach(node => {
    const depth = nodeDepths[node.id] || 0;
    if (!levels[depth]) levels[depth] = [];
    levels[depth].push(node);
  });
  
  // Position nodes
  Object.entries(levels).forEach(([depth, levelNodes]) => {
    const y = parseInt(depth) * 150 + 100;
    levelNodes.forEach((node, index) => {
      node.position.x = (index + 1) * (800 / (levelNodes.length + 1));
      node.position.y = y;
    });
  });
  
  return nodes;
};

const GraphVisualizationContent: React.FC<KnowledgeGraphVisualizationProps> = ({
  nodes: graphNodes,
  edges: graphEdges,
  layoutHints,
  onNodeSelect,
  onEdgeSelect,
  onRelationshipCreate,
  height = "400px",
}) => {
  const reactFlowWrapper = useRef<HTMLDivElement>(null);
  const [reactFlowInstance, setReactFlowInstance] = useState<ReactFlowInstance | null>(null);
  const [selectedLayout, setSelectedLayout] = useState(layoutHints?.suggestedLayout || "force");
  const [searchTerm, setSearchTerm] = useState("");
  const [filteredRelationshipTypes, setFilteredRelationshipTypes] = useState<string[]>([]);
  const [isExporting, setIsExporting] = useState(false);
  
  // Convert graph data to ReactFlow format
  const convertToReactFlowNodes = useCallback((nodes: GraphNode[]): Node[] => {
    return nodes.map(node => ({
      id: node.id,
      type: node.type.toLowerCase(),
      position: { x: Math.random() * 800, y: Math.random() * 600 },
      data: {
        label: node.label,
        type: node.type,
        description: node.properties.description,
        confidence: node.properties.confidence,
        dataType: node.properties.dataType,
        ...node.properties,
      },
      sourcePosition: Position.Right,
      targetPosition: Position.Left,
    }));
  }, []);

  const convertToReactFlowEdges = useCallback((edges: GraphEdge[]): Edge[] => {
    return edges
      .filter(edge => 
        filteredRelationshipTypes.length === 0 || 
        filteredRelationshipTypes.includes(edge.type)
      )
      .map(edge => ({
        id: edge.id,
        source: edge.source,
        target: edge.target,
        type: "smoothstep",
        animated: edge.properties.confidence > 0.8,
        style: getEdgeStyle(edge.type),
        markerEnd: {
          type: MarkerType.ArrowClosed,
          width: 20,
          height: 20,
          color: getEdgeStyle(edge.type).stroke,
        },
        label: edge.type.replace("_", " "),
        labelStyle: { fontSize: 12, fontWeight: 500 },
        data: {
          type: edge.type,
          confidence: edge.properties.confidence,
          evidence: edge.properties.evidence,
          ...edge.properties,
        },
      }));
  }, [filteredRelationshipTypes]);

  const [nodes, setNodes, onNodesChange] = useNodesState(
    convertToReactFlowNodes(graphNodes)
  );
  const [edges, setEdges, onEdgesChange] = useEdgesState(
    convertToReactFlowEdges(graphEdges)
  );

  // Update nodes and edges when props change
  useEffect(() => {
    setNodes(convertToReactFlowNodes(graphNodes));
    setEdges(convertToReactFlowEdges(graphEdges));
  }, [graphNodes, graphEdges, convertToReactFlowNodes, convertToReactFlowEdges]);

  // Apply layout when layout changes
  useEffect(() => {
    if (nodes.length === 0) return;
    
    let layoutedNodes = [...nodes];
    
    switch (selectedLayout) {
      case "force":
        layoutedNodes = applyForceDirectedLayout(layoutedNodes, edges);
        break;
      case "hierarchical":
        layoutedNodes = applyHierarchicalLayout(layoutedNodes, edges);
        break;
      case "circular":
        layoutedNodes.forEach((node, index) => {
          const angle = (index / layoutedNodes.length) * 2 * Math.PI;
          const radius = 250;
          node.position.x = 400 + radius * Math.cos(angle);
          node.position.y = 300 + radius * Math.sin(angle);
        });
        break;
    }
    
    setNodes(layoutedNodes);
  }, [selectedLayout, setNodes, nodes.length, edges]);

  // Event handlers
  const onConnect = useCallback(
    (params: Connection) => {
      if (params.source && params.target) {
        onRelationshipCreate?.(params.source, params.target);
        setEdges((eds) => addEdge(params, eds));
      }
    },
    [onRelationshipCreate, setEdges]
  );

  const onNodeClick = useCallback(
    (event: React.MouseEvent, node: Node) => {
      onNodeSelect?.(node.id);
    },
    [onNodeSelect]
  );

  const onEdgeClick = useCallback(
    (event: React.MouseEvent, edge: Edge) => {
      onEdgeSelect?.(edge.id);
    },
    [onEdgeSelect]
  );

  // Search functionality
  const filteredNodes = nodes.filter(node =>
    !searchTerm || 
    node.data.label.toLowerCase().includes(searchTerm.toLowerCase()) ||
    node.data.description?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const highlightedNodes = filteredNodes.map(node => ({
    ...node,
    style: {
      ...node.style,
      opacity: searchTerm && !node.data.label.toLowerCase().includes(searchTerm.toLowerCase()) ? 0.3 : 1,
    },
  }));

  // Export functionality
  const exportGraph = useCallback(async (format: "png" | "svg" | "json") => {
    if (!reactFlowInstance) return;
    
    setIsExporting(true);
    
    try {
      switch (format) {
        case "png":
          const dataUrl = await reactFlowInstance.getViewport();
          // In a real implementation, you'd use html2canvas or similar
          console.log("PNG export not yet implemented");
          break;
        case "svg":
          // SVG export implementation
          console.log("SVG export not yet implemented");
          break;
        case "json":
          const graphData = {
            nodes: nodes,
            edges: edges,
            viewport: reactFlowInstance.getViewport(),
          };
          const blob = new Blob([JSON.stringify(graphData, null, 2)], {
            type: "application/json",
          });
          const url = URL.createObjectURL(blob);
          const a = document.createElement("a");
          a.href = url;
          a.download = "knowledge-graph.json";
          a.click();
          URL.revokeObjectURL(url);
          break;
      }
    } catch (error) {
      console.error("Export failed:", error);
    } finally {
      setIsExporting(false);
    }
  }, [reactFlowInstance, nodes, edges]);

  // Get unique relationship types for filtering
  const relationshipTypes = Array.from(
    new Set(graphEdges.map(edge => edge.type))
  );

  return (
    <div ref={reactFlowWrapper} style={{ height }} className="relative">
      <ReactFlow
        nodes={searchTerm ? highlightedNodes : nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        onNodeClick={onNodeClick}
        onEdgeClick={onEdgeClick}
        onInit={setReactFlowInstance}
        nodeTypes={nodeTypes}
        fitView
        fitViewOptions={{ padding: 0.2 }}
        minZoom={0.1}
        maxZoom={2}
        className="bg-slate-50"
      >
        <Background variant="dots" gap={20} size={1} color="#cbd5e1" />
        <Controls />
        <MiniMap
          nodeColor="#6366f1"
          nodeStrokeWidth={3}
          zoomable
          pannable
          className="!bg-white !border-slate-300"
        />
        
        {/* Control Panel */}
        <Panel position="top-left" className="bg-white rounded-lg shadow-lg p-4 space-y-3">
          {/* Search */}
          <div>
            <input
              type="text"
              placeholder="Search nodes..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-48 px-3 py-2 border border-slate-300 rounded-lg text-sm focus:border-cyan-500 focus:outline-none"
            />
          </div>
          
          {/* Layout Selection */}
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Layout
            </label>
            <select
              value={selectedLayout}
              onChange={(e) => setSelectedLayout(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:border-cyan-500 focus:outline-none"
            >
              <option value="force">Force Directed</option>
              <option value="hierarchical">Hierarchical</option>
              <option value="circular">Circular</option>
            </select>
          </div>
          
          {/* Relationship Type Filter */}
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Show Relationships
            </label>
            <div className="space-y-1 max-h-32 overflow-y-auto">
              {relationshipTypes.map(type => (
                <label key={type} className="flex items-center text-sm">
                  <input
                    type="checkbox"
                    checked={filteredRelationshipTypes.length === 0 || filteredRelationshipTypes.includes(type)}
                    onChange={(e) => {
                      if (e.target.checked) {
                        setFilteredRelationshipTypes(prev => 
                          prev.includes(type) ? prev : [...prev, type]
                        );
                      } else {
                        setFilteredRelationshipTypes(prev => 
                          prev.filter(t => t !== type)
                        );
                      }
                    }}
                    className="mr-2 rounded border-slate-300 text-cyan-500 focus:ring-cyan-500"
                  />
                  <span className="text-slate-700">{type.replace("_", " ")}</span>
                </label>
              ))}
            </div>
          </div>
        </Panel>
        
        {/* Export Panel */}
        <Panel position="top-right" className="bg-white rounded-lg shadow-lg p-4">
          <div className="space-y-2">
            <div className="text-xs font-medium text-slate-600 mb-2">Export</div>
            <button
              onClick={() => exportGraph("png")}
              disabled={isExporting}
              className="block w-full px-3 py-2 text-sm bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors disabled:opacity-50"
            >
              📷 PNG Image
            </button>
            <button
              onClick={() => exportGraph("svg")}
              disabled={isExporting}
              className="block w-full px-3 py-2 text-sm bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors disabled:opacity-50"
            >
              🎨 SVG Vector
            </button>
            <button
              onClick={() => exportGraph("json")}
              disabled={isExporting}
              className="block w-full px-3 py-2 text-sm bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors disabled:opacity-50"
            >
              📄 JSON Data
            </button>
          </div>
        </Panel>
        
        {/* Stats Panel */}
        <Panel position="bottom-left" className="bg-white rounded-lg shadow-lg p-3">
          <div className="text-xs text-slate-600 space-y-1">
            <div>Nodes: {nodes.length}</div>
            <div>Edges: {edges.length}</div>
            <div>Visible: {filteredNodes.length} nodes</div>
          </div>
        </Panel>
      </ReactFlow>
    </div>
  );
};

export const KnowledgeGraphVisualization: React.FC<KnowledgeGraphVisualizationProps> = (props) => {
  return (
    <ReactFlowProvider>
      <GraphVisualizationContent {...props} />
    </ReactFlowProvider>
  );
};