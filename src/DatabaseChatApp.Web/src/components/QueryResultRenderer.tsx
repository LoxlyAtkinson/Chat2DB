import React, { useState, useMemo, useCallback } from "react";
import { DataVisualization } from "./DataVisualization";

interface QueryResult {
  columns: string[];
  data: any[];
  executionTime?: number;
  rowCount?: number;
  query?: string;
  error?: string;
}

interface QueryResultRendererProps {
  result: QueryResult;
  className?: string;
  defaultView?: ViewType;
  showViewSelector?: boolean;
  maxRowsPreview?: number;
  onExport?: (format: ExportFormat, viewType: ViewType) => void;
}

type ViewType = "table" | "chart" | "raw" | "summary";
type ExportFormat = "csv" | "json" | "excel" | "sql";

interface ViewRecommendation {
  viewType: ViewType;
  confidence: number;
  reason: string;
  icon: string;
}

const detectOptimalView = (columns: string[], data: any[]): ViewRecommendation[] => {
  if (!data.length || !columns.length) {
    return [
      { viewType: "raw", confidence: 1.0, reason: "No data to analyze", icon: "📄" }
    ];
  }

  const recommendations: ViewRecommendation[] = [];
  
  // Analyze data characteristics
  const numericColumns = columns.filter(col => 
    data.every(row => row[col] === null || row[col] === undefined || !isNaN(Number(row[col])))
  );
  
  const categoricalColumns = columns.filter(col => 
    !numericColumns.includes(col) && 
    new Set(data.map(row => row[col])).size < data.length * 0.5
  );

  const dateColumns = columns.filter(col =>
    data.some(row => {
      const value = row[col];
      return value && !isNaN(Date.parse(String(value)));
    })
  );

  const rowCount = data.length;
  const columnCount = columns.length;

  // Table view - always available as fallback
  recommendations.push({
    viewType: "table",
    confidence: 0.7,
    reason: "Standard tabular display",
    icon: "📊"
  });

  // Chart view - good for numeric data with patterns
  if (numericColumns.length > 0 && (categoricalColumns.length > 0 || dateColumns.length > 0)) {
    let chartConfidence = 0.8;
    let chartReason = "Data contains numeric values suitable for visualization";
    
    if (dateColumns.length > 0) {
      chartConfidence = 0.9;
      chartReason = "Time-series data detected - excellent for charts";
    } else if (categoricalColumns.length > 0 && numericColumns.length >= 1) {
      chartConfidence = 0.85;
      chartReason = "Categorical data with metrics - great for charts";
    }

    recommendations.push({
      viewType: "chart",
      confidence: chartConfidence,
      reason: chartReason,
      icon: "📈"
    });
  }

  // Summary view - good for large datasets or when analysis is needed
  if (rowCount > 100 || numericColumns.length > 2) {
    let summaryConfidence = 0.6;
    let summaryReason = "Basic statistical overview";
    
    if (rowCount > 1000) {
      summaryConfidence = 0.8;
      summaryReason = "Large dataset - summary provides quick insights";
    } else if (numericColumns.length > 5) {
      summaryConfidence = 0.75;
      summaryReason = "Multiple numeric columns - summary helpful for analysis";
    }

    recommendations.push({
      viewType: "summary",
      confidence: summaryConfidence,
      reason: summaryReason,
      icon: "📋"
    });
  }

  // Raw view - good for debugging or detailed inspection
  recommendations.push({
    viewType: "raw",
    confidence: rowCount < 50 ? 0.6 : 0.4,
    reason: rowCount < 50 ? "Small dataset - raw view manageable" : "Raw JSON structure for debugging",
    icon: "🔍"
  });

  return recommendations.sort((a, b) => b.confidence - a.confidence);
};

