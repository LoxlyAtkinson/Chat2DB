import React, { useState, useCallback, useRef, useEffect } from "react";
import { RelationshipCreateRequest } from "../api/knowledge";

interface TableSchema {
  name: string;
  columns: Array<{
    name: string;
    type: string;
    description?: string;
  }>;
  businessDescription?: string;
  businessRules?: string[];
}

interface RelationshipEditorProps {
  tables: TableSchema[];
  onRelationshipCreate: (relationship: RelationshipCreateRequest) => void;
  onRelationshipUpdate?: (id: string, updates: Partial<RelationshipCreateRequest>) => void;
  className?: string;
}

interface DragState {
  isDragging: boolean;
  sourceTable?: string;
  sourceColumn?: string;
  startPosition?: { x: number; y: number };
  currentPosition?: { x: number; y: number };
}

interface PendingRelationship {
  sourceTable: string;
  sourceColumn: string;
  targetTable?: string;
  targetColumn?: string;
  type: string;
  confidence: number;
  description: string;
}

const RELATIONSHIP_TYPES = [
  { value: "FOREIGN_KEY", label: "Foreign Key", color: "bg-blue-500", description: "Direct database relationship" },
  { value: "SEMANTIC", label: "Semantic", color: "bg-purple-500", description: "Logical business relationship" },
  { value: "HIERARCHICAL", label: "Hierarchical", color: "bg-green-500", description: "Parent-child relationship" },
  { value: "TEMPORAL", label: "Temporal", color: "bg-yellow-500", description: "Time-based relationship" },
  { value: "AGGREGATION", label: "Aggregation", color: "bg-red-500", description: "One-to-many relationship" }
];

