import React, { useMemo, useState, useCallback } from "react";
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  ScatterChart,
  Scatter,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";

interface DataVisualizationProps {
  data: any[];
  columns: string[];
  className?: string;
  autoDetectChartType?: boolean;
  preferredChartType?: ChartType;
  onExport?: (format: ExportFormat, chartType: ChartType) => void;
  showControls?: boolean;
  height?: number;
}

type ChartType = "bar" | "line" | "pie" | "scatter" | "area" | "table";
type ExportFormat = "csv" | "json" | "png" | "svg";

interface ChartConfig {
  xAxis?: string;
  yAxis?: string[];
  colorBy?: string;
  aggregation?: "sum" | "avg" | "count" | "min" | "max";
  groupBy?: string;
}

interface DataStatistics {
  mean?: number;
  median?: number;
  stdDev?: number;
  min?: number;
  max?: number;
  nullCount: number;
  uniqueCount: number;
  quartiles?: [number, number, number];
}

const CHART_COLORS = [
  "#3b82f6", "#ef4444", "#10b981", "#f59e0b", "#8b5cf6",
  "#06b6d4", "#84cc16", "#f97316", "#ec4899", "#6366f1"
];

const detectChartType = (data: any[], columns: string[]): ChartType => {
  if (!data.length || !columns.length) return "table";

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

  // Time series data
  if (dateColumns.length > 0 && numericColumns.length > 0) {
    return "line";
  }

  // Categorical data with numeric values
  if (categoricalColumns.length > 0 && numericColumns.length > 0) {
    const uniqueCategories = new Set(data.map(row => row[categoricalColumns[0]])).size;
    
    // Pie chart for small number of categories with single metric
    if (uniqueCategories <= 10 && numericColumns.length === 1) {
      return "pie";
    }
    
    // Bar chart for categorical comparisons
    return "bar";
  }

  // Two numeric columns - scatter plot
  if (numericColumns.length >= 2) {
    return "scatter";
  }

  // Default to table for complex data
  return "table";
};

const calculateStatistics = (data: any[], column: string): DataStatistics => {
  const values = data
    .map(row => row[column])
    .filter(val => val !== null && val !== undefined && !isNaN(Number(val)))
    .map(Number)
    .sort((a, b) => a - b);

  if (values.length === 0) {
    return { nullCount: data.length - values.length, uniqueCount: 0 };
  }

  const mean = values.reduce((sum, val) => sum + val, 0) / values.length;
  const median = values.length % 2 === 0 
    ? (values[values.length / 2 - 1] + values[values.length / 2]) / 2
    : values[Math.floor(values.length / 2)];
  
  const variance = values.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / values.length;
  const stdDev = Math.sqrt(variance);
  
  const q1 = values[Math.floor(values.length * 0.25)];
  const q3 = values[Math.floor(values.length * 0.75)];

  return {
    mean: Number(mean.toFixed(2)),
    median: Number(median.toFixed(2)),
    stdDev: Number(stdDev.toFixed(2)),
    min: values[0],
    max: values[values.length - 1],
    nullCount: data.length - values.length,
    uniqueCount: new Set(values).size,
    quartiles: [q1, median, q3]
  };
};

const prepareChartData = (data: any[], config: ChartConfig): any[] => {
  if (!config.xAxis) return data;

  if (config.groupBy && config.aggregation) {
    const grouped = data.reduce((acc, row) => {
      const key = row[config.groupBy!];
      if (!acc[key]) acc[key] = [];
      acc[key].push(row);
      return acc;
    }, {} as Record<string, any[]>);

    return Object.entries(grouped).map(([key, rows]) => {
      const result: any = { [config.groupBy!]: key };
      
      config.yAxis?.forEach(col => {
        const values = rows.map(row => Number(row[col])).filter(val => !isNaN(val));
        switch (config.aggregation) {
          case "sum":
            result[col] = values.reduce((sum, val) => sum + val, 0);
            break;
          case "avg":
            result[col] = values.length > 0 ? values.reduce((sum, val) => sum + val, 0) / values.length : 0;
            break;
          case "count":
            result[col] = values.length;
            break;
          case "min":
            result[col] = values.length > 0 ? Math.min(...values) : 0;
            break;
          case "max":
            result[col] = values.length > 0 ? Math.max(...values) : 0;
            break;
        }
      });
      
      return result;
    });
  }

  return data;
};