const calculateSummaryStatistics = (columns: string[], data: any[]) => {
  const stats: Record<string, any> = {};
  
  columns.forEach(column => {
    const values = data.map(row => row[column]).filter(val => val !== null && val !== undefined);
    const numericValues = values.filter(val => !isNaN(Number(val))).map(Number);
    
    stats[column] = {
      totalCount: data.length,
      nonNullCount: values.length,
      nullCount: data.length - values.length,
      uniqueCount: new Set(values).size,
      dataType: numericValues.length === values.length ? "numeric" : "text",
    };

    if (numericValues.length > 0) {
      const sorted = numericValues.sort((a, b) => a - b);
      const sum = sorted.reduce((acc, val) => acc + val, 0);
      
      stats[column] = {
        ...stats[column],
        min: sorted[0],
        max: sorted[sorted.length - 1],
        mean: Number((sum / sorted.length).toFixed(2)),
        median: sorted.length % 2 === 0 
          ? (sorted[sorted.length / 2 - 1] + sorted[sorted.length / 2]) / 2
          : sorted[Math.floor(sorted.length / 2)],
        sum: sum,
      };
    } else if (values.length > 0) {
      // Text analysis
      const lengths = values.map(val => String(val).length);
      stats[column] = {
        ...stats[column],
        avgLength: Number((lengths.reduce((acc, len) => acc + len, 0) / lengths.length).toFixed(1)),
        minLength: Math.min(...lengths),
        maxLength: Math.max(...lengths),
        topValues: Object.entries(
          values.reduce((acc, val) => {
            acc[val] = (acc[val] || 0) + 1;
            return acc;
          }, {} as Record<string, number>)
        )
          .sort(([,a], [,b]) => b - a)
          .slice(0, 5)
          .map(([value, count]) => ({ value, count })),
      };
    }
  });

  return stats;
};

const formatExecutionTime = (timeMs?: number): string => {
  if (!timeMs) return "N/A";
  if (timeMs < 1000) return `${timeMs}ms`;
  if (timeMs < 60000) return `${(timeMs / 1000).toFixed(1)}s`;
  return `${(timeMs / 60000).toFixed(1)}m`;
};

