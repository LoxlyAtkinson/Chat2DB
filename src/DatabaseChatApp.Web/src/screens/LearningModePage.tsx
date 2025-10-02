import React, { useState, useCallback } from "react";
import { 
  useGraphVisualization, 
  useUpdateSchemaKnowledge, 
  useQueryFeedback,
  useTeachSynonym,
  useTeachBusinessRule,
  useRelationshipManager,
  SchemaKnowledgeUpdate,
  QueryFeedback,
  SynonymTeaching,
  BusinessRuleTeaching
} from "../api/knowledge";
import { KnowledgeGraphVisualization } from "../components/KnowledgeGraphVisualization";
import { RelationshipEditor } from "../components/RelationshipEditor";
import { ProgressIndicator } from "../components/ProgressIndicator";

type TabType = "schema" | "relationships" | "feedback" | "rules";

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

interface QueryFeedbackItem {
  id: string;
  query: string;
  sql: string;
  timestamp: string;
  rating?: number;
  feedback?: string;
}

export const LearningModePage = () => {
  const [activeTab, setActiveTab] = useState<TabType>("schema");
  const [selectedDatabase, setSelectedDatabase] = useState("main");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedItems, setSelectedItems] = useState<Set<string>>(new Set());
  const [isProcessing, setIsProcessing] = useState(false);
  
  // Mutations
  const updateSchemaMutation = useUpdateSchemaKnowledge();
  const queryFeedbackMutation = useQueryFeedback();
  const teachSynonymMutation = useTeachSynonym();
  const teachBusinessRuleMutation = useTeachBusinessRule();
  const relationshipManager = useRelationshipManager();

  // Data fetching
  const { data: graphData, isLoading: graphLoading, refetch: refetchGraph } = useGraphVisualization(
    selectedDatabase, 
    100, 
    undefined
  );

  // Mock data - in real implementation, this would come from API
  const mockTables: TableSchema[] = [
    {
      name: "customers",
      columns: [
        { name: "id", type: "INTEGER", description: "Unique customer identifier" },
        { name: "name", type: "TEXT", description: "Customer full name" },
        { name: "email", type: "TEXT", description: "Customer email address" },
        { name: "created_at", type: "DATETIME", description: "Account creation timestamp" }
      ],
      businessDescription: "Core customer information and contact details",
      businessRules: ["Email must be unique", "Name cannot be empty"]
    },
    {
      name: "orders",
      columns: [
        { name: "id", type: "INTEGER", description: "Unique order identifier" },
        { name: "customer_id", type: "INTEGER", description: "Reference to customer" },
        { name: "total_amount", type: "DECIMAL", description: "Order total in USD" },
        { name: "order_date", type: "DATE", description: "Date order was placed" }
      ],
      businessDescription: "Customer order transactions and history",
      businessRules: ["Total amount must be positive", "Customer must exist"]
    }
  ];

  const mockQueries: QueryFeedbackItem[] = [
    {
      id: "1",
      query: "Show me all customers from last month",
      sql: "SELECT * FROM customers WHERE created_at >= date('now', '-1 month')",
      timestamp: "2024-01-15T10:30:00Z",
      rating: 4,
      feedback: "Query works but could be more specific about columns"
    },
    {
      id: "2", 
      query: "What are the top selling products?",
      sql: "SELECT product_name, SUM(quantity) as total_sold FROM order_items GROUP BY product_name ORDER BY total_sold DESC LIMIT 10",
      timestamp: "2024-01-14T15:45:00Z",
      rating: 5,
      feedback: "Perfect query, exactly what I needed"
    }
  ];

  // Tab navigation
  const tabs = [
    { id: "schema" as TabType, label: "Schema Teaching", icon: "📚", count: mockTables.length },
    { id: "relationships" as TabType, label: "Relationship Management", icon: "🔗", count: graphData?.totalRelationships || 0 },
    { id: "feedback" as TabType, label: "Query Feedback", icon: "💬", count: mockQueries.length },
    { id: "rules" as TabType, label: "Business Rules", icon: "⚖️", count: 0 }
  ];

  // Handlers
  const handleSchemaUpdate = useCallback(async (tableName: string, update: Partial<SchemaKnowledgeUpdate>) => {
    try {
      setIsProcessing(true);
      await updateSchemaMutation.mutateAsync({
        databaseContext: selectedDatabase,
        tableName,
        ...update
      });
      // Show success notification
    } catch (error) {
      console.error("Failed to update schema:", error);
      // Show error notification
    } finally {
      setIsProcessing(false);
    }
  }, [selectedDatabase, updateSchemaMutation]);

  const handleBulkSchemaUpdate = useCallback(async () => {
    const updates = Array.from(selectedItems).map(tableName => {
      const table = mockTables.find(t => t.name === tableName);
      if (!table) return null;
      
      return handleSchemaUpdate(tableName, {
        businessDescription: table.businessDescription,
        columnDescriptions: table.columns.reduce((acc, col) => {
          if (col.description) acc[col.name] = col.description;
          return acc;
        }, {} as Record<string, string>),
        businessRules: table.businessRules
      });
    }).filter(Boolean);

    await Promise.allSettled(updates);
    setSelectedItems(new Set());
  }, [selectedItems, mockTables, handleSchemaUpdate]);

  const handleQueryFeedback = useCallback(async (feedback: QueryFeedback) => {
    try {
      await queryFeedbackMutation.mutateAsync(feedback);
      // Show success notification
    } catch (error) {
      console.error("Failed to submit feedback:", error);
      // Show error notification
    }
  }, [queryFeedbackMutation]);

  const handleSynonymTeaching = useCallback(async (synonym: SynonymTeaching) => {
    try {
      await teachSynonymMutation.mutateAsync(synonym);
      // Show success notification
    } catch (error) {
      console.error("Failed to teach synonym:", error);
      // Show error notification
    }
  }, [teachSynonymMutation]);

  const handleBusinessRuleTeaching = useCallback(async (rule: BusinessRuleTeaching) => {
    try {
      await teachBusinessRuleMutation.mutateAsync(rule);
      // Show success notification
    } catch (error) {
      console.error("Failed to teach business rule:", error);
      // Show error notification
    }
  }, [teachBusinessRuleMutation]);

  const filteredTables = mockTables.filter(table => 
    table.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    table.businessDescription?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const filteredQueries = mockQueries.filter(query =>
    query.query.toLowerCase().includes(searchTerm.toLowerCase()) ||
    query.sql.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-slate-950 text-white">
      {/* Header */}
      <div className="border-b border-slate-800 bg-slate-900/50 px-6 py-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-white">Learning Mode</h1>
            <p className="mt-1 text-sm text-slate-400">
              Teach the AI about your data relationships and business context
            </p>
          </div>
          
          <div className="flex items-center gap-4">
            {/* Database selector */}
            <select
              value={selectedDatabase}
              onChange={(e) => setSelectedDatabase(e.target.value)}
              className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white focus:border-cyan-500 focus:outline-none"
            >
              <option value="main">Main Database</option>
              <option value="analytics">Analytics DB</option>
              <option value="staging">Staging DB</option>
            </select>

            {/* Search */}
            <div className="relative">
              <input
                type="text"
                placeholder="Search tables, queries, rules..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-64 rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 pl-10 text-sm text-white placeholder:text-slate-500 focus:border-cyan-500 focus:outline-none"
              />
              <div className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
                🔍
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="border-b border-slate-800 bg-slate-900/30">
        <nav className="flex space-x-8 px-6">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 border-b-2 px-1 py-4 text-sm font-medium transition-colors ${
                activeTab === tab.id
                  ? "border-cyan-500 text-cyan-400"
                  : "border-transparent text-slate-400 hover:text-slate-300"
              }`}
            >
              <span>{tab.icon}</span>
              <span>{tab.label}</span>
              {tab.count > 0 && (
                <span className="rounded-full bg-slate-700 px-2 py-0.5 text-xs text-slate-300">
                  {tab.count}
                </span>
              )}
            </button>
          ))}
        </nav>
      </div>

      {/* Progress Indicator */}
      {isProcessing && (
        <ProgressIndicator
          message="Processing knowledge updates..."
          progress={50}
          canCancel={true}
          onCancel={() => setIsProcessing(false)}
        />
      )}

      {/* Tab Content */}
      <div className="flex-1 p-6">
        {/* Schema Teaching Tab */}
        {activeTab === "schema" && (
          <div className="space-y-6">
            {/* Bulk Actions */}
            {selectedItems.size > 0 && (
              <div className="flex items-center justify-between rounded-lg border border-blue-800 bg-blue-950/20 p-4">
                <span className="text-sm text-blue-300">
                  {selectedItems.size} table{selectedItems.size > 1 ? "s" : ""} selected
                </span>
                <div className="flex gap-2">
                  <button
                    onClick={handleBulkSchemaUpdate}
                    className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-500"
                  >
                    Update Selected
                  </button>
                  <button
                    onClick={() => setSelectedItems(new Set())}
                    className="rounded-lg border border-slate-600 px-4 py-2 text-sm font-medium text-slate-300 hover:bg-slate-800"
                  >
                    Clear Selection
                  </button>
                </div>
              </div>
            )}

            {/* Schema Browser */}
            <div className="grid gap-6 lg:grid-cols-2">
              {filteredTables.map((table) => (
                <div
                  key={table.name}
                  className="rounded-xl border border-slate-800 bg-slate-900/50 p-6"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <input
                        type="checkbox"
                        checked={selectedItems.has(table.name)}
                        onChange={(e) => {
                          const newSelected = new Set(selectedItems);
                          if (e.target.checked) {
                            newSelected.add(table.name);
                          } else {
                            newSelected.delete(table.name);
                          }
                          setSelectedItems(newSelected);
                        }}
                        className="rounded border-slate-600 bg-slate-800 text-cyan-500 focus:ring-cyan-500/40"
                      />
                      <h3 className="text-lg font-semibold text-white">{table.name}</h3>
                    </div>
                    <span className="rounded-full bg-slate-700 px-2 py-1 text-xs text-slate-300">
                      {table.columns.length} columns
                    </span>
                  </div>

                  {/* Business Description */}
                  <div className="mt-4">
                    <label className="block text-sm font-medium text-slate-300">
                      Business Description
                    </label>
                    <textarea
                      defaultValue={table.businessDescription}
                      placeholder="Describe what this table represents in business terms..."
                      className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-cyan-500 focus:outline-none"
                      rows={2}
                    />
                  </div>

                  {/* Columns */}
                  <div className="mt-4">
                    <h4 className="text-sm font-medium text-slate-300">Columns</h4>
                    <div className="mt-2 space-y-2">
                      {table.columns.slice(0, 3).map((column) => (
                        <div key={column.name} className="flex items-center gap-3 text-sm">
                          <span className="font-mono text-cyan-400">{column.name}</span>
                          <span className="text-slate-500">{column.type}</span>
                          <span className="flex-1 text-slate-300">{column.description}</span>
                        </div>
                      ))}
                      {table.columns.length > 3 && (
                        <div className="text-xs text-slate-500">
                          +{table.columns.length - 3} more columns
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Business Rules */}
                  <div className="mt-4">
                    <h4 className="text-sm font-medium text-slate-300">Business Rules</h4>
                    <div className="mt-2 space-y-1">
                      {table.businessRules?.map((rule, index) => (
                        <div key={index} className="flex items-center gap-2 text-sm text-slate-400">
                          <span>•</span>
                          <span>{rule}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Action Button */}
                  <button
                    onClick={() => handleSchemaUpdate(table.name, {
                      businessDescription: table.businessDescription,
                      businessRules: table.businessRules
                    })}
                    className="mt-4 rounded-lg bg-cyan-600 px-4 py-2 text-sm font-medium text-white hover:bg-cyan-500"
                  >
                    Update Knowledge
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Relationship Management Tab */}
        {activeTab === "relationships" && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-semibold text-white">Relationship Management</h2>
              <button
                onClick={() => refetchGraph()}
                className="rounded-lg border border-slate-600 px-4 py-2 text-sm font-medium text-slate-300 hover:bg-slate-800"
              >
                🔄 Refresh Graph
              </button>
            </div>

            {/* Graph Visualization */}
            <div className="h-96 rounded-xl border border-slate-800 bg-slate-900/50">
              {graphLoading ? (
                <div className="flex h-full items-center justify-center">
                  <div className="text-slate-400">Loading graph visualization...</div>
                </div>
              ) : graphData ? (
                <KnowledgeGraphVisualization
                  nodes={graphData.nodes}
                  edges={graphData.edges}
                  layoutHints={graphData.layoutHints}
                  onNodeSelect={(nodeId) => console.log("Selected node:", nodeId)}
                  onEdgeSelect={(edgeId) => console.log("Selected edge:", edgeId)}
                  onRelationshipCreate={(source, target) => 
                    relationshipManager.createRelationship({
                      sourceNodeId: source,
                      targetNodeId: target,
                      relationshipType: "RELATED_TO",
                      confidenceScore: 0.8
                    })
                  }
                />
              ) : (
                <div className="flex h-full items-center justify-center">
                  <div className="text-slate-400">No graph data available</div>
                </div>
              )}
            </div>

            {/* Relationship Editor */}
            <RelationshipEditor
              tables={mockTables}
              onRelationshipCreate={(relationship) =>
                relationshipManager.createRelationship(relationship)
              }
              onRelationshipUpdate={(id, updates) =>
                relationshipManager.confirmRelationship(id, { confidenceScore: 1.0 })
              }
            />
          </div>
        )}

        {/* Query Feedback Tab */}
        {activeTab === "feedback" && (
          <div className="space-y-6">
            <h2 className="text-xl font-semibold text-white">Query Feedback</h2>
            
            <div className="grid gap-4">
              {filteredQueries.map((query) => (
                <div
                  key={query.id}
                  className="rounded-xl border border-slate-800 bg-slate-900/50 p-6"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <h3 className="font-semibold text-white">{query.query}</h3>
                      <pre className="mt-2 rounded-lg bg-slate-800 p-3 text-sm text-slate-300">
                        {query.sql}
                      </pre>
                    </div>
                    <div className="ml-4 text-right">
                      <div className="text-sm text-slate-400">
                        {new Date(query.timestamp).toLocaleDateString()}
                      </div>
                      {query.rating && (
                        <div className="mt-1 flex items-center gap-1">
                          {Array.from({ length: 5 }, (_, i) => (
                            <span
                              key={i}
                              className={i < query.rating! ? "text-yellow-400" : "text-slate-600"}
                            >
                              ⭐
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                  
                  {query.feedback && (
                    <div className="mt-4 rounded-lg bg-slate-800/50 p-3 text-sm text-slate-300">
                      {query.feedback}
                    </div>
                  )}

                  <div className="mt-4 flex gap-2">
                    <button
                      onClick={() => handleQueryFeedback({
                        queryId: query.id,
                        originalQuery: query.query,
                        rating: 5,
                        feedbackType: "helpful",
                        comments: "This query was very helpful"
                      })}
                      className="rounded-lg bg-green-600 px-3 py-1 text-sm font-medium text-white hover:bg-green-500"
                    >
                      👍 Helpful
                    </button>
                    <button
                      onClick={() => handleQueryFeedback({
                        queryId: query.id,
                        originalQuery: query.query,
                        rating: 2,
                        feedbackType: "incorrect",
                        comments: "This query needs correction"
                      })}
                      className="rounded-lg bg-red-600 px-3 py-1 text-sm font-medium text-white hover:bg-red-500"
                    >
                      👎 Incorrect
                    </button>
                    <button className="rounded-lg border border-slate-600 px-3 py-1 text-sm font-medium text-slate-300 hover:bg-slate-800">
                      ✏️ Suggest Edit
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Business Rules Tab */}
        {activeTab === "rules" && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-semibold text-white">Business Rules</h2>
              <button className="rounded-lg bg-cyan-600 px-4 py-2 text-sm font-medium text-white hover:bg-cyan-500">
                + Add Rule
              </button>
            </div>

            {/* Synonym Teaching */}
            <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-6">
              <h3 className="text-lg font-semibold text-white">Synonyms & Aliases</h3>
              <p className="mt-1 text-sm text-slate-400">
                Teach the AI about different ways to refer to the same concepts
              </p>
              
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-sm font-medium text-slate-300">
                    Canonical Term
                  </label>
                  <input
                    type="text"
                    placeholder="e.g., customer"
                    className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-cyan-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-300">
                    Synonyms (comma-separated)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g., client, user, buyer"
                    className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-cyan-500 focus:outline-none"
                  />
                </div>
              </div>
              
              <button
                onClick={() => handleSynonymTeaching({
                  canonicalTerm: "customer",
                  synonyms: ["client", "user", "buyer"],
                  context: "Sales and customer management"
                })}
                className="mt-4 rounded-lg bg-cyan-600 px-4 py-2 text-sm font-medium text-white hover:bg-cyan-500"
              >
                Teach Synonym
              </button>
            </div>

            {/* Business Rule Definition */}
            <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-6">
              <h3 className="text-lg font-semibold text-white">Business Logic Rules</h3>
              <p className="mt-1 text-sm text-slate-400">
                Define validation, calculation, and constraint rules
              </p>
              
              <div className="mt-4 space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-300">
                    Rule Name
                  </label>
                  <input
                    type="text"
                    placeholder="e.g., Order Validation"
                    className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-cyan-500 focus:outline-none"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-slate-300">
                    Rule Type
                  </label>
                  <select className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white focus:border-cyan-500 focus:outline-none">
                    <option value="validation">Validation</option>
                    <option value="calculation">Calculation</option>
                    <option value="constraint">Constraint</option>
                  </select>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-slate-300">
                    Description
                  </label>
                  <textarea
                    placeholder="Describe the business rule..."
                    className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-cyan-500 focus:outline-none"
                    rows={3}
                  />
                </div>
              </div>
              
              <button
                onClick={() => handleBusinessRuleTeaching({
                  ruleName: "Order Validation",
                  description: "Orders must have a positive total amount and valid customer",
                  ruleType: "validation",
                  appliesTo: "orders table"
                })}
                className="mt-4 rounded-lg bg-cyan-600 px-4 py-2 text-sm font-medium text-white hover:bg-cyan-500"
              >
                Save Rule
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Export/Import Panel */}
      <div className="border-t border-slate-800 bg-slate-900/30 px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="text-sm text-slate-400">
            Last updated: {new Date().toLocaleString()}
          </div>
          <div className="flex gap-2">
            <button className="rounded-lg border border-slate-600 px-4 py-2 text-sm font-medium text-slate-300 hover:bg-slate-800">
              📤 Export Knowledge
            </button>
            <button className="rounded-lg border border-slate-600 px-4 py-2 text-sm font-medium text-slate-300 hover:bg-slate-800">
              📥 Import Knowledge
            </button>
            <button className="rounded-lg bg-cyan-600 px-4 py-2 text-sm font-medium text-white hover:bg-cyan-500">
              💾 Save All Changes
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};