const formatValue = (value: any): string => {
  if (value === null || value === undefined) return "N/A";
  if (typeof value === "number") {
    if (value > 1000000) return `${(value / 1000000).toFixed(1)}M`;
    if (value > 1000) return `${(value / 1000).toFixed(1)}K`;
    return value.toLocaleString();
  }
  return String(value);
};

export const DataVisualization: React.FC<DataVisualizationProps> = ({
  data,
  columns,
  className = "",
  autoDetectChartType = true,
  preferredChartType,
  onExport,
  showControls = true,
  height = 400,
}) => {
  const [currentChartType, setCurrentChartType] = useState<ChartType>(
    preferredChartType || (autoDetectChartType ? detectChartType(data, columns) : "table")
  );
  
  const [chartConfig, setChartConfig] = useState<ChartConfig>(() => {
    const numericColumns = columns.filter(col => 
      data.every(row => row[col] === null || row[col] === undefined || !isNaN(Number(row[col])))
    );
    const categoricalColumns = columns.filter(col => !numericColumns.includes(col));
    
    return {
      xAxis: categoricalColumns[0] || columns[0],
      yAxis: numericColumns.slice(0, 3),
      aggregation: "sum",
      groupBy: categoricalColumns[0],
    };
  });

  const [showStatistics, setShowStatistics] = useState(false);
  const [selectedColumns, setSelectedColumns] = useState<string[]>(columns.slice(0, 10));
  const [sortConfig, setSortConfig] = useState<{ column: string; direction: "asc" | "desc" } | null>(null);
  const [filterText, setFilterText] = useState("");

  // Memoized calculations
  const processedData = useMemo(() => prepareChartData(data, chartConfig), [data, chartConfig]);
  
  const statistics = useMemo(() => {
    return columns.reduce((acc, col) => {
      acc[col] = calculateStatistics(data, col);
      return acc;
    }, {} as Record<string, DataStatistics>);
  }, [data, columns]);

  const filteredData = useMemo(() => {
    if (!filterText) return data;
    
    return data.filter(row =>
      Object.values(row).some(value =>
        String(value).toLowerCase().includes(filterText.toLowerCase())
      )
    );
  }, [data, filterText]);

  const sortedData = useMemo(() => {
    if (!sortConfig) return filteredData;
    
    return [...filteredData].sort((a, b) => {
      const aVal = a[sortConfig.column];
      const bVal = b[sortConfig.column];
      
      if (aVal === bVal) return 0;
      
      const comparison = aVal < bVal ? -1 : 1;
      return sortConfig.direction === "desc" ? -comparison : comparison;
    });
  }, [filteredData, sortConfig]);

  // Export functions
  const exportData = useCallback((format: ExportFormat) => {
    const dataToExport = currentChartType === "table" ? sortedData : processedData;
    
    switch (format) {
      case "csv":
        const csvContent = [
          columns.join(","),
          ...dataToExport.map(row => 
            columns.map(col => `"${String(row[col] || "")}"`).join(",")
          )
        ].join("\n");
        
        const csvBlob = new Blob([csvContent], { type: "text/csv" });
        const csvUrl = URL.createObjectURL(csvBlob);
        const csvLink = document.createElement("a");
        csvLink.href = csvUrl;
        csvLink.download = `data-${currentChartType}-${Date.now()}.csv`;
        csvLink.click();
        URL.revokeObjectURL(csvUrl);
        break;
        
      case "json":
        const jsonContent = JSON.stringify(dataToExport, null, 2);
        const jsonBlob = new Blob([jsonContent], { type: "application/json" });
        const jsonUrl = URL.createObjectURL(jsonBlob);
        const jsonLink = document.createElement("a");
        jsonLink.href = jsonUrl;
        jsonLink.download = `data-${currentChartType}-${Date.now()}.json`;
        jsonLink.click();
        URL.revokeObjectURL(jsonUrl);
        break;
        
      case "png":
      case "svg":
        // Chart export would be implemented with html2canvas or similar
        console.log(`${format.toUpperCase()} export not yet implemented`);
        break;
    }
    
    onExport?.(format, currentChartType);
  }, [currentChartType, sortedData, processedData, columns, onExport]);

  // Chart components
  const renderBarChart = () => (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={processedData} margin={{ top: 20, right: 30, left: 20, bottom: 60 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
        <XAxis 
          dataKey={chartConfig.xAxis} 
          stroke="#64748b"
          angle={-45}
          textAnchor="end"
          height={80}
        />
        <YAxis stroke="#64748b" tickFormatter={formatValue} />
        <Tooltip 
          contentStyle={{ 
            backgroundColor: "white", 
            border: "1px solid #e2e8f0",
            borderRadius: "6px"
          }}
          formatter={(value: any) => [formatValue(value), ""]}
        />
        <Legend />
        {chartConfig.yAxis?.map((col, index) => (
          <Bar 
            key={col} 
            dataKey={col} 
            fill={CHART_COLORS[index % CHART_COLORS.length]}
            radius={[2, 2, 0, 0]}
          />
        ))}
      </BarChart>
    </ResponsiveContainer>
  );

  const renderLineChart = () => (
    <ResponsiveContainer width="100%" height={height}>
      <LineChart data={processedData} margin={{ top: 20, right: 30, left: 20, bottom: 60 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
        <XAxis 
          dataKey={chartConfig.xAxis} 
          stroke="#64748b"
          angle={-45}
          textAnchor="end"
          height={80}
        />
        <YAxis stroke="#64748b" tickFormatter={formatValue} />
        <Tooltip 
          contentStyle={{ 
            backgroundColor: "white", 
            border: "1px solid #e2e8f0",
            borderRadius: "6px"
          }}
          formatter={(value: any) => [formatValue(value), ""]}
        />
        <Legend />
        {chartConfig.yAxis?.map((col, index) => (
          <Line 
            key={col} 
            type="monotone" 
            dataKey={col} 
            stroke={CHART_COLORS[index % CHART_COLORS.length]}
            strokeWidth={2}
            dot={{ r: 4 }}
            activeDot={{ r: 6 }}
          />
        ))}
      </LineChart>
    </ResponsiveContainer>
  );

  const renderPieChart = () => {
    const pieData = processedData.slice(0, 10).map((item, index) => ({
      name: item[chartConfig.xAxis!],
      value: item[chartConfig.yAxis?.[0]!] || 0,
      fill: CHART_COLORS[index % CHART_COLORS.length]
    }));

    return (
      <ResponsiveContainer width="100%" height={height}>
        <PieChart>
          <Pie
            data={pieData}
            cx="50%"
            cy="50%"
            outerRadius={Math.min(height * 0.35, 150)}
            dataKey="value"
            label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(1)}%`}
            labelLine={false}
          >
            {pieData.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={entry.fill} />
            ))}
          </Pie>
          <Tooltip formatter={(value: any) => formatValue(value)} />
        </PieChart>
      </ResponsiveContainer>
    );
  };

  const renderScatterChart = () => (
    <ResponsiveContainer width="100%" height={height}>
      <ScatterChart data={processedData} margin={{ top: 20, right: 30, left: 20, bottom: 60 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
        <XAxis 
          type="number" 
          dataKey={chartConfig.yAxis?.[0]} 
          stroke="#64748b"
          tickFormatter={formatValue}
        />
        <YAxis 
          type="number" 
          dataKey={chartConfig.yAxis?.[1]} 
          stroke="#64748b"
          tickFormatter={formatValue}
        />
        <Tooltip 
          cursor={{ strokeDasharray: "3 3" }}
          contentStyle={{ 
            backgroundColor: "white", 
            border: "1px solid #e2e8f0",
            borderRadius: "6px"
          }}
          formatter={(value: any) => formatValue(value)}
        />
        <Scatter dataKey={chartConfig.yAxis?.[1]} fill={CHART_COLORS[0]} />
      </ScatterChart>
    </ResponsiveContainer>
  );

  const renderAreaChart = () => (
    <ResponsiveContainer width="100%" height={height}>
      <AreaChart data={processedData} margin={{ top: 20, right: 30, left: 20, bottom: 60 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
        <XAxis 
          dataKey={chartConfig.xAxis} 
          stroke="#64748b"
          angle={-45}
          textAnchor="end"
          height={80}
        />
        <YAxis stroke="#64748b" tickFormatter={formatValue} />
        <Tooltip 
          contentStyle={{ 
            backgroundColor: "white", 
            border: "1px solid #e2e8f0",
            borderRadius: "6px"
          }}
          formatter={(value: any) => [formatValue(value), ""]}
        />
        <Legend />
        {chartConfig.yAxis?.map((col, index) => (
          <Area 
            key={col} 
            type="monotone" 
            dataKey={col} 
            stackId="1"
            stroke={CHART_COLORS[index % CHART_COLORS.length]}
            fill={CHART_COLORS[index % CHART_COLORS.length]}
            fillOpacity={0.6}
          />
        ))}
      </AreaChart>
    </ResponsiveContainer>
  );

  const renderTable = () => (
    <div className="h-full overflow-auto">
      {/* Table Controls */}
      <div className="flex items-center gap-4 p-3 border-b border-slate-200 bg-slate-50">
        <input
          type="text"
          placeholder="Filter data..."
          value={filterText}
          onChange={(e) => setFilterText(e.target.value)}
          className="px-3 py-1 border border-slate-300 rounded text-sm focus:border-cyan-500 focus:outline-none"
        />
        <div className="text-sm text-slate-600">
          {sortedData.length.toLocaleString()} row{sortedData.length !== 1 ? "s" : ""}
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-slate-100 border-b border-slate-200">
            <tr>
              {selectedColumns.map(column => (
                <th
                  key={column}
                  className="px-3 py-2 text-left font-medium text-slate-700 cursor-pointer hover:bg-slate-200"
                  onClick={() => {
                    setSortConfig(prev => ({
                      column,
                      direction: prev?.column === column && prev.direction === "asc" ? "desc" : "asc"
                    }));
                  }}
                >
                  <div className="flex items-center gap-1">
                    {column}
                    {sortConfig?.column === column && (
                      <span className="text-cyan-600">
                        {sortConfig.direction === "asc" ? "↑" : "↓"}
                      </span>
                    )}
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {sortedData.slice(0, 1000).map((row, index) => (
              <tr key={index} className="border-b border-slate-100 hover:bg-slate-50">
                {selectedColumns.map(column => (
                  <td key={column} className="px-3 py-2 text-slate-700">
                    {formatValue(row[column])}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {sortedData.length > 1000 && (
        <div className="p-3 text-center text-sm text-slate-500 border-t border-slate-200">
          Showing first 1,000 rows of {sortedData.length.toLocaleString()} total
        </div>
      )}
    </div>
  );

  const renderChart = () => {
    switch (currentChartType) {
      case "bar": return renderBarChart();
      case "line": return renderLineChart();
      case "pie": return renderPieChart();
      case "scatter": return renderScatterChart();
      case "area": return renderAreaChart();
      case "table": return renderTable();
      default: return renderTable();
    }
  };

  return (
    <div className={`bg-white border border-slate-200 rounded-lg ${className}`}>
      {/* Controls */}
      {showControls && (
        <div className="border-b border-slate-200 p-4">
          <div className="flex flex-wrap items-center gap-4">
            {/* Chart Type Selector */}
            <div className="flex items-center gap-2">
              <label className="text-sm font-medium text-slate-700">Chart Type:</label>
              <select
                value={currentChartType}
                onChange={(e) => setCurrentChartType(e.target.value as ChartType)}
                className="px-3 py-1 border border-slate-300 rounded text-sm focus:border-cyan-500 focus:outline-none"
              >
                <option value="table">📊 Table</option>
                <option value="bar">📊 Bar Chart</option>
                <option value="line">📈 Line Chart</option>
                <option value="pie">🥧 Pie Chart</option>
                <option value="scatter">📉 Scatter Plot</option>
                <option value="area">📈 Area Chart</option>
              </select>
            </div>

            {/* Configuration Options */}
            {currentChartType !== "table" && (
              <>
                <div className="flex items-center gap-2">
                  <label className="text-sm font-medium text-slate-700">X-Axis:</label>
                  <select
                    value={chartConfig.xAxis || ""}
                    onChange={(e) => setChartConfig(prev => ({ ...prev, xAxis: e.target.value }))}
                    className="px-3 py-1 border border-slate-300 rounded text-sm focus:border-cyan-500 focus:outline-none"
                  >
                    {columns.map(col => (
                      <option key={col} value={col}>{col}</option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center gap-2">
                  <label className="text-sm font-medium text-slate-700">Y-Axis:</label>
                  <select
                    multiple
                    value={chartConfig.yAxis || []}
                    onChange={(e) => {
                      const selected = Array.from(e.target.selectedOptions, option => option.value);
                      setChartConfig(prev => ({ ...prev, yAxis: selected }));
                    }}
                    className="px-3 py-1 border border-slate-300 rounded text-sm focus:border-cyan-500 focus:outline-none"
                    size={3}
                  >
                    {columns.map(col => (
                      <option key={col} value={col}>{col}</option>
                    ))}
                  </select>
                </div>
              </>
            )}

            {/* Export Options */}
            <div className="flex items-center gap-2 ml-auto">
              <button
                onClick={() => setShowStatistics(!showStatistics)}
                className="px-3 py-1 text-sm border border-slate-300 rounded hover:bg-slate-50"
              >
                📊 Stats
              </button>
              
              <div className="relative group">
                <button className="px-3 py-1 text-sm border border-slate-300 rounded hover:bg-slate-50">
                  💾 Export
                </button>
                <div className="absolute right-0 top-full mt-1 bg-white border border-slate-200 rounded shadow-lg opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-10">
                  <button
                    onClick={() => exportData("csv")}
                    className="block w-full px-4 py-2 text-left text-sm hover:bg-slate-50"
                  >
                    📄 CSV
                  </button>
                  <button
                    onClick={() => exportData("json")}
                    className="block w-full px-4 py-2 text-left text-sm hover:bg-slate-50"
                  >
                    🔧 JSON
                  </button>
                  <button
                    onClick={() => exportData("png")}
                    className="block w-full px-4 py-2 text-left text-sm hover:bg-slate-50"
                  >
                    🖼️ PNG
                  </button>
                  <button
                    onClick={() => exportData("svg")}
                    className="block w-full px-4 py-2 text-left text-sm hover:bg-slate-50"
                  >
                    🎨 SVG
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Statistics Panel */}
      {showStatistics && (
        <div className="border-b border-slate-200 p-4 bg-slate-50">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {Object.entries(statistics).slice(0, 6).map(([column, stats]) => (
              <div key={column} className="bg-white p-3 rounded border border-slate-200">
                <h4 className="font-medium text-slate-800 mb-2">{column}</h4>
                <div className="text-sm text-slate-600 space-y-1">
                  {stats.mean !== undefined && <div>Mean: {stats.mean}</div>}
                  {stats.median !== undefined && <div>Median: {stats.median}</div>}
                  {stats.stdDev !== undefined && <div>Std Dev: {stats.stdDev}</div>}
                  <div>Unique: {stats.uniqueCount}</div>
                  <div>Nulls: {stats.nullCount}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Chart/Table Content */}
      <div className="p-4">
        {data.length === 0 ? (
          <div className="flex items-center justify-center h-64 text-slate-500">
            No data to visualize
          </div>
        ) : (
          renderChart()
        )}
      </div>
    </div>
  );
};