export const RelationshipEditor: React.FC<RelationshipEditorProps> = ({
  tables,
  onRelationshipCreate,
  onRelationshipUpdate,
  className = "",
}) => {
  const [dragState, setDragState] = useState<DragState>({ isDragging: false });
  const [pendingRelationship, setPendingRelationship] = useState<PendingRelationship | null>(null);
  const [selectedRelationshipType, setSelectedRelationshipType] = useState("FOREIGN_KEY");
  const [showRelationshipModal, setShowRelationshipModal] = useState(false);
  const [relationships, setRelationships] = useState<Array<{
    id: string;
    source: string;
    target: string;
    type: string;
    confidence: number;
    description: string;
  }>>([]);
  const [undoStack, setUndoStack] = useState<Array<typeof relationships>>([]);
  const [redoStack, setRedoStack] = useState<Array<typeof relationships>>([]);
  
  const editorRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  // Handle drag start
  const handleDragStart = useCallback((
    event: React.MouseEvent,
    tableName: string,
    columnName?: string
  ) => {
    event.preventDefault();
    const rect = editorRef.current?.getBoundingClientRect();
    if (!rect) return;

    setDragState({
      isDragging: true,
      sourceTable: tableName,
      sourceColumn: columnName,
      startPosition: {
        x: event.clientX - rect.left,
        y: event.clientY - rect.top,
      },
      currentPosition: {
        x: event.clientX - rect.left,
        y: event.clientY - rect.top,
      },
    });
  }, []);

  // Handle drag move
  const handleDragMove = useCallback((event: React.MouseEvent) => {
    if (!dragState.isDragging) return;
    
    const rect = editorRef.current?.getBoundingClientRect();
    if (!rect) return;

    setDragState(prev => ({
      ...prev,
      currentPosition: {
        x: event.clientX - rect.left,
        y: event.clientY - rect.top,
      },
    }));
  }, [dragState.isDragging]);

  // Handle drag end
  const handleDragEnd = useCallback((
    event: React.MouseEvent,
    targetTable?: string,
    targetColumn?: string
  ) => {
    if (!dragState.isDragging || !dragState.sourceTable) return;

    if (targetTable && targetTable !== dragState.sourceTable) {
      setPendingRelationship({
        sourceTable: dragState.sourceTable,
        sourceColumn: dragState.sourceColumn || "",
        targetTable,
        targetColumn: targetColumn || "",
        type: selectedRelationshipType,
        confidence: 0.8,
        description: "",
      });
      setShowRelationshipModal(true);
    }

    setDragState({ isDragging: false });
  }, [dragState, selectedRelationshipType]);

  // Create relationship
  const createRelationship = useCallback(() => {
    if (!pendingRelationship) return;

    const newRelationship = {
      id: `rel_${Date.now()}`,
      source: `${pendingRelationship.sourceTable}.${pendingRelationship.sourceColumn}`,
      target: `${pendingRelationship.targetTable}.${pendingRelationship.targetColumn}`,
      type: pendingRelationship.type,
      confidence: pendingRelationship.confidence,
      description: pendingRelationship.description,
    };

    // Save current state for undo
    setUndoStack(prev => [...prev, relationships]);
    setRedoStack([]);
    
    setRelationships(prev => [...prev, newRelationship]);

    // Call parent handler
    onRelationshipCreate({
      sourceNodeId: `${pendingRelationship.sourceTable}.${pendingRelationship.sourceColumn}`,
      targetNodeId: `${pendingRelationship.targetTable}.${pendingRelationship.targetColumn}`,
      relationshipType: pendingRelationship.type,
      confidenceScore: pendingRelationship.confidence,
      businessDescription: pendingRelationship.description,
      properties: {
        sourceTable: pendingRelationship.sourceTable,
        sourceColumn: pendingRelationship.sourceColumn,
        targetTable: pendingRelationship.targetTable,
        targetColumn: pendingRelationship.targetColumn,
      },
    });

    setPendingRelationship(null);
    setShowRelationshipModal(false);
  }, [pendingRelationship, relationships, onRelationshipCreate]);

  // Undo/Redo functionality
  const undo = useCallback(() => {
    if (undoStack.length === 0) return;
    
    const previousState = undoStack[undoStack.length - 1];
    setRedoStack(prev => [...prev, relationships]);
    setRelationships(previousState);
    setUndoStack(prev => prev.slice(0, -1));
  }, [undoStack, relationships]);

  const redo = useCallback(() => {
    if (redoStack.length === 0) return;
    
    const nextState = redoStack[redoStack.length - 1];
    setUndoStack(prev => [...prev, relationships]);
    setRelationships(nextState);
    setRedoStack(prev => prev.slice(0, -1));
  }, [redoStack, relationships]);

  // Auto-suggestion for likely relationships
  const getSuggestedRelationships = useCallback(() => {
    const suggestions: Array<{
      source: string;
      target: string;
      type: string;
      confidence: number;
      reason: string;
    }> = [];

    tables.forEach(sourceTable => {
      sourceTable.columns.forEach(sourceColumn => {
        tables.forEach(targetTable => {
          if (sourceTable.name === targetTable.name) return;
          
          targetTable.columns.forEach(targetColumn => {
            // Check for naming patterns that suggest relationships
            if (sourceColumn.name.endsWith("_id") && 
                targetColumn.name === "id" && 
                sourceColumn.name.startsWith(targetTable.name)) {
              suggestions.push({
                source: `${sourceTable.name}.${sourceColumn.name}`,
                target: `${targetTable.name}.${targetColumn.name}`,
                type: "FOREIGN_KEY",
                confidence: 0.9,
                reason: "Column name pattern suggests foreign key relationship"
              });
            }
            
            // Check for similar column names
            if (sourceColumn.name.toLowerCase() === targetColumn.name.toLowerCase() &&
                sourceColumn.name !== "id") {
              suggestions.push({
                source: `${sourceTable.name}.${sourceColumn.name}`,
                target: `${targetTable.name}.${targetColumn.name}`,
                type: "SEMANTIC",
                confidence: 0.7,
                reason: "Similar column names suggest semantic relationship"
              });
            }
          });
        });
      });
    });

    return suggestions;
  }, [tables]);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey) {
        switch (event.key) {
          case "z":
            if (event.shiftKey) {
              redo();
            } else {
              undo();
            }
            event.preventDefault();
            break;
          case "y":
            redo();
            event.preventDefault();
            break;
        }
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [undo, redo]);

  const suggestedRelationships = getSuggestedRelationships();

  return (
    <div className={`relative bg-white border border-slate-200 rounded-lg ${className}`}>
      {/* Toolbar */}
      <div className="flex items-center justify-between border-b border-slate-200 p-4">
        <div className="flex items-center gap-4">
          <h3 className="text-lg font-semibold text-slate-800">Relationship Editor</h3>
          
          {/* Relationship Type Selector */}
          <select
            value={selectedRelationshipType}
            onChange={(e) => setSelectedRelationshipType(e.target.value)}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm focus:border-cyan-500 focus:outline-none"
          >
            {RELATIONSHIP_TYPES.map(type => (
              <option key={type.value} value={type.value}>
                {type.label}
              </option>
            ))}
          </select>
        </div>
        
        <div className="flex items-center gap-2">
          {/* Undo/Redo */}
          <button
            onClick={undo}
            disabled={undoStack.length === 0}
            className="px-3 py-2 text-sm border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed"
            title="Undo (Ctrl+Z)"
          >
            ↶ Undo
          </button>
          <button
            onClick={redo}
            disabled={redoStack.length === 0}
            className="px-3 py-2 text-sm border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed"
            title="Redo (Ctrl+Y)"
          >
            ↷ Redo
          </button>
          
          {/* Clear All */}
          <button
            onClick={() => {
              setUndoStack(prev => [...prev, relationships]);
              setRelationships([]);
              setRedoStack([]);
            }}
            className="px-3 py-2 text-sm border border-red-300 text-red-600 rounded-lg hover:bg-red-50"
          >
            Clear All
          </button>
        </div>
      </div>

      {/* Editor Area */}
      <div
        ref={editorRef}
        className="relative h-96 overflow-auto p-4 bg-slate-50"
        onMouseMove={handleDragMove}
        onMouseUp={(e) => handleDragEnd(e)}
      >
        {/* Tables */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {tables.map((table) => (
            <div
              key={table.name}
              className="bg-white border border-slate-300 rounded-lg shadow-sm"
            >
              {/* Table Header */}
              <div
                className="bg-blue-50 border-b border-slate-200 p-3 cursor-grab active:cursor-grabbing"
                onMouseDown={(e) => handleDragStart(e, table.name)}
                onMouseUp={(e) => handleDragEnd(e, table.name)}
              >
                <h4 className="font-semibold text-slate-800">{table.name}</h4>
                {table.businessDescription && (
                  <p className="text-xs text-slate-600 mt-1">{table.businessDescription}</p>
                )}
              </div>
              
              {/* Columns */}
              <div className="p-2 space-y-1">
                {table.columns.map((column) => (
                  <div
                    key={column.name}
                    className="flex items-center justify-between p-2 rounded hover:bg-slate-50 cursor-grab active:cursor-grabbing"
                    onMouseDown={(e) => handleDragStart(e, table.name, column.name)}
                    onMouseUp={(e) => handleDragEnd(e, table.name, column.name)}
                  >
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full bg-slate-400"></div>
                      <span className="text-sm font-medium text-slate-700">{column.name}</span>
                    </div>
                    <span className="text-xs text-slate-500">{column.type}</span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Drag Line SVG Overlay */}
        {dragState.isDragging && dragState.startPosition && dragState.currentPosition && (
          <svg
            ref={svgRef}
            className="absolute inset-0 pointer-events-none"
            style={{ zIndex: 1000 }}
          >
            <line
              x1={dragState.startPosition.x}
              y1={dragState.startPosition.y}
              x2={dragState.currentPosition.x}
              y2={dragState.currentPosition.y}
              stroke="#3b82f6"
              strokeWidth="2"
              strokeDasharray="5,5"
              markerEnd="url(#arrowhead)"
            />
            <defs>
              <marker
                id="arrowhead"
                markerWidth="10"
                markerHeight="7"
                refX="9"
                refY="3.5"
                orient="auto"
              >
                <polygon
                  points="0 0, 10 3.5, 0 7"
                  fill="#3b82f6"
                />
              </marker>
            </defs>
          </svg>
        )}

        {/* Relationship Lines */}
        {relationships.length > 0 && (
          <svg className="absolute inset-0 pointer-events-none" style={{ zIndex: 100 }}>
            {relationships.map((rel) => {
              // This is a simplified visualization - in a real implementation,
              // you'd calculate actual positions of table/column elements
              const startX = Math.random() * 200 + 50;
              const startY = Math.random() * 200 + 50;
              const endX = Math.random() * 200 + 250;
              const endY = Math.random() * 200 + 50;
              
              const relationshipType = RELATIONSHIP_TYPES.find(t => t.value === rel.type);
              const color = relationshipType?.value === "FOREIGN_KEY" ? "#3b82f6" : 
                           relationshipType?.value === "SEMANTIC" ? "#8b5cf6" : "#10b981";

              return (
                <g key={rel.id}>
                  <line
                    x1={startX}
                    y1={startY}
                    x2={endX}
                    y2={endY}
                    stroke={color}
                    strokeWidth="2"
                    strokeDasharray={rel.type === "SEMANTIC" ? "5,5" : "none"}
                    markerEnd={`url(#arrow-${rel.id})`}
                  />
                  <text
                    x={(startX + endX) / 2}
                    y={(startY + endY) / 2 - 5}
                    textAnchor="middle"
                    className="text-xs fill-slate-600"
                  >
                    {rel.type.replace("_", " ")}
                  </text>
                  <defs>
                    <marker
                      id={`arrow-${rel.id}`}
                      markerWidth="10"
                      markerHeight="7"
                      refX="9"
                      refY="3.5"
                      orient="auto"
                    >
                      <polygon
                        points="0 0, 10 3.5, 0 7"
                        fill={color}
                      />
                    </marker>
                  </defs>
                </g>
              );
            })}
          </svg>
        )}
      </div>

      {/* Suggestions Panel */}
      {suggestedRelationships.length > 0 && (
        <div className="border-t border-slate-200 p-4">
          <h4 className="text-sm font-semibold text-slate-800 mb-3">Suggested Relationships</h4>
          <div className="space-y-2 max-h-32 overflow-y-auto">
            {suggestedRelationships.slice(0, 5).map((suggestion, index) => (
              <div
                key={index}
                className="flex items-center justify-between p-2 bg-blue-50 border border-blue-200 rounded-lg"
              >
                <div className="flex-1">
                  <div className="text-sm font-medium text-slate-800">
                    {suggestion.source} → {suggestion.target}
                  </div>
                  <div className="text-xs text-slate-600">{suggestion.reason}</div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-slate-500">
                    {Math.round(suggestion.confidence * 100)}%
                  </span>
                  <button
                    onClick={() => {
                      const [sourceTable, sourceColumn] = suggestion.source.split(".");
                      const [targetTable, targetColumn] = suggestion.target.split(".");
                      setPendingRelationship({
                        sourceTable,
                        sourceColumn,
                        targetTable,
                        targetColumn,
                        type: suggestion.type,
                        confidence: suggestion.confidence,
                        description: suggestion.reason,
                      });
                      setShowRelationshipModal(true);
                    }}
                    className="px-2 py-1 text-xs bg-blue-600 text-white rounded hover:bg-blue-500"
                  >
                    Accept
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Relationship Creation Modal */}
      {showRelationshipModal && pendingRelationship && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full mx-4">
            <div className="border-b border-slate-200 p-4">
              <h3 className="text-lg font-semibold text-slate-800">Create Relationship</h3>
            </div>
            
            <div className="p-4 space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  From: {pendingRelationship.sourceTable}.{pendingRelationship.sourceColumn}
                </label>
                <label className="block text-sm font-medium text-slate-700">
                  To: {pendingRelationship.targetTable}.{pendingRelationship.targetColumn}
                </label>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Relationship Type
                </label>
                <select
                  value={pendingRelationship.type}
                  onChange={(e) => setPendingRelationship(prev => prev ? { ...prev, type: e.target.value } : null)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:border-cyan-500 focus:outline-none"
                >
                  {RELATIONSHIP_TYPES.map(type => (
                    <option key={type.value} value={type.value}>
                      {type.label} - {type.description}
                    </option>
                  ))}
                </select>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Confidence Score: {Math.round(pendingRelationship.confidence * 100)}%
                </label>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.1"
                  value={pendingRelationship.confidence}
                  onChange={(e) => setPendingRelationship(prev => 
                    prev ? { ...prev, confidence: parseFloat(e.target.value) } : null
                  )}
                  className="w-full"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Business Description
                </label>
                <textarea
                  value={pendingRelationship.description}
                  onChange={(e) => setPendingRelationship(prev => 
                    prev ? { ...prev, description: e.target.value } : null
                  )}
                  placeholder="Describe the business meaning of this relationship..."
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:border-cyan-500 focus:outline-none"
                  rows={3}
                />
              </div>
            </div>
            
            <div className="border-t border-slate-200 p-4 flex justify-end gap-2">
              <button
                onClick={() => {
                  setPendingRelationship(null);
                  setShowRelationshipModal(false);
                }}
                className="px-4 py-2 text-sm border border-slate-300 rounded-lg hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                onClick={createRelationship}
                className="px-4 py-2 text-sm bg-cyan-600 text-white rounded-lg hover:bg-cyan-500"
              >
                Create Relationship
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Instructions */}
      <div className="border-t border-slate-200 p-4 bg-slate-50">
        <div className="text-sm text-slate-600">
          <strong>Instructions:</strong> Drag from a table or column to another table/column to create relationships. 
          Use <kbd className="px-1 py-0.5 bg-slate-200 rounded text-xs">Ctrl+Z</kbd> to undo, 
          <kbd className="px-1 py-0.5 bg-slate-200 rounded text-xs">Ctrl+Y</kbd> to redo.
        </div>
      </div>
    </div>
  );
};