export const QueryResultRenderer: React.FC<QueryResultRendererProps> = ({
  result,
  className = "",
  defaultView,
  showViewSelector = true,
  maxRowsPreview = 1000,
  onExport,
}) => {
  const { columns, data, executionTime, rowCount, query, error } = result;
  
  const recommendations = useMemo(() => detectOptimalView(columns, data), [columns, data]);
  const optimalView = defaultView || recommendations[0]?.viewType || "table";
  
  const [activeView, setActiveView] = useState<ViewType>(optimalView);
  const [showRecommendations, setShowRecommendations] = useState(false);
  
  const summaryStats = useMemo(() => calculateSummaryStatistics(columns, data), [columns, data]);
  
  const limitedData = useMemo(() => {
    if (activeView === "table" && data.length > maxRowsPreview) {
      return data.slice(0, maxRowsPreview);
    }
    return data;
  }, [data, activeView, maxRowsPreview]);

  const handleExport = useCallback((format: ExportFormat) => {
    const dataToExport = activeView === "table" ? limitedData : data;
    
    switch (format) {
      case "csv":
        const csvContent = [
          columns.join(","),
          ...dataToExport.map(row => 
            columns.map(col => `"${String(row[col] || "").replace(/"/g, '""')}"`).join(",")
          )
        ].join("\n");
        
        const csvBlob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
        const csvUrl = URL.createObjectURL(csvBlob);
        const csvLink = document.createElement("a");
        csvLink.href = csvUrl;
        csvLink.download = `query-result-${Date.now()}.csv`;
        csvLink.click();
        URL.revokeObjectURL(csvUrl);
        break;
        
      case "json":
        const jsonContent = JSON.stringify({
          metadata: {
            columns,
            rowCount: dataToExport.length,
            executionTime,
            exportedAt: new Date().toISOString(),
            query,
          },
          data: dataToExport
        }, null, 2);
        
        const jsonBlob = new Blob([jsonContent], { type: "application/json" });
        const jsonUrl = URL.createObjectURL(jsonBlob);
        const jsonLink = document.createElement("a");
        jsonLink.href = jsonUrl;
        jsonLink.download = `query-result-${Date.now()}.json`;
        jsonLink.click();
        URL.revokeObjectURL(jsonUrl);
        break;
        
      case "excel":
        // Excel export would require a library like xlsx
        console.log("Excel export not yet implemented");
        break;
        
      case "sql":
        if (data.length > 0) {
          const tableName = "query_result";
          const sqlInserts = dataToExport.map(row => {
            const values = columns.map(col => {
              const value = row[col];
              if (value === null || value === undefined) return "NULL";
              if (typeof value === "string") return `'${value.replace(/'/g, "''")}'`;
              return String(value);
            }).join(", ");
            return `INSERT INTO ${tableName} (${columns.join(", ")}) VALUES (${values});`;
          });
          
          const sqlContent = [
            `-- Query Result Export (${dataToExport.length} rows)`,
            `-- Generated on ${new Date().toISOString()}`,
            query ? `-- Original Query: ${query}` : "",
            "",
            `CREATE TABLE ${tableName} (`,
            columns.map(col => `  ${col} TEXT`).join(",\n"),
            ");",
            "",
            ...sqlInserts
          ].join("\n");
          
          const sqlBlob = new Blob([sqlContent], { type: "text/sql" });
          const sqlUrl = URL.createObjectURL(sqlBlob);
          const sqlLink = document.createElement("a");
          sqlLink.href = sqlUrl;
          sqlLink.download = `query-result-${Date.now()}.sql`;
          sqlLink.click();
          URL.revokeObjectURL(sqlUrl);
        }
        break;
    }
    
    onExport?.(format, activeView);
  }, [columns, limitedData, data, activeView, executionTime, query, onExport]);

  if (error) {
    return (
      <div className={`rounded-lg border border-red-300 bg-red-50 p-4 ${className}`}>
        <div className="flex items-center gap-2 text-red-800">
          <span className="text-lg">❌</span>
          <span className="font-semibold">Query Error</span>
        </div>
        <pre className="mt-2 text-sm text-red-700 whitespace-pre-wrap">{error}</pre>
      </div>
    );
  }

  if (!data.length || !columns.length) {
    return (
      <div className={`rounded-lg border border-slate-200 bg-slate-50 p-8 text-center ${className}`}>
        <div className="text-4xl mb-2">📭</div>
        <div className="text-lg font-medium text-slate-700">No Results</div>
        <div className="text-sm text-slate-500 mt-1">
          The query executed successfully but returned no data
        </div>
      </div>
    );
  }

  const views = [
    { id: "table" as ViewType, label: "Table", icon: "📊", description: "Tabular data view" },
    { id: "chart" as ViewType, label: "Chart", icon: "📈", description: "Visual chart representation" },
    { id: "summary" as ViewType, label: "Summary", icon: "📋", description: "Statistical overview" },
    { id: "raw" as ViewType, label: "Raw", icon: "🔍", description: "Raw JSON data" },
  ];

  return (
    <div className={`rounded-lg border border-slate-200 bg-white shadow-sm ${className}`}>
      {/* Header with metadata and controls */}
      <div className="border-b border-slate-200 p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <span className="text-lg">✅</span>
              <span className="font-semibold text-slate-800">
                {rowCount || data.length} row{(rowCount || data.length) !== 1 ? "s" : ""}
              </span>
            </div>
            <div className="text-sm text-slate-500">
              Executed in {formatExecutionTime(executionTime)}
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* View recommendations */}
            {showViewSelector && (
              <div className="relative">
                <button
                  onClick={() => setShowRecommendations(!showRecommendations)}
                  className="flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-2 text-sm hover:bg-slate-50"
                >
                  💡 Smart Views
                </button>
                
                {showRecommendations && (
                  <div className="absolute right-0 top-full mt-1 z-10 w-64 rounded-lg border border-slate-200 bg-white shadow-lg">
                    <div className="p-3">
                      <div className="text-xs font-semibold text-slate-600 mb-2">Recommended Views</div>
                      {recommendations.slice(0, 3).map(rec => (
                        <button
                          key={rec.viewType}
                          onClick={() => {
                            setActiveView(rec.viewType);
                            setShowRecommendations(false);
                          }}
                          className="flex w-full items-center gap-2 rounded p-2 text-left hover:bg-slate-50"
                        >
                          <span>{rec.icon}</span>
                          <div className="flex-1">
                            <div className="text-sm font-medium capitalize">{rec.viewType}</div>
                            <div className="text-xs text-slate-500">{rec.reason}</div>
                          </div>
                          <div className="text-xs text-slate-400">
                            {Math.round(rec.confidence * 100)}%
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Export dropdown */}
            <div className="relative group">
              <button className="flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-2 text-sm hover:bg-slate-50">
                💾 Export
              </button>
              <div className="absolute right-0 top-full mt-1 bg-white border border-slate-200 rounded-lg shadow-lg opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-10">
                <button
                  onClick={() => handleExport("csv")}
                  className="block w-full px-4 py-2 text-left text-sm hover:bg-slate-50"
                >
                  📄 CSV
                </button>
                <button
                  onClick={() => handleExport("json")}
                  className="block w-full px-4 py-2 text-left text-sm hover:bg-slate-50"
                >
                  🔧 JSON
                </button>
                <button
                  onClick={() => handleExport("excel")}
                  className="block w-full px-4 py-2 text-left text-sm hover:bg-slate-50"
                >
                  📊 Excel
                </button>
                <button
                  onClick={() => handleExport("sql")}
                  className="block w-full px-4 py-2 text-left text-sm hover:bg-slate-50"
                >
                  🗄️ SQL
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* View tabs */}
        {showViewSelector && (
          <div className="flex mt-3 border-b border-slate-100">
            {views.map(view => (
              <button
                key={view.id}
                onClick={() => setActiveView(view.id)}
                className={`flex items-center gap-2 px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
                  activeView === view.id
                    ? "border-cyan-500 text-cyan-600"
                    : "border-transparent text-slate-600 hover:text-slate-800"
                }`}
                title={view.description}
              >
                <span>{view.icon}</span>
                <span>{view.label}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Content area */}
      <div className="p-4">
        {activeView === "table" && (
          <div>
            <DataVisualization
              data={limitedData}
              columns={columns}
              preferredChartType="table"
              autoDetectChartType={false}
              showControls={false}
              height={Math.min(600, Math.max(200, limitedData.length * 40 + 100))}
            />
            {data.length > maxRowsPreview && (
              <div className="mt-3 text-center text-sm text-slate-500">
                Showing first {maxRowsPreview} of {data.length} rows
              </div>
            )}
          </div>
        )}

        {activeView === "chart" && (
          <DataVisualization
            data={data}
            columns={columns}
            autoDetectChartType={true}
            showControls={true}
            height={500}
            onExport={(format, chartType) => onExport?.(format as ExportFormat, "chart")}
          />
        )}

        {activeView === "summary" && (
          <div className="space-y-6">
            {/* Overall statistics */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="rounded-lg bg-blue-50 border border-blue-200 p-4">
                <div className="text-2xl font-bold text-blue-700">{data.length}</div>
                <div className="text-sm text-blue-600">Total Rows</div>
              </div>
              <div className="rounded-lg bg-green-50 border border-green-200 p-4">
                <div className="text-2xl font-bold text-green-700">{columns.length}</div>
                <div className="text-sm text-green-600">Columns</div>
              </div>
              <div className="rounded-lg bg-purple-50 border border-purple-200 p-4">
                <div className="text-2xl font-bold text-purple-700">
                  {Object.values(summaryStats).filter(stat => stat.dataType === "numeric").length}
                </div>
                <div className="text-sm text-purple-600">Numeric Columns</div>
              </div>
              <div className="rounded-lg bg-yellow-50 border border-yellow-200 p-4">
                <div className="text-2xl font-bold text-yellow-700">{formatExecutionTime(executionTime)}</div>
                <div className="text-sm text-yellow-600">Execution Time</div>
              </div>
            </div>

            {/* Column statistics */}
            <div>
              <h3 className="text-lg font-semibold text-slate-800 mb-4">Column Analysis</h3>
              <div className="grid gap-4 md:grid-cols-2">
                {Object.entries(summaryStats).map(([column, stats]) => (
                  <div key={column} className="rounded-lg border border-slate-200 p-4">
                    <h4 className="font-semibold text-slate-800 mb-2">{column}</h4>
                    <div className="space-y-1 text-sm text-slate-600">
                      <div className="flex justify-between">
                        <span>Type:</span>
                        <span className={`font-medium ${stats.dataType === "numeric" ? "text-blue-600" : "text-green-600"}`}>
                          {stats.dataType}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span>Non-null:</span>
                        <span>{stats.nonNullCount} / {stats.totalCount}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Unique:</span>
                        <span>{stats.uniqueCount}</span>
                      </div>
                      
                      {stats.dataType === "numeric" && (
                        <>
                          <div className="flex justify-between">
                            <span>Range:</span>
                            <span>{stats.min} - {stats.max}</span>
                          </div>
                          <div className="flex justify-between">
                            <span>Mean:</span>
                            <span>{stats.mean}</span>
                          </div>
                          <div className="flex justify-between">
                            <span>Median:</span>
                            <span>{stats.median}</span>
                          </div>
                        </>
                      )}
                      
                      {stats.dataType === "text" && stats.topValues && (
                        <div>
                          <div className="text-xs text-slate-500 mt-2 mb-1">Top values:</div>
                          {stats.topValues.slice(0, 3).map((item: any, idx: number) => (
                            <div key={idx} className="flex justify-between text-xs">
                              <span className="truncate mr-2">{item.value}</span>
                              <span>{item.count}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {activeView === "raw" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-slate-800">Raw Data Structure</h3>
              <div className="text-sm text-slate-500">
                {data.length} record{data.length !== 1 ? "s" : ""}
              </div>
            </div>
            
            <pre className="bg-slate-900 text-slate-100 rounded-lg p-4 overflow-auto max-h-96 text-sm">
              {JSON.stringify({ columns, data: data.slice(0, 50) }, null, 2)}
            </pre>
            
            {data.length > 50 && (
              <div className="text-center text-sm text-slate-500">
                Showing first 50 records. Use JSON export for complete data.